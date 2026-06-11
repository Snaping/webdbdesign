// ═══════ Sidebar Rendering ═══════
import { store } from '../store.js';

export function renderSidebar() {
  const list = document.getElementById('table-list');
  if (!list) return;
  list.innerHTML = '';

  store.tables.forEach(table => {
    const item = document.createElement('div');
    item.className = `table-item${store.selectedTableId === table.id ? ' selected' : ''}`;
    item.dataset.tableId = table.id;

    const fkCount = store.getFKRelations().filter(r =>
      r.sourceTableId === table.id || r.targetTableId === table.id
    ).length;

    item.innerHTML = `
      <div class="table-item-header" data-action="select-table" data-id="${table.id}">
        <span class="ti-icon">${table.isJunction ? '🔗' : '📋'}</span>
        <span class="ti-name">${esc(table.name)}</span>
        ${fkCount > 0 ? `<span class="ti-badge">${fkCount} FK</span>` : ''}
        <button class="ti-btn" data-action="edit-table" data-id="${table.id}" title="编辑">✏️</button>
        <button class="ti-btn danger" data-action="delete-table" data-id="${table.id}" title="删除">✕</button>
      </div>
      <div class="table-item-body">
        ${table.fields.map(f => `
          <div class="field-row">
            <span class="fr-pk">${f.primaryKey ? '🔑' : ''}</span>
            <span class="fr-name">${esc(f.name)}</span>
            <span class="fr-type">${esc(f.type)}</span>
            <span class="fr-null">${f.nullable ? 'NULL' : ''}</span>
          </div>
        `).join('')}
      </div>
    `;

    // Double-click to expand
    item.querySelector('.table-item-header').addEventListener('dblclick', (e) => {
      e.preventDefault();
      item.classList.toggle('expanded');
    });

    list.appendChild(item);
  });
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
