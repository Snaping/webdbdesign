// ═══════ Context Menu ═══════
export function initContextMenu() {
  const menu = document.getElementById('context-menu');
  if (!menu) return;

  let currentTableId = null;

  // Show on custom event
  document.addEventListener('show-context-menu', (e) => {
    currentTableId = e.detail.tableId;
    menu.style.left = e.detail.x + 'px';
    menu.style.top = e.detail.y + 'px';
    menu.classList.add('active');
  });

  // Hide on click outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.context-menu')) {
      menu.classList.remove('active');
      currentTableId = null;
    }
  });

  // Menu item actions
  menu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || !currentTableId) return;

    const action = btn.dataset.action;
    const id = currentTableId;
    menu.classList.remove('active');
    currentTableId = null;

    if (action === 'ctx-edit') {
      document.dispatchEvent(new CustomEvent('open-edit-table', { detail: { tableId: id } }));
    } else if (action === 'ctx-duplicate') {
      document.dispatchEvent(new CustomEvent('duplicate-table', { detail: { tableId: id } }));
    } else if (action === 'ctx-delete') {
      document.dispatchEvent(new CustomEvent('delete-table', { detail: { tableId: id } }));
    }
  });
}
