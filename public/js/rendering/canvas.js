// ═══════ Canvas & Table Card Rendering ═══════
import { store } from '../store.js';

export function renderCanvas() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;

  // Remove old cards
  canvas.querySelectorAll('.table-card').forEach(el => el.remove());

  store.tables.forEach(table => {
    canvas.appendChild(createCard(table));
  });
}

function createCard(table) {
  const card = document.createElement('div');
  card.className = `table-card${store.selectedTableId === table.id ? ' selected' : ''}`;
  card.id = `card-${table.id}`;
  card.style.left = table.x + 'px';
  card.style.top = table.y + 'px';

  // Header
  const header = document.createElement('div');
  header.className = 'tc-header';
  header.innerHTML = `
    <span class="tc-icon">${table.isJunction ? '🔗' : '📋'}</span>
    <span class="tc-name">${esc(table.name)}</span>
    ${table.isJunction ? '<span class="tc-junction">中间表</span>' : ''}
  `;

  // Context menu on right-click
  header.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    document.dispatchEvent(new CustomEvent('show-context-menu', {
      detail: { tableId: table.id, x: e.clientX, y: e.clientY }
    }));
  });

  card.appendChild(header);

  // Body: fields
  const body = document.createElement('div');
  body.className = 'tc-body';

  // Determine FK fields
  const fkFieldIds = new Set();
  store.getFKRelations().forEach(r => {
    if (r.sourceTableId === table.id) fkFieldIds.add(r.sourceFieldId);
    if (r.targetTableId === table.id) fkFieldIds.add(r.targetFieldId);
  });

  table.fields.forEach(field => {
    const el = document.createElement('div');
    el.className = 'tc-field';
    el.id = `field-${table.id}-${field.id}`;
    el.dataset.tableId = table.id;
    el.dataset.fieldId = field.id;

    el.innerHTML = `
      <span class="f-pk">${field.primaryKey ? '🔑' : ''}</span>
      <span class="f-fk">${fkFieldIds.has(field.id) ? '🔗' : ''}</span>
      <div class="f-info">
        <div class="f-name">${esc(field.name)}</div>
        <div class="f-meta">${esc(field.type)}${field.nullable ? ' · NULL' : ''}</div>
      </div>
      <div class="field-handle handle-left" data-side="left"></div>
      <div class="field-handle handle-right" data-side="right"></div>
    `;

    body.appendChild(el);
  });

  card.appendChild(body);
  return card;
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
