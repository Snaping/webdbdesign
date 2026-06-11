// ═══════ Connection Drawing Interaction ═══════
import { store } from '../store.js';
import { areTypesCompatible } from '../services/validator.js';
import { getFieldPos } from '../rendering/connections.js';
import { toast } from '../ui/toast.js';

export function initConnection() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;

  canvas.addEventListener('mousedown', (e) => {
    const handle = e.target.closest('.field-handle');
    if (!handle) return;

    const fieldEl = handle.closest('.tc-field');
    if (!fieldEl) return;

    e.preventDefault();
    e.stopPropagation();

    const tableId = fieldEl.dataset.tableId;
    const fieldId = fieldEl.dataset.fieldId;
    const sourceTable = store.getTable(tableId);
    if (!sourceTable) return;

    const sourceField = sourceTable.fields.find(f => f.id === fieldId);
    if (!sourceField) return;

    // Temp SVG path
    const svg = document.getElementById('connections-svg');
    const tempPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tempPath.setAttribute('class', 'connection-path-temp');
    svg.appendChild(tempPath);

    // Highlight source
    fieldEl.classList.add('highlight');

    function onMove(e) {
      const pos = getFieldPos(tableId, fieldId);
      if (!pos) return;

      const canvasR = canvas.getBoundingClientRect();
      const mx = e.clientX - canvasR.left;
      const my = e.clientY - canvasR.top;

      const sx = pos.x + pos.w;
      const sy = pos.y + pos.h / 2;
      const dx = Math.abs(mx - sx);
      const cp = Math.max(dx * 0.4, 50);

      tempPath.setAttribute('d',
        `M ${sx} ${sy} C ${sx + cp} ${sy}, ${mx - cp} ${my}, ${mx} ${my}`
      );

      // Highlight compatible target fields
      document.querySelectorAll('.tc-field').forEach(el => {
        const tid = el.dataset.tableId;
        const fid = el.dataset.fieldId;
        if (tid === tableId) return;
        const tTable = store.getTable(tid);
        const tField = tTable?.fields.find(f => f.id === fid);
        if (tField && areTypesCompatible(sourceField.type, tField.type)) {
          el.classList.add('highlight');
        } else {
          el.classList.remove('highlight');
        }
      });
    }

    function onUp(e) {
      // Find target
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const targetFieldEl = target?.closest('.tc-field');

      if (targetFieldEl) {
        const targetTableId = targetFieldEl.dataset.tableId;
        const targetFieldId = targetFieldEl.dataset.fieldId;

        if (targetTableId && targetFieldId && targetTableId !== tableId) {
          document.dispatchEvent(new CustomEvent('create-relation', {
            detail: {
              sourceTableId: tableId,
              sourceFieldId: fieldId,
              targetTableId,
              targetFieldId,
            }
          }));
        }
      }

      // Cleanup
      tempPath.remove();
      document.querySelectorAll('.tc-field.highlight').forEach(el => el.classList.remove('highlight'));
      fieldEl.classList.remove('highlight');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}
