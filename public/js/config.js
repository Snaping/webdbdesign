// ═══════ Constants & Configuration ═══════

export const FIELD_TYPES = [
  'INT', 'BIGINT', 'SMALLINT', 'TINYINT',
  'VARCHAR', 'CHAR', 'TEXT', 'MEDIUMTEXT', 'LONGTEXT',
  'DECIMAL', 'FLOAT', 'DOUBLE', 'NUMERIC',
  'BOOLEAN', 'BIT',
  'DATE', 'TIME', 'DATETIME', 'TIMESTAMP', 'YEAR',
  'JSON', 'JSONB',
  'UUID', 'BLOB', 'BYTEA',
  'SERIAL', 'BIGSERIAL',
];

/**
 * Type compatibility map for FK validation.
 * Key type can reference any type in the value array.
 */
export const TYPE_COMPATIBILITY = {
  INT:        ['INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'SERIAL', 'BIGSERIAL'],
  BIGINT:     ['INT', 'BIGINT', 'SERIAL', 'BIGSERIAL'],
  SMALLINT:   ['INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'SERIAL'],
  TINYINT:    ['INT', 'SMALLINT', 'TINYINT', 'BOOLEAN'],
  VARCHAR:    ['VARCHAR', 'CHAR', 'TEXT', 'MEDIUMTEXT', 'LONGTEXT', 'UUID'],
  CHAR:       ['VARCHAR', 'CHAR', 'TEXT', 'UUID'],
  TEXT:       ['VARCHAR', 'CHAR', 'TEXT', 'MEDIUMTEXT', 'LONGTEXT'],
  MEDIUMTEXT: ['TEXT', 'VARCHAR', 'MEDIUMTEXT', 'LONGTEXT'],
  LONGTEXT:   ['TEXT', 'VARCHAR', 'MEDIUMTEXT', 'LONGTEXT'],
  DECIMAL:    ['DECIMAL', 'FLOAT', 'DOUBLE', 'NUMERIC'],
  FLOAT:      ['DECIMAL', 'FLOAT', 'DOUBLE', 'NUMERIC'],
  DOUBLE:     ['DECIMAL', 'FLOAT', 'DOUBLE', 'NUMERIC'],
  NUMERIC:    ['DECIMAL', 'FLOAT', 'DOUBLE', 'NUMERIC'],
  BOOLEAN:    ['BOOLEAN', 'BIT', 'TINYINT'],
  BIT:        ['BOOLEAN', 'BIT', 'TINYINT'],
  DATE:       ['DATE', 'DATETIME', 'TIMESTAMP'],
  TIME:       ['TIME'],
  DATETIME:   ['DATE', 'DATETIME', 'TIMESTAMP'],
  TIMESTAMP:  ['DATE', 'DATETIME', 'TIMESTAMP'],
  YEAR:       ['YEAR', 'SMALLINT', 'INT'],
  JSON:       ['JSON', 'JSONB', 'TEXT'],
  JSONB:      ['JSON', 'JSONB', 'TEXT'],
  UUID:       ['UUID', 'VARCHAR', 'CHAR'],
  BLOB:       ['BLOB', 'BYTEA'],
  BYTEA:      ['BLOB', 'BYTEA'],
  SERIAL:     ['INT', 'BIGINT', 'SMALLINT', 'SERIAL', 'BIGSERIAL'],
  BIGSERIAL:  ['INT', 'BIGINT', 'SERIAL', 'BIGSERIAL'],
};

export const STORAGE_KEY = 'db-designer-state';
export const WS_PATH = '/ws';
