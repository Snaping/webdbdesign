// ═══════ SQL Import Modal ═══════
import { store } from '../store.js';
import { parseSQL } from '../services/sql-parser.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';

export function initSqlImport() {
  document.addEventListener('show-import-modal', () => {
    document.getElementById('sql-input').value = '';
    openModal('import-modal');
  });

  // File upload
  document.getElementById('sql-file-input')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { document.getElementById('sql-input').value = ev.target.result; };
    reader.readAsText(file);
  });

  // Import button
  document.querySelector('[data-action="import-sql"]')?.addEventListener('click', doImport);
}

function doImport() {
  const sql = document.getElementById('sql-input').value.trim();
  if (!sql) { toast('请输入或上传 SQL', 'warning'); return; }

  try {
    const result = parseSQL(sql);
    if (result.tables.length === 0) { toast('未检测到有效的 CREATE TABLE 语句', 'warning'); return; }

    const startX = 100 + store.tables.length * 30;
    const startY = 100;

    result.tables.forEach((table, idx) => {
      table.id = uid();
      table.fields.forEach(f => f.id = uid());
      table.x = startX + (idx % 3) * 280;
      table.y = startY + Math.floor(idx / 3) * 280;
      table.isJunction = false;
      store.addTable(table);
    });

    // Wire FK relations
    result.foreignKeys.forEach(fk => {
      const srcTable = store.tables.find(t => t.name === fk.table);
      const tgtTable = store.tables.find(t => t.name === fk.refTable);
      if (!srcTable || !tgtTable) return;
      const srcField = srcTable.fields.find(f => f.name === fk.column);
      const tgtField = tgtTable.fields.find(f => f.name === fk.refColumn);
      if (!srcField || !tgtField) return;

      store.addRelation({
        id: uid(), type: 'fk',
        sourceTableId: srcTable.id, sourceFieldId: srcField.id,
        targetTableId: tgtTable.id, targetFieldId: tgtField.id,
      });
    });

    closeModal('import-modal');
    toast(`已导入 ${result.tables.length} 个表和 ${result.foreignKeys.length} 个外键`, 'success');
  } catch (e) {
    toast(`解析失败: ${e.message}`, 'error');
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}
