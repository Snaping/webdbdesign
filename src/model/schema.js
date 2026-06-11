import { ydoc, ymTables, ymRels, ymMeta } from './ydoc.js';

const uid = (prefix) => prefix + '_' + Math.random().toString(36).slice(2, 9);

// ---- Tables ---------------------------------------------------------------

export function addTable(x = 120, y = 120) {
  const id = uid('t');
  const n = ymTables.size + 1;
  ydoc.transact(() => {
    ymTables.set(id, {
      id,
      name: 'table_' + n,
      x,
      y,
      fields: [
        {
          id: uid('f'),
          name: 'id',
          type: 'INT',
          nullable: false,
          primaryKey: true,
          autoIncrement: true,
        },
      ],
    });
  });
  return id;
}

export function removeTable(id) {
  ydoc.transact(() => {
    ymTables.delete(id);
    for (const [rid, r] of ymRels) {
      if (r.sourceTableId === id || r.targetTableId === id) ymRels.delete(rid);
    }
  });
}

export function renameTable(id, name) {
  const t = ymTables.get(id);
  if (!t) return;
  ydoc.transact(() => ymTables.set(id, { ...t, name }));
}

export function moveTable(id, x, y) {
  const t = ymTables.get(id);
  if (!t) return;
  ydoc.transact(() => ymTables.set(id, { ...t, x, y }));
}

// ---- Fields ---------------------------------------------------------------

export function addField(tableId) {
  const t = ymTables.get(tableId);
  if (!t) return;
  const field = {
    id: uid('f'),
    name: 'column_' + (t.fields.length + 1),
    type: 'VARCHAR(255)',
    nullable: true,
    primaryKey: false,
    autoIncrement: false,
  };
  ydoc.transact(() => ymTables.set(tableId, { ...t, fields: [...t.fields, field] }));
}

export function updateField(tableId, fieldId, patch) {
  const t = ymTables.get(tableId);
  if (!t) return;
  const fields = t.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f));
  ydoc.transact(() => ymTables.set(tableId, { ...t, fields }));
}

export function removeField(tableId, fieldId) {
  const t = ymTables.get(tableId);
  if (!t) return;
  const fields = t.fields.filter((f) => f.id !== fieldId);
  ydoc.transact(() => {
    ymTables.set(tableId, { ...t, fields });
    for (const [rid, r] of ymRels) {
      if (
        (r.sourceTableId === tableId && r.sourceFieldId === fieldId) ||
        (r.targetTableId === tableId && r.targetFieldId === fieldId)
      ) {
        ymRels.delete(rid);
      }
    }
  });
}

// ---- Relations ------------------------------------------------------------

export function addRelation(rel) {
  // Prevent duplicate relations between the same field pair.
  for (const r of ymRels.values()) {
    if (
      r.sourceTableId === rel.sourceTableId &&
      r.sourceFieldId === rel.sourceFieldId &&
      r.targetTableId === rel.targetTableId &&
      r.targetFieldId === rel.targetFieldId
    ) {
      return r.id;
    }
  }
  const id = uid('r');
  ydoc.transact(() => ymRels.set(id, { id, cardinality: 'one-to-many', ...rel }));
  return id;
}

export function removeRelation(id) {
  ydoc.transact(() => ymRels.delete(id));
}

export function updateRelation(id, patch) {
  const r = ymRels.get(id);
  if (!r) return;
  ydoc.transact(() => ymRels.set(id, { ...r, ...patch }));
}

// ---- Meta (shared settings) ----------------------------------------------

export function setDialect(dialect) {
  ydoc.transact(() => ymMeta.set('dialect', dialect));
}

export function getDialect() {
  return ymMeta.get('dialect') || 'mysql';
}

// ---- Snapshots / bulk ops -------------------------------------------------

export function getSchema() {
  return {
    tables: [...ymTables.values()],
    relations: [...ymRels.values()],
  };
}

export function loadSchema({ tables, relations }) {
  ydoc.transact(() => {
    ymTables.clear();
    ymRels.clear();
    for (const t of tables) ymTables.set(t.id, t);
    for (const r of relations) ymRels.set(r.id, r);
  });
}
