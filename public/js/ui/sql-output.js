// ═══════ SQL Output Modal ═══════
import { store } from '../store.js';
import { generateSQL } from '../services/sql-generator.js';
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';

export function initSqlOutput() {
  document.addEventListener('show-sql-modal', () => {
    if (store.tables.length === 0) { toast('没有数据表可以生成 SQL', 'warning'); return; }
    updateOutput();
    openModal('sql-modal');
  });

  // Dialect tabs
  document.getElementById('sql-dialect-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    store.sqlDialect = btn.dataset.dialect;
    document.querySelectorAll('#sql-dialect-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateOutput();
  });

  // Copy
  document.querySelector('[data-action="copy-sql"]')?.addEventListener('click', () => {
    const text = document.getElementById('sql-output').value;
    navigator.clipboard.writeText(text).then(
      () => toast('SQL 已复制到剪贴板', 'success'),
      () => { document.getElementById('sql-output').select(); document.execCommand('copy'); toast('已复制', 'success'); }
    );
  });

  // Download
  document.querySelector('[data-action="download-sql"]')?.addEventListener('click', () => {
    const sql = document.getElementById('sql-output').value;
    const blob = new Blob([sql], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema_${store.sqlDialect}.sql`;
    a.click();
    URL.revokeObjectURL(url);
    toast('SQL 文件已下载', 'success');
  });
}

function updateOutput() {
  const sql = generateSQL(store.sqlDialect);
  document.getElementById('sql-output').value = sql;
}
