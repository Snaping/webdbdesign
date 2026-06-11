// ═══════ Edit Table Modal Logic ═══════
import { store } from '../store.js';
import { FIELD_TYPES } from '../config.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';

export function initEditTable() {
  document.addEventListener('open-edit-table', (e) => {
    openEditor(e.detail.tableId);
  });

  // Add field row button
  document.querySelector('[data-action="add-editor-field"]')?.addEventListener('click', addFieldRow);

  // Save button
  document.querySelector('[data-action="save-table-edit"]')?.addEventListener('click', saveEdit);
}

function openEditor(tableId) {
  const table = store.getTable(tableId);
  if (!table) return;

  store.editingTableId = tableId;
  document.getElementById('edit-table-name').value = table.name;
  document.getElementById('edit-modal-title').textContent = `编辑表: ${table.name}`;

  const list = document.getElementById('edit-fields-list');
  list.innerHTML = '';
  table.fields.forEach(f => list.appendChild(createRow(f)));

  openModal('edit-modal');
}

function createRow(field) {
  const row = document.createElement('div');
  row.className = 'fe-row';
  row.dataset.fieldId = field.id;
  row.innerHTML = `
    <span class="fe-drag">⠿</span>
    <input type="text" class="fe-name" value="${esc(field.name)}" placeholder="字段名">
    <select class="fe-type">
      ${FIELD_TYPES.map(t => `<option value="${t}" ${getBase(field.type) === t ? 'selected' : ''}>${t}</option>`).join('')}
    </select>
    <input type="checkbox" class="fe-nullable" ${field.nullable ? 'checked' : ''}>
    <input type="checkbox" class="fe-pk" ${field.primaryKey ? 'checked' : ''}>
    <button class="fe-remove" type="button">✕</button>
  `;
  row.querySelector('.fe-remove').addEventListener('click', () => row.remove());
  return row;
}

function addFieldRow() {
  const list = document.getElementById('edit-fields-list');
  const row = createRow({ id: uid(), name: '', type: 'VARCHAR', nullable: true, primaryKey: false });
  list.appendChild(row);
  row.querySelector('.fe-name').focus();
}

function saveEdit() {
  const table = store.getTable(store.editingTableId);
  if (!table) return;

  const newName = document.getElementById('edit-table-name').value.trim();
  if (!newName) { toast('表名不能为空', 'error'); return; }

  const rows = document.querySelectorAll('#edit-fields-list .fe-row');
  const fields = [];
  const names = new Set();
  let err = false;

  rows.forEach(row => {
    const name = row.querySelector('.fe-name').value.trim();
    const type = row.querySelector('.fe-type').value;
    const nullable = row.querySelector('.fe-nullable').checked;
    const pk = row.querySelector('.fe-pk').checked;

    if (!name) { toast('字段名不能为空', 'error'); err = true; return; }
    if (names.has(name.toLowerCase())) { toast(`字段名 "${name}" 重复`, 'error'); err = true; return; }
    names.add(name.toLowerCase());

    fields.push({
      id: row.dataset.fieldId || uid(),
      name, type, nullable, primaryKey: pk,
    });
  });

  if (err || fields.length === 0) {
    if (fields.length === 0) toast('至少需要一个字段', 'error');
    return;
  }

  // Clean up orphaned relations
  const fieldIds = new Set(fields.map(f => f.id));
  store.relations = store.relations.filter(r => {
    if (r.type !== 'fk') return true;
    if (r.sourceTableId === table.id && !fieldIds.has(r.sourceFieldId)) return false;
    if (r.targetTableId === table.id && !fieldIds.has(r.targetFieldId)) return false;
    return true;
  });

  store.updateTable(table.id, { name: newName, fields });
  closeModal('edit-modal');
  toast(`表 "${newName}" 已更新`, 'success');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function getBase(type) {
  return type.replace(/\(.*\)/, '').trim().toUpperCase();
}
