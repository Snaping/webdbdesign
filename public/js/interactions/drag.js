// ═══════ Table Drag Interaction ═══════
import { store } from '../store.js';
import { renderConnections } from '../rendering/connections.js';

export function initDrag() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;

  canvas.addEventListener('mousedown', (e) => {
    const header = e.target.closest('.tc-header');
    if (!header || e.button !== 0) return;

    const card = header.closest('.table-card');
    if (!card) return;

    const tableId = card.id.replace('card-', '');
    const table = store.getTable(tableId);
    if (!table) return;

    e.preventDefault();
    card.classList.add('dragging');

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = table.x;
    const origY = table.y;

    function onMove(e) {
      table.x = Math.max(0, origX + e.clientX - startX);
      table.y = Math.max(0, origY + e.clientY - startY);
      card.style.left = table.x + 'px';
      card.style.top = table.y + 'px';
      renderConnections();
    }

    function onUp() {
      card.classList.remove('dragging');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}
