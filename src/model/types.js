// Shared SQL type helpers used by both validation and SQL generation so the two
// stay consistent (e.g. INT and INTEGER are treated as the same base type).

const TYPE_ALIASES = {
  INTEGER: 'INT',
  INT: 'INT',
  INT4: 'INT',
  SMALLINT: 'SMALLINT',
  INT2: 'SMALLINT',
  BIGINT: 'BIGINT',
  INT8: 'BIGINT',
  TINYINT: 'TINYINT',
  MEDIUMINT: 'MEDIUMINT',
  SERIAL: 'INT',
  BIGSERIAL: 'BIGINT',
  BOOL: 'BOOLEAN',
  BOOLEAN: 'BOOLEAN',
  VARCHAR: 'VARCHAR',
  'CHARACTER VARYING': 'VARCHAR',
  CHAR: 'CHAR',
  CHARACTER: 'CHAR',
  TEXT: 'TEXT',
  TINYTEXT: 'TEXT',
  MEDIUMTEXT: 'TEXT',
  LONGTEXT: 'TEXT',
  FLOAT: 'FLOAT',
  REAL: 'FLOAT',
  DOUBLE: 'DOUBLE',
  'DOUBLE PRECISION': 'DOUBLE',
  DECIMAL: 'DECIMAL',
  NUMERIC: 'DECIMAL',
  DATE: 'DATE',
  DATETIME: 'DATETIME',
  TIMESTAMP: 'TIMESTAMP',
  TIME: 'TIME',
  JSON: 'JSON',
  JSONB: 'JSON',
  UUID: 'UUID',
  BLOB: 'BLOB',
  BYTEA: 'BLOB',
};

// Common types offered in the field type dropdown.
export const COMMON_TYPES = [
  'INT',
  'BIGINT',
  'SMALLINT',
  'TINYINT',
  'VARCHAR(255)',
  'VARCHAR(100)',
  'TEXT',
  'CHAR(36)',
  'BOOLEAN',
  'DECIMAL(10,2)',
  'FLOAT',
  'DOUBLE',
  'DATE',
  'DATETIME',
  'TIMESTAMP',
  'TIME',
  'JSON',
  'UUID',
];

// Strip length/precision args and resolve aliases: "VARCHAR(255)" -> "VARCHAR",
// "DECIMAL(10,2)" -> "DECIMAL", "integer" -> "INT".
export function normalizeType(type) {
  if (!type) return '';
  const base = String(type)
    .trim()
    .toUpperCase()
    .replace(/\s*\(.*\)\s*/, '')
    .trim();
  return TYPE_ALIASES[base] || base;
}

const INTEGER_TYPES = new Set(['INT', 'SMALLINT', 'BIGINT', 'TINYINT', 'MEDIUMINT']);

export function isIntegerType(type) {
  return INTEGER_TYPES.has(normalizeType(type));
}

// Two types are FK-compatible when their normalized base types match.
export function typesMatch(a, b) {
  return normalizeType(a) === normalizeType(b);
}
