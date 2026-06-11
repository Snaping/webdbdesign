// ═══════ Collaboration UI ═══════
import { openModal } from './modal.js';
import { toast } from './toast.js';
import { CollabManager } from '../collab/collab-manager.js';

let collab = null;

export function initCollabUI(manager) {
  collab = manager;

  document.addEventListener('show-collab-modal', () => {
    updatePeerList();
    openModal('collab-modal');
  });

  document.querySelector('[data-action="create-room"]')?.addEventListener('click', () => {
    collab.createRoom();
    document.getElementById('room-id-display').classList.remove('hidden');
    document.getElementById('btn-copy-room').classList.remove('hidden');
    toast('协作房间已创建', 'success');
    updateStatusBar();
  });

  document.querySelector('[data-action="copy-room-id"]')?.addEventListener('click', () => {
    const input = document.getElementById('room-id-input');
    navigator.clipboard.writeText(input.value).then(() => toast('房间 ID 已复制', 'success'));
  });

  document.querySelector('[data-action="join-room"]')?.addEventListener('click', () => {
    const roomId = document.getElementById('join-room-input').value.trim();
    if (!roomId) { toast('请输入房间 ID', 'warning'); return; }
    collab.joinRoom(roomId);
    toast('已加入协作房间', 'success');
    updateStatusBar();
  });

  document.querySelector('[data-action="leave-room"]')?.addEventListener('click', () => {
    collab.leave();
    document.getElementById('room-id-display').classList.add('hidden');
    document.getElementById('btn-copy-room').classList.add('hidden');
    toast('已断开协作', 'info');
    updateStatusBar();
    updatePeerList();
  });

  // Listen for collab events
  collab.on('peers-changed', updatePeerList);
  collab.on('room-created', (roomId) => {
    document.getElementById('room-id-input').value = roomId;
  });
}

function updatePeerList() {
  const list = document.getElementById('collab-peer-list');
  if (!list || !collab) return;

  if (!collab.isConnected) {
    list.innerHTML = '<p class="text-muted">暂无连接的协作者</p>';
    return;
  }

  const peers = collab.getPeerCount();
  list.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px">
      <span style="width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block"></span>
      <span>你 (${collab.isHost ? '主持人' : '协作者'})</span>
    </div>
    <p class="text-muted" style="margin-top:8px">${peers} 位协作者已连接</p>
  `;
}

function updateStatusBar() {
  const peerCount = document.getElementById('peer-count');
  const peerNum = document.getElementById('peer-num');
  const statusText = document.getElementById('status-text');
  if (!peerCount || !statusText) return;

  if (collab && collab.isConnected) {
    peerCount.classList.remove('hidden');
    peerNum.textContent = collab.getPeerCount();
  } else {
    peerCount.classList.add('hidden');
  }
}
