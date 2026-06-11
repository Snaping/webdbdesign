import pkg from 'node-sql-parser';

const { Parser } = pkg;

const uid = (prefix) => prefix + '_' + Math.random().toString(36).slice(2, 9);

// Reconstruct a column type string from the AST definition node.
// e.g. { dataType:'VARCHAR', length:255 } -> 'VARCHAR(255)'
function rebuildType(def) {
  let type = (def.dataType || 'VARCHAR').toUpperCase();
  if (def.length != null) {
    if (Array.isArray(def.length)) type += `(${def.length.join(',')})`;
    else if (def.scale != null) type += `(${def.length},${def.scale})`;
    else type += `(${def.length})`;
  }
  return type;
}

// Parse a SQL string with CREATE TABLE / ALTER TABLE statements into our schema
// model: { tables, relations }. Foreign keys are picked up both from inline
// table constraints and from ALTER TABLE ADD FOREIGN KEY. Throws on parse error.
export function importSql(sql, dialect = 'mysql') {
  const parser = new Parser();
  const database = dialect === 'postgresql' ? 'PostgreSQL' : 'MySQL';
  let ast = parser.astify(sql, { database });
  if (!Array.isArray(ast)) ast = [ast];

  const tables = [];
  const tableByName = new Map();
  const pendingFks = [];

  // A FK constraint node has the same shape whether it comes from a CREATE TABLE
  // definition or an ALTER TABLE ... ADD clause, so we collect both the same way.
  const collectFk = (childTableName, cd) => {
    if (!cd || (cd.constraint_type || '').toUpperCase() !== 'FOREIGN KEY') return;
    const childCols = (cd.definition || []).map((c) => c.column).filter(Boolean);
    const ref = cd.reference_definition || {};
    const parentTableName = ref.table?.[0]?.table;
    const parentCols = (ref.definition || []).map((c) => c.column).filter(Boolean);
    for (let i = 0; i < childCols.length; i += 1) {
      pendingFks.push({
        childTableName,
        childCol: childCols[i],
        parentTableName,
        parentCol: parentCols[i],
      });
    }
  };

  for (const stmt of ast) {
    if (stmt.type === 'create' && stmt.keyword === 'table') {
      const tableName = stmt.table?.[0]?.table;
      if (!tableName) continue;

      const table = { id: uid('t'), name: tableName, x: 0, y: 0, fields: [] };
      const fieldByName = new Map();

      for (const def of stmt.create_definitions || []) {
        if (def.resource === 'column') {
          const colName = def.column?.column;
          if (!colName) continue;
          const field = {
            id: uid('f'),
            name: colName,
            type: rebuildType(def.definition || {}),
            nullable: !(def.nullable && def.nullable.type === 'not null'),
            primaryKey: def.primary_key === 'primary key',
            autoIncrement: def.auto_increment === 'auto_increment',
          };
          if (field.primaryKey) field.nullable = false;
          table.fields.push(field);
          fieldByName.set(colName.toLowerCase(), field);
        } else if (def.resource === 'constraint') {
          const ctype = (def.constraint_type || '').toUpperCase();
          if (ctype === 'PRIMARY KEY') {
            for (const c of def.definition || []) {
              const f = fieldByName.get((c.column || '').toLowerCase());
              if (f) {
                f.primaryKey = true;
                f.nullable = false;
              }
            }
          } else if (ctype === 'FOREIGN KEY') {
            collectFk(tableName, def);
          }
        }
      }

      table._fieldByName = fieldByName;
      tables.push(table);
      tableByName.set(tableName.toLowerCase(), table);
    } else if (stmt.type === 'alter') {
      const childTableName = stmt.table?.[0]?.table;
      for (const ex of stmt.expr || []) {
        if (ex.action === 'add') collectFk(childTableName, ex.create_definitions);
      }
    }
  }

  // Resolve foreign keys into relations now that all tables are known.
  const relations = [];
  for (const fk of pendingFks) {
    const child = tableByName.get((fk.childTableName || '').toLowerCase());
    const parent = tableByName.get((fk.parentTableName || '').toLowerCase());
    if (!child || !parent) continue;
    const childField = child._fieldByName.get((fk.childCol || '').toLowerCase());
    const parentField = parent._fieldByName.get((fk.parentCol || '').toLowerCase());
    if (!childField || !parentField) continue;
    relations.push({
      id: uid('r'),
      sourceTableId: child.id,
      sourceFieldId: childField.id,
      targetTableId: parent.id,
      targetFieldId: parentField.id,
      cardinality: 'one-to-many',
    });
  }

  // Simple grid layout for imported tables.
  const PER_ROW = 4;
  const GAP_X = 300;
  const GAP_Y = 260;
  tables.forEach((t, i) => {
    t.x = 60 + (i % PER_ROW) * GAP_X;
    t.y = 60 + Math.floor(i / PER_ROW) * GAP_Y;
    delete t._fieldByName;
  });

  return { tables, relations };
}
