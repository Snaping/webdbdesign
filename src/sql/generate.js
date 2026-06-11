import { isIntegerType, normalizeType } from '../model/types.js';

// ---------------------------------------------------------------------------
// SQL generation for MySQL and PostgreSQL.
//
// Strategy: emit every CREATE TABLE with columns + primary keys only, then add
// all foreign keys via ALTER TABLE afterwards. This avoids forward-reference
// ordering problems and keeps the output dialect-correct. Many-to-many
// relations are not emitted as direct FKs; instead a junction table is created.
// ---------------------------------------------------------------------------

function quoteIdent(name, dialect) {
  if (dialect === 'postgresql') return `"${name}"`;
  return '`' + name + '`';
}

function columnSql(field, dialect) {
  const name = quoteIdent(field.name, dialect);
  let type = field.type || 'VARCHAR(255)';
  let extra = '';

  if (field.autoIncrement && field.primaryKey && isIntegerType(type)) {
    if (dialect === 'postgresql') {
      // Use SERIAL family for auto-increment primary keys.
      type = normalizeType(type) === 'BIGINT' ? 'BIGSERIAL' : 'SERIAL';
    } else {
      extra = ' AUTO_INCREMENT';
    }
  }

  const nullSql = field.nullable ? '' : ' NOT NULL';
  return `  ${name} ${type}${nullSql}${extra}`;
}

function createTableSql(table, dialect) {
  const lines = table.fields.map((f) => columnSql(f, dialect));
  const pks = table.fields.filter((f) => f.primaryKey).map((f) => quoteIdent(f.name, dialect));
  if (pks.length) {
    lines.push(`  PRIMARY KEY (${pks.join(', ')})`);
  }
  const tableName = quoteIdent(table.name, dialect);
  const suffix = dialect === 'postgresql' ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  return `CREATE TABLE ${tableName} (\n${lines.join(',\n')}\n)${suffix};`;
}

let fkCounter = 0;
function fkName(prefix) {
  fkCounter += 1;
  return `fk_${prefix}_${fkCounter}`;
}

function alterFkSql(childTable, childCol, parentTable, parentCol, dialect) {
  const t = quoteIdent(childTable, dialect);
  const c = quoteIdent(childCol, dialect);
  const pt = quoteIdent(parentTable, dialect);
  const pc = quoteIdent(parentCol, dialect);
  const cn = quoteIdent(fkName(childTable), dialect);
  return `ALTER TABLE ${t} ADD CONSTRAINT ${cn} FOREIGN KEY (${c}) REFERENCES ${pt} (${pc});`;
}

// Build the definition of a junction table for a many-to-many relation.
// Returns { create, alters } for that synthetic table.
function junctionTable(rel, srcTable, srcField, tgtTable, tgtField, dialect) {
  const jName = `${srcTable.name}_${tgtTable.name}`;
  const srcCol = `${srcTable.name}_${srcField.name}`;
  const tgtCol = `${tgtTable.name}_${tgtField.name}`;
  const fields = [
    { name: srcCol, type: srcField.type, nullable: false, primaryKey: true, autoIncrement: false },
    { name: tgtCol, type: tgtField.type, nullable: false, primaryKey: true, autoIncrement: false },
  ];
  const create = createTableSql({ name: jName, fields }, dialect);
  const alters = [
    alterFkSql(jName, srcCol, srcTable.name, srcField.name, dialect),
    alterFkSql(jName, tgtCol, tgtTable.name, tgtField.name, dialect),
  ];
  return { create, alters };
}

export function generateSql({ tables, relations }, dialect = 'mysql') {
  fkCounter = 0;
  const tableById = new Map(tables.map((t) => [t.id, t]));
  const fieldOf = (tid, fid) => {
    const t = tableById.get(tid);
    return t ? t.fields.find((f) => f.id === fid) : undefined;
  };

  const createStatements = tables.map((t) => createTableSql(t, dialect));
  const junctionCreates = [];
  const alterStatements = [];

  for (const r of relations) {
    const srcTable = tableById.get(r.sourceTableId);
    const tgtTable = tableById.get(r.targetTableId);
    const srcField = fieldOf(r.sourceTableId, r.sourceFieldId);
    const tgtField = fieldOf(r.targetTableId, r.targetFieldId);
    if (!srcTable || !tgtTable || !srcField || !tgtField) continue;
    if (srcTable.id === tgtTable.id) continue; // skip invalid self refs

    if (r.cardinality === 'many-to-many') {
      const { create, alters } = junctionTable(r, srcTable, srcField, tgtTable, tgtField, dialect);
      junctionCreates.push(create);
      alterStatements.push(...alters);
    } else {
      // FK lives on the source table referencing the target.
      alterStatements.push(
        alterFkSql(srcTable.name, srcField.name, tgtTable.name, tgtField.name, dialect)
      );
    }
  }

  const parts = [];
  const header = dialect === 'postgresql' ? '-- PostgreSQL DDL' : '-- MySQL DDL';
  parts.push(header);
  if (createStatements.length) parts.push('', createStatements.join('\n\n'));
  if (junctionCreates.length) {
    parts.push('', '-- 多对多中间表', junctionCreates.join('\n\n'));
  }
  if (alterStatements.length) {
    parts.push('', '-- 外键约束', alterStatements.join('\n'));
  }
  return parts.join('\n') + '\n';
}
