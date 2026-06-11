// ═══════ Relation Validator ═══════
import { TYPE_COMPATIBILITY } from '../config.js';
import { store } from '../store.js';

/**
 * Check if two SQL types are compatible for FK references.
 */
export function areTypesCompatible(typeA, typeB) {
  const baseA = typeA.replace(/\(.*\)/, '').trim().toUpperCase();
  const baseB = typeB.replace(/\(.*\)/, '').trim().toUpperCase();
  if (baseA === baseB) return true;
  const compat = TYPE_COMPATIBILITY[baseA];
  return compat ? compat.includes(baseB) : false;
}

/**
 * Validate a potential FK relation.
 * @returns {string|null} error message or null if valid
 */
export function validateFK(sourceTableId, sourceFieldId, targetTableId, targetFieldId) {
  if (sourceTableId === targetTableId) {
    return '不能创建自引用外键关系';
  }

  const srcTable = store.getTable(sourceTableId);
  const tgtTable = store.getTable(targetTableId);
  if (!srcTable || !tgtTable) return '表不存在';

  const srcField = srcTable.fields.find(f => f.id === sourceFieldId);
  const tgtField = tgtTable.fields.find(f => f.id === targetFieldId);
  if (!srcField || !tgtField) return '字段不存在';

  if (!areTypesCompatible(srcField.type, tgtField.type)) {
    return `类型不兼容: ${srcField.type} 和 ${tgtField.type}`;
  }

  // Check duplicate
  const exists = store.getFKRelations().some(r =>
    (r.sourceTableId === sourceTableId && r.sourceFieldId === sourceFieldId &&
     r.targetTableId === targetTableId && r.targetFieldId === targetFieldId) ||
    (r.sourceTableId === targetTableId && r.sourceFieldId === targetFieldId &&
     r.targetTableId === sourceTableId && r.targetFieldId === sourceFieldId)
  );
  if (exists) return '该关系已存在';

  return null;
}

/**
 * Validate all existing relations.
 * @returns {string[]}
 */
export function validateAllRelations() {
  const errors = [];
  store.getFKRelations().forEach(rel => {
    const src = store.getTable(rel.sourceTableId);
    const tgt = store.getTable(rel.targetTableId);
    if (!src || !tgt) { errors.push('存在引用不存在表的关系'); return; }
    if (rel.sourceTableId === rel.targetTableId) { errors.push(`表 "${src.name}" 存在自引用`); return; }
    const sf = src.fields.find(f => f.id === rel.sourceFieldId);
    const tf = tgt.fields.find(f => f.id === rel.targetFieldId);
    if (!sf || !tf) { errors.push(`表 "${src.name}" 或 "${tgt.name}" 引用了不存在的字段`); return; }
    if (!areTypesCompatible(sf.type, tf.type)) {
      errors.push(`类型不兼容: ${src.name}.${sf.name}(${sf.type}) → ${tgt.name}.${tf.name}(${tf.type})`);
    }
  });
  return errors;
}
