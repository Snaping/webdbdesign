// ═══════ Application Entry Point ═══════
import { store } from './store.js';
import { loadState } from './services/storage.js';
import { validateFK } from './services/validator.js';
import { renderAll, initRenderer } from './rendering/renderer.js';
import { initDrag } from './interactions/drag.js';
import { initConnection } from './interactions/connection.js';
import { initPan } from './interactions/pan.js';
import { initContextMenu } from './interactions/context-menu.js';
import { initKeyboard } from './interactions/keyboard.js';
import { initModals } from './ui/modal.js';
import { toast } from './ui/toast.js';
import { initEditTable } from './ui/edit-table.js';
import { initSqlOutput } from './ui/sql-output.js';
import { initSqlImport } from './ui/sql-import.js';
import { initM2M } from './ui/m2m.js';
import { initCollabUI } from './ui/collab-ui.js';
import { CollabManager } from './collab/collab-manager.js';

// ── Initialize all modules ────────────────────────────
function init() {
  // Load persisted state
  const saved = loadState();
  if (saved) {
    store.tables = saved.tables || [];
    store.relations = saved.relations || [];
  }

  // Rendering
  initRenderer();
  renderAll();

  // Interactions
  initDrag();
  initConnection();
  initPan();
  initContextMenu();
  initKeyboard();

  // UI
  initModals();
  initEditTable();
  initSqlOutput();
  initSqlImport();
  initM2M();

  // Collaboration
  const collab = new CollabManager();
  initCollabUI(collab);

  // Wire up store changes → collab broadcast
  store.on('tables:changed', () => collab.broadcastState());
  store.on('relations:changed', () => collab.broadcastState());

  // ── Global event delegation ───────────────────────────
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    switch (action) {
      case 'add-table':
        handleAddTable();
        break;
      case 'select-table':
        store.selectTable(id);
        break;
      case 'edit-table':
        document.dispatchEvent(new CustomEvent('open-edit-table', { detail: { tableId: id } }));
        break;
      case 'delete-table':
        handleDeleteTable(id);
        break;
      case 'show-sql':
        document.dispatchEvent(new CustomEvent('show-sql-modal'));
        break;
      case 'show-import':
        document.dispatchEvent(new CustomEvent('show-import-modal'));
        break;
      case 'show-m2m':
        document.dispatchEvent(new CustomEvent('show-m2m-modal'));
        break;
      case 'show-collab':
        document.dispatchEvent(new CustomEvent('show-collab-modal'));
        break;
      case 'auto-layout':
        handleAutoLayout();
        break;
    }
  });

  // Table card click to select
  document.getElementById('canvas')?.addEventListener('mousedown', (e) => {
    const card = e.target.closest('.table-card');
    if (card && !e.target.closest('.field-handle')) {
      const tableId = card.id.replace('card-', '');
      store.selectTable(tableId);
    }
  });

  // Connection creation
  document.addEventListener('create-relation', (e) => {
    const { sourceTableId, sourceFieldId, targetTableId, targetFieldId } = e.detail;
    const error = validateFK(sourceTableId, sourceFieldId, targetTableId, targetFieldId);
    if (error) {
      toast(error, 'error');
      return;
    }
    store.addRelation({
      id: uid(),
      type: 'fk',
      sourceTableId,
      sourceFieldId,
      targetTableId,
      targetFieldId,
    });
    const srcTable = store.getTable(sourceTableId);
    const tgtTable = store.getTable(targetTableId);
    const srcField = srcTable?.fields.find(f => f.id === sourceFieldId);
    const tgtField = tgtTable?.fields.find(f => f.id === targetFieldId);
    toast(`已创建外键: ${srcTable?.name}.${srcField?.name} → ${tgtTable?.name}.${tgtField?.name}`, 'success');
  });

  // Duplicate table
  document.addEventListener('duplicate-table', (e) => {
    const original = store.getTable(e.detail.tableId);
    if (!original) return;
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = uid();
    copy.name = original.name + '_copy';
    copy.x += 40;
    copy.y += 40;
    copy.fields.forEach(f => f.id = uid());
    store.addTable(copy);
    toast(`已复制表 "${original.name}"`, 'success');
  });

  // Delete table
  document.addEventListener('delete-table', (e) => {
    handleDeleteTable(e.detail.tableId);
  });

  // Welcome toast
  if (store.tables.length === 0) {
    setTimeout(() => toast('欢迎使用 DB 设计器！点击「添加数据表」开始', 'info'), 500);
  }

  console.log('✅ DB Diagram Designer initialized');
}

// ── Helpers ─────────────────────────────────────────────

function handleAddTable() {
  const count = store.tables.length + 1;
  const table = {
    id: uid(),
    name: `table_${count}`,
    fields: [{ id: uid(), name: 'id', type: 'INT', nullable: false, primaryKey: true }],
    x: 100 + (store.tables.length % 4) * 260,
    y: 100 + Math.floor(store.tables.length / 4) * 250,
    isJunction: false,
  };
  store.addTable(table);
  store.selectTable(table.id);
  toast(`已创建表 "${table.name}"`, 'success');
}

function handleDeleteTable(id) {
  const table = store.getTable(id);
  if (!table) return;
  store.removeTable(id);
  toast(`已删除表 "${table.name}"`, 'info');
}

function handleAutoLayout() {
  if (store.tables.length === 0) return;

  const nonJunction = store.tables.filter(t => !t.isJunction);
  const junction = store.tables.filter(t => t.isJunction);

  const cols = Math.ceil(Math.sqrt(nonJunction.length));
  const spacingX = 300;
  const spacingY = 260;

  nonJunction.forEach((table, idx) => {
    table.x = 100 + (idx % cols) * spacingX;
    table.y = 80 + Math.floor(idx / cols) * spacingY;
  });

  junction.forEach(table => {
    const parentRels = store.getFKRelations().filter(r => r.sourceTableId === table.id);
    if (parentRels.length >= 2) {
      const p1 = store.getTable(parentRels[0].targetTableId);
      const p2 = store.getTable(parentRels[1].targetTableId);
      if (p1 && p2) {
        table.x = (p1.x + p2.x) / 2;
        table.y = (p1.y + p2.y) / 2 + 60;
      }
    }
  });

  renderAll();
  toast('已自动布局', 'success');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ── Boot ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
