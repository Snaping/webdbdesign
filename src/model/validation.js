import { typesMatch } from './types.js';

// Validate the whole schema and return a flat list of issues. Each issue has a
// level ('error' | 'warning'), a human message, and an optional scope used to
// highlight the offending relation/table/field on the canvas.
export function validateSchema({ tables, relations }) {
  const issues = [];
  const tableById = new Map(tables.map((t) => [t.id, t]));
  const fieldOf = (tid, fid) => {
    const t = tableById.get(tid);
    return t ? t.fields.find((f) => f.id === fid) : undefined;
  };

  // ---- Table-level checks -------------------------------------------------
  const seenTableNames = new Map();
  for (const t of tables) {
    const name = (t.name || '').trim();
    if (!name) {
      issues.push({ level: 'error', message: '存在未命名的数据表', tableId: t.id });
    } else {
      const key = name.toLowerCase();
      if (seenTableNames.has(key)) {
        issues.push({
          level: 'error',
          message: `表名重复："${name}"`,
          tableId: t.id,
        });
      }
      seenTableNames.set(key, t.id);
    }

    // Field-level checks within the table.
    const seenFieldNames = new Map();
    let hasPrimaryKey = false;
    for (const f of t.fields) {
      const fname = (f.name || '').trim();
      if (!fname) {
        issues.push({
          level: 'error',
          message: `表 "${name || t.id}" 有未命名的字段`,
          tableId: t.id,
          fieldId: f.id,
        });
      } else {
        const key = fname.toLowerCase();
        if (seenFieldNames.has(key)) {
          issues.push({
            level: 'error',
            message: `表 "${name}" 字段名重复："${fname}"`,
            tableId: t.id,
            fieldId: f.id,
          });
        }
        seenFieldNames.set(key, f.id);
      }
      if (f.primaryKey) hasPrimaryKey = true;
    }
    if (t.fields.length > 0 && !hasPrimaryKey) {
      issues.push({
        level: 'warning',
        message: `表 "${name || t.id}" 没有主键`,
        tableId: t.id,
      });
    }
  }

  // ---- Relation-level checks ---------------------------------------------
  for (const r of relations) {
    const srcTable = tableById.get(r.sourceTableId);
    const tgtTable = tableById.get(r.targetTableId);
    const srcField = fieldOf(r.sourceTableId, r.sourceFieldId);
    const tgtField = fieldOf(r.targetTableId, r.targetFieldId);

    if (!srcTable || !tgtTable || !srcField || !tgtField) {
      issues.push({
        level: 'error',
        message: '存在引用了已删除表/字段的外键关系',
        relationId: r.id,
      });
      continue;
    }

    const label = `${srcTable.name}.${srcField.name} → ${tgtTable.name}.${tgtField.name}`;

    // No self-reference (explicit requirement).
    if (r.sourceTableId === r.targetTableId) {
      issues.push({
        level: 'error',
        message: `不允许自引用：${label}`,
        relationId: r.id,
      });
    }

    // FK column types must match.
    if (!typesMatch(srcField.type, tgtField.type)) {
      issues.push({
        level: 'error',
        message: `外键两端类型不一致：${label}（${srcField.type} vs ${tgtField.type}）`,
        relationId: r.id,
      });
    }

    // Target should be a primary key (or at least unique) — warning only.
    if (!tgtField.primaryKey) {
      issues.push({
        level: 'warning',
        message: `外键目标不是主键：${label}`,
        relationId: r.id,
      });
    }
  }

  return issues;
}

export function hasErrors(issues) {
  return issues.some((i) => i.level === 'error');
}

// Build quick lookup maps so the canvas can colour the offending edges/nodes.
export function indexIssues(issues) {
  const byRelation = new Map();
  const byTable = new Map();
  const worst = (a, b) => (a === 'error' || b === 'error' ? 'error' : 'warning');
  for (const i of issues) {
    if (i.relationId) {
      byRelation.set(i.relationId, worst(byRelation.get(i.relationId), i.level));
    }
    if (i.tableId) {
      byTable.set(i.tableId, worst(byTable.get(i.tableId), i.level));
    }
  }
  return { byRelation, byTable };
}
