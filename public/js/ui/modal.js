// ═══════ Modal Manager ═══════
export function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

export function initModals() {
  // Close on backdrop click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  });

  // Close buttons via data-action
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="close-modal"]');
    if (btn) closeModal(btn.dataset.modal);
  });
}
