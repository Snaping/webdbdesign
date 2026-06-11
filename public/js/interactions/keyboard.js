// ═══════ Keyboard Shortcuts ═══════
import { store } from '../store.js';

export function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    // Don't trigger in form inputs
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (store.selectedTableId) {
        document.dispatchEvent(new CustomEvent('delete-table', {
          detail: { tableId: store.selectedTableId }
        }));
      }
    }

    if (e.key === 'e' || e.key === 'E') {
      if (store.selectedTableId) {
        document.dispatchEvent(new CustomEvent('open-edit-table', {
          detail: { tableId: store.selectedTableId }
        }));
      }
    }

    if (e.key === 'n' || e.key === 'N') {
      document.dispatchEvent(new CustomEvent('add-table'));
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      document.dispatchEvent(new CustomEvent('show-sql-modal'));
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
      e.preventDefault();
      document.dispatchEvent(new CustomEvent('show-import-modal'));
    }

    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    }
  });
}
