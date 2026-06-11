import { indexIssues } from '../model/validation.js';

// Suffixes that distinguish the left/right connection handles on each field row.
export const handleId = (fieldId, side) => `${fieldId}__${side}`; // side: 'l' | 'r'
export const fieldIdFromHandle = (h) => (h ? h.replace(/__[lr]$/, '') : h);

const EDGE_COLORS = {
  error: '#ef4444',
  warning: '#f59e0b',
  ok: '#64748b',
};

// Convert the schema snapshot into React Flow nodes/edges. `issues` is used to
// colour edges/nodes that fail validation.
export function schemaToFlow({ tables, relations }, issues = []) {
  const { byRelation, byTable } = indexIssues(issues);

  const nodes = tables.map((t) => ({
    id: t.id,
    type: 'table',
    position: { x: t.x ?? 0, y: t.y ?? 0 },
    data: { table: t, issueLevel: byTable.get(t.id) || null },
  }));

  const edges = relations.map((r) => {
    const level = byRelation.get(r.id) || 'ok';
    const color = EDGE_COLORS[level] || EDGE_COLORS.ok;
    return {
      id: r.id,
      source: r.sourceTableId,
      target: r.targetTableId,
      sourceHandle: handleId(r.sourceFieldId, 'r'),
      targetHandle: handleId(r.targetFieldId, 'l'),
      type: 'fk',
      data: { relation: r, level },
      animated: level === 'error',
      style: { stroke: color, strokeWidth: 2 },
      label: CARDINALITY_LABEL[r.cardinality] || '',
      labelStyle: { fill: color, fontSize: 11, fontWeight: 600 },
      labelBgStyle: { fill: '#fff', fillOpacity: 0.85 },
    };
  });

  return { nodes, edges };
}

export const CARDINALITY_LABEL = {
  'one-to-one': '1:1',
  'one-to-many': '1:N',
  'many-to-many': 'N:M',
};
