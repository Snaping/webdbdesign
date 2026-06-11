// ═══════ SVG Connection Rendering ═══════
import { store } from '../store.js';

export function renderConnections() {
  const svg = document.getElementById('connections-svg');
  if (!svg) return;

  // Clear old paths (keep <defs>)
  svg.querySelectorAll('.conn-group').forEach(el => el.remove());

  store.getFKRelations().forEach(rel => {
    const srcTable = store.getTable(rel.sourceTableId);
    const tgtTable = store.getTable(rel.targetTableId);
    if (!srcTable || !tgtTable) return;

    const srcField = srcTable.fields.find(f => f.id === rel.sourceFieldId);
    const tgtField = tgtTable.fields.find(f => f.id === rel.targetFieldId);
    if (!srcField || !tgtField) return;

    const posA = getFieldPos(rel.sourceTableId, rel.sourceFieldId);
    const posB = getFieldPos(rel.targetTableId, rel.targetFieldId);
    if (!posA || !posB) return;

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.classList.add('conn-group');
    g.dataset.relationId = rel.id;

    // Direction
    const fromRight = posA.x + posA.w < posB.x;
    const sx = fromRight ? posA.x + posA.w : posA.x;
    const sy = posA.y + posA.h / 2;
    const ex = fromRight ? posB.x : posB.x + posB.w;
    const ey = posB.y + posB.h / 2;

    const dx = Math.abs(ex - sx);
    const cp = Math.max(dx * 0.4, 50);
    const c1x = fromRight ? sx + cp : sx - cp;
    const c2x = fromRight ? ex - cp : ex + cp;
    const d = `M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${ey}, ${ex} ${ey}`;

    // Hit area (wider invisible path for easy clicking)
    const hit = svgEl('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 14 });
    hit.style.pointerEvents = 'stroke';
    hit.style.cursor = 'pointer';

    // Visible path
    const path = svgEl('path', {
      d, class: 'connection-path', 'marker-end': 'url(#arrowhead)'
    });
    path.style.pointerEvents = 'stroke';
    path.style.cursor = 'pointer';

    // Label
    const label = svgEl('text', {
      x: (sx + ex) / 2, y: (sy + ey) / 2 - 8,
      'text-anchor': 'middle', class: 'connection-label'
    });
    label.textContent = `${srcField.name} → ${tgtField.name}`;

    // Click to delete
    const onClick = () => {
      if (confirm(`删除外键: ${srcTable.name}.${srcField.name} → ${tgtTable.name}.${tgtField.name}?`)) {
        store.removeRelation(rel.id);
      }
    };
    hit.addEventListener('click', onClick);
    path.addEventListener('click', onClick);

    g.append(hit, path, label);
    svg.appendChild(g);
  });
}

export function getFieldPos(tableId, fieldId) {
  const card = document.getElementById(`card-${tableId}`);
  const fieldEl = document.getElementById(`field-${tableId}-${fieldId}`);
  if (!card || !fieldEl) return null;

  const canvas = document.getElementById('canvas');
  const cr = card.getBoundingClientRect();
  const fr = fieldEl.getBoundingClientRect();
  const canvasR = canvas.getBoundingClientRect();

  return {
    x: cr.left - canvasR.left,
    y: fr.top - canvasR.top,
    w: cr.width,
    h: fr.height,
  };
}

function svgEl(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
