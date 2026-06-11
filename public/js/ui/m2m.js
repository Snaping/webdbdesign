// ═══════ Many-to-Many Modal ═══════
import { store } from '../store.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';

export function initM2M() {
  document.addEventListener('show-m2m-modal', () => {
    if (store.tables.length < 2) { toast('至少需要两个表', 'warning'); return; }

    const selA = document.getElementById('m2m-table-a');
    const selB = document.getElementById('m2m-table-b');
    const opts = store.tables.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    selA.innerHTML = opts;
    selB.innerHTML = opts;
    if (store.tables.length > 1) selB.selectedIndex = 1;
    document.getElementById('m2m-junction-name').value = '';
    openModal('m2m-modal');
  });

  document.querySelector('[data-action="create-m2m"]')?.addEventListener('click', createM2M);
}

function createM2M() {
  const tableAId = document.getElementById('m2m-table-a').value;
  const tableBId = document.getElementById('m2m-table-b').value;
  let junctionName = document.getElementById('m2m-junction-name').value.trim();

  if (tableAId === tableBId) { toast('请选择两个不同的表', 'error'); return; }

  const tA = store.getTable(tableAId);
  const tB = store.getTable(tableBId);
  if (!tA || !tB) return;

  if (!junctionName) junctionName = `${tA.name}_${tB.name}`;

  const pkA = tA.fields.find(f => f.primaryKey);
  const pkB = tB.fields.find(f => f.primaryKey);
  if (!pkA || !pkB) { toast('两个表都需要有主键字段', 'error'); return; }

  // Create junction table
  const junction = {
    id: uid(),
    name: junctionName,
    fields: [
      { id: uid(), name: 'id', type: 'INT', nullable: false, primaryKey: true },
      { id: uid(), name: `${tA.name}_id`, type: pkA.type, nullable: false, primaryKey: false },
      { id: uid(), name: `${tB.name}_id`, type: pkB.type, nullable: false, primaryKey: false },
    ],
    x: (tA.x + tB.x) / 2,
    y: (tA.y + tB.y) / 2,
    isJunction: true,
  };
  store.addTable(junction);

  // FK relations
  const fkA = junction.fields[1];
  const fkB = junction.fields[2];

  store.addRelation({
    id: uid(), type: 'fk',
    sourceTableId: junction.id, sourceFieldId: fkA.id,
    targetTableId: tableAId, targetFieldId: pkA.id,
  });
  store.addRelation({
    id: uid(), type: 'fk',
    sourceTableId: junction.id, sourceFieldId: fkB.id,
    targetTableId: tableBId, targetFieldId: pkB.id,
  });
  store.addRelation({
    id: uid(), type: 'm2m',
    tableAId, tableBId, junctionTableId: junction.id,
  });

  closeModal('m2m-modal');
  toast(`已创建多对多关系，中间表: "${junctionName}"`, 'success');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
