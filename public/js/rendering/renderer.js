// ═══════ Rendering Orchestrator ═══════
import { store } from '../store.js';
import { renderSidebar } from './sidebar.js';
import { renderCanvas } from './canvas.js';
import { renderConnections } from './connections.js';
import { validateAllRelations } from '../services/validator.js';

export function renderAll() {
  renderSidebar();
  renderCanvas();
  renderConnections();
  updateValidationStatus();
  updateEmptyState();
}

function updateEmptyState() {
  const el = document.getElementById('empty-state');
  if (el) el.style.display = store.tables.length === 0 ? 'block' : 'none';
}

function updateValidationStatus() {
  const errors = validateAllRelations();
  const dot = document.getElementById('status-dot');
  const text = document.getElementById('status-text');
  if (!dot || !text) return;

  if (errors.length > 0) {
    dot.className = 'status-dot warning';
    text.textContent = `${errors.length} 个验证问题`;
    text.title = errors.join('\n');
  } else {
    dot.className = 'status-dot';
    text.textContent = '就绪';
    text.title = '';
  }
}

// Wire up auto-render on store changes
export function initRenderer() {
  store.on('tables:changed', renderAll);
  store.on('relations:changed', renderAll);
  store.on('selection:changed', renderAll);
}
