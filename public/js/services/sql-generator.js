// ═══════ SQL Generator ═══════
import { store } from '../store.js';

/**
 * Generate CREATE TABLE + ALTER TABLE SQL for the given dialect.
 * @param {'mysql'|'postgresql'} dialect
 * @returns {string}
 */
export function generateSQL(dialect) {
  const d = dialect.toUpperCase();
  const tables = store.tables;
  const fks = store.getFKRelations();
  const lines = [];

  // Non-junction tables first, then junction tables
  const sorted = [
    ...tables.filter(t => !t.isJunction),
    ...tables.filter(t => t.isJunction),
  ];

  sorted.forEach(table => {
    lines.push(generateCreateTable(table, dialect));
    lines.push('');
  });

  // Foreign key constraints via ALTER TABLE
  if (fks.length > 0) {
    lines.push('-- Foreign Key Constraints');
    fks.forEach(rel => {
      const srcTable = store.getTable(rel.sourceTableId);
      const tgtTable = store.getTable(rel.targetTableId);
      if (!srcTable || !tgtTable) return;

      const srcField = srcTable.fields.find(f => f.id === rel.sourceFieldId);
      const tgtField = tgtTable.fields.find(f => f.id === rel.targetFieldId);
      if (!srcField || !tgtField) return;

      const fkName = `fk_${srcTable.name}_${srcField.name}`;
      const q = d === 'MYSQL' ? '`' : '"';

      lines.push(
        `ALTER TABLE ${q}${srcTable.name}${q} ADD CONSTRAINT ${q}${fkName}${q} ` +
        `FOREIGN KEY (${q}${srcField.name}${q}) REFERENCES ${q}${tgtTable.name}${q} (${q}${tgtField.name}${q});`
      );
    });
  }

  return lines.join('\n');
}

function generateCreateTable(table, dialect) {
  const d = dialect.toUpperCase();
  const q = d === 'MYSQL' ? '`' : '"';
  const lines = [`CREATE TABLE ${q}${table.name}${q} (`];
  const fieldLines = [];
  const pkFields = table.fields.filter(f => f.primaryKey);

  table.fields.forEach(field => {
    let line = `  ${q}${field.name}${q} ${mapFieldType(field, dialect)}`;
    if (field.primaryKey && pkFields.length === 1) {
      line += ' PRIMARY KEY';
      if (d === 'MYSQL' && isAutoIncrementType(field.type)) {
        line += ' AUTO_INCREMENT';
      }
    }
    if (!field.nullable && !field.primaryKey) {
      line += ' NOT NULL';
    }
    fieldLines.push(line);
  });

  // Composite PK
  if (pkFields.length > 1) {
    const pkNames = pkFields.map(f => `${q}${f.name}${q}`).join(', ');
    fieldLines.push(`  PRIMARY KEY (${pkNames})`);
  }

  lines.push(fieldLines.join(',\n'));
  const suffix = d === 'MYSQL' ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
  lines.push(`)${suffix};`);
  return lines.join('\n');
}

function mapFieldType(field, dialect) {
  const base = getBaseType(field.type);
  const d = dialect.toUpperCase();

  if (d === 'POSTGRESQL') {
    const pgMap = {
      TINYINT: 'SMALLINT', MEDIUMTEXT: 'TEXT', LONGTEXT: 'TEXT',
      DATETIME: 'TIMESTAMP', DOUBLE: 'DOUBLE PRECISION',
      BIT: 'BOOLEAN', BLOB: 'BYTEA', JSON: 'JSONB',
    };
    if (pgMap[base]) return pgMap[base];
    if ((base === 'INT' || base === 'SERIAL') && field.primaryKey) return 'SERIAL';
    if ((base === 'BIGINT' || base === 'BIGSERIAL') && field.primaryKey) return 'BIGSERIAL';
  }

  if (d === 'MYSQL') {
    const myMap = {
      SERIAL: 'INT AUTO_INCREMENT', BIGSERIAL: 'BIGINT AUTO_INCREMENT',
      JSONB: 'JSON', BYTEA: 'BLOB', UUID: 'CHAR(36)', BOOLEAN: 'TINYINT(1)',
    };
    if (myMap[base]) return myMap[base];
  }

  // Add default sizes
  if (base === 'VARCHAR' && !field.type.includes('(')) return 'VARCHAR(255)';
  if (base === 'CHAR' && !field.type.includes('(')) return 'CHAR(1)';
  if (base === 'DECIMAL' && !field.type.includes('(')) return 'DECIMAL(10,2)';

  return field.type;
}

function getBaseType(type) {
  return type.replace(/\(.*\)/, '').trim().toUpperCase();
}

function isAutoIncrementType(type) {
  return ['INT', 'BIGINT', 'SERIAL', 'BIGSERIAL'].includes(getBaseType(type));
}
