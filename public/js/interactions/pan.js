// ═══════ Canvas Pan ═══════
export function initPan() {
  const container = document.getElementById('canvas-container');
  if (!container) return;

  let isPanning = false;
  let startScroll = { x: 0, y: 0 };
  let startMouse = { x: 0, y: 0 };

  container.addEventListener('mousedown', (e) => {
    const canvas = document.getElementById('canvas');
    if (e.button === 1 || (e.button === 0 && e.target === canvas)) {
      if (e.button === 1) e.preventDefault();
      isPanning = true;
      startScroll = { x: container.scrollLeft, y: container.scrollTop };
      startMouse = { x: e.clientX, y: e.clientY };
      container.style.cursor = 'grabbing';
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!isPanning) return;
    container.scrollLeft = startScroll.x - (e.clientX - startMouse.x);
    container.scrollTop = startScroll.y - (e.clientY - startMouse.y);
  });

  document.addEventListener('mouseup', () => {
    if (isPanning) {
      isPanning = false;
      container.style.cursor = '';
    }
  });
}
