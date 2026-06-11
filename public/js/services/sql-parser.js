// ═══════ SQL Parser ═══════

/**
 * Parse SQL CREATE TABLE statements into table definitions.
 * @param {string} sql
 * @returns {{ tables: Array, foreignKeys: Array }}
 */
export function parseSQL(sql) {
  const tables = [];
  const foreignKeys = [];

  // Remove comments
  const cleaned = sql
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();

  // Match CREATE TABLE blocks
  const re = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"']?(\w+)[`"']?\s*\(([\s\S]*?)\)\s*(?:ENGINE\s*=\s*\w+[^;]*)?;/gi;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const table = parseBody(m[1], m[2]);
    if (table) {
      tables.push(table);
      foreignKeys.push(...extractFKs(m[1], m[2]));
    }
  }

  return { tables, foreignKeys };
}

function parseBody(tableName, body) {
  const fields = [];
  const parts = splitComma(body);

  parts.forEach(part => {
    const t = part.trim();

    // Skip table-level constraints but parse PK references
    if (/^(PRIMARY\s+KEY|UNIQUE|INDEX|KEY|CONSTRAINT|CHECK|FOREIGN\s+KEY)/i.test(t)) {
      const pk = t.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
      if (pk) {
        pk[1].split(',').map(s => s.trim().replace(/[`"']/g, '')).forEach(name => {
          const f = fields.find(f => f.name.toLowerCase() === name.toLowerCase());
          if (f) f.primaryKey = true;
        });
      }
      return;
    }

    const fm = t.match(/^[`"']?(\w+)[`"']?\s+(\w+(?:\s*\([^)]*\))?)(.*)/i);
    if (fm) {
      const name = fm[1];
      let type = fm[2].toUpperCase().trim().replace(/\s+/g, '');
      const rest = fm[3] || '';

      const nullable = !/NOT\s+NULL/i.test(rest);
      const primaryKey = /PRIMARY\s+KEY/i.test(rest) || /AUTO_INCREMENT/i.test(rest) || /SERIAL/i.test(type);

      fields.push({ name, type, nullable: nullable && !primaryKey, primaryKey });
    }
  });

  if (fields.length === 0) return null;

  // Auto-detect id as PK
  if (!fields.some(f => f.primaryKey)) {
    const first = fields[0];
    if (first.name.toLowerCase() === 'id') {
      first.primaryKey = true;
      first.nullable = false;
    }
  }

  return { name: tableName, fields };
}

function splitComma(str) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of str) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function extractFKs(tableName, body) {
  const fks = [];
  const re = /(?:CONSTRAINT\s+[`"']?\w+[`"']?\s+)?FOREIGN\s+KEY\s*\(\s*[`"']?(\w+)[`"']?\s*\)\s*REFERENCES\s+[`"']?(\w+)[`"']?\s*\(\s*[`"']?(\w+)[`"']?\s*\)/gi;
  let m;
  while ((m = re.exec(body)) !== null) {
    fks.push({ table: tableName, column: m[1], refTable: m[2], refColumn: m[3] });
  }
  return fks;
}
