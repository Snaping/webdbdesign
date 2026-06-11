import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from '@xyflow/react';
import { updateRelation } from '../model/schema.js';
import { CARDINALITY_LABEL } from './flowMap.js';

// Clicking the label cycles the cardinality. many-to-many drives junction-table
// generation in the SQL output.
const NEXT_CARDINALITY = {
  'one-to-one': 'one-to-many',
  'one-to-many': 'many-to-many',
  'many-to-many': 'one-to-one',
};

export default function FkEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
}) {
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const rel = data?.relation;
  const level = data?.level;
  const color = level === 'error' ? '#ef4444' : level === 'warning' ? '#f59e0b' : '#64748b';
  const label = CARDINALITY_LABEL[rel?.cardinality] || '1:N';

  return (
    <>
      <BaseEdge id={id} path={path} style={{ ...style, stroke: color }} />
      <EdgeLabelRenderer>
        <button
          className="edge-card-btn nodrag nopan"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            borderColor: color,
            color,
          }}
          title="点击切换基数：1:1 → 1:N → N:M"
          onClick={(e) => {
            e.stopPropagation();
            if (rel) updateRelation(rel.id, { cardinality: NEXT_CARDINALITY[rel.cardinality] || 'one-to-many' });
          }}
        >
          {label}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}
