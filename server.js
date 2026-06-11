const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);

// ── Static files ──────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── WebSocket Signaling Server ───────────────────────────────
const wss = new WebSocketServer({ server, path: '/ws' });

/** @type {Map<string, Set<import('ws')>>} roomId -> peers */
const rooms = new Map();

/** @type {Map<import('ws'), { roomId: string, peerId: string }>} */
const peerMeta = new Map();

wss.on('connection', (ws) => {
  console.log('[ws] client connected');

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {
      // ── Room lifecycle ──────────────────────────────────
      case 'create-room': {
        const roomId = crypto.randomBytes(6).toString('hex');
        rooms.set(roomId, new Set([ws]));
        peerMeta.set(ws, { roomId, peerId: msg.peerId });
        ws.send(JSON.stringify({ type: 'room-created', roomId }));
        console.log(`[ws] room created: ${roomId}`);
        break;
      }

      case 'join-room': {
        const room = rooms.get(msg.roomId);
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
          break;
        }
        room.add(ws);
        peerMeta.set(ws, { roomId: msg.roomId, peerId: msg.peerId });

        // Notify the new peer about existing peers
        for (const peer of room) {
          if (peer === ws) continue;
          const meta = peerMeta.get(peer);
          if (meta) {
            ws.send(JSON.stringify({ type: 'peer-exists', peerId: meta.peerId }));
          }
        }

        // Notify existing peers about the new peer
        broadcast(room, {
          type: 'peer-joined',
          peerId: msg.peerId,
        }, ws);

        ws.send(JSON.stringify({ type: 'room-joined', roomId: msg.roomId }));
        console.log(`[ws] peer ${msg.peerId} joined room ${msg.roomId} (${room.size} peers)`);
        break;
      }

      case 'leave-room': {
        removePeer(ws);
        break;
      }

      // ── WebRTC signaling relay ──────────────────────────
      case 'offer':
      case 'answer':
      case 'ice-candidate': {
        const meta = peerMeta.get(ws);
        if (!meta) break;
        const room = rooms.get(meta.roomId);
        if (!room) break;

        // Relay to the specific target peer
        for (const peer of room) {
          const pm = peerMeta.get(peer);
          if (pm && pm.peerId === msg.targetPeerId) {
            peer.send(JSON.stringify({
              ...msg,
              senderPeerId: meta.peerId,
            }));
            break;
          }
        }
        break;
      }

      // ── State sync (full state broadcast) ───────────────
      case 'state-sync':
      case 'state-update': {
        const meta = peerMeta.get(ws);
        if (!meta) break;
        const room = rooms.get(meta.roomId);
        if (!room) break;

        broadcast(room, {
          ...msg,
          senderPeerId: meta.peerId,
        }, ws);
        break;
      }
    }
  });

  ws.on('close', () => {
    removePeer(ws);
    console.log('[ws] client disconnected');
  });

  ws.on('error', (err) => {
    console.error('[ws] error:', err.message);
  });
});

function broadcast(room, msg, exclude) {
  const data = JSON.stringify(msg);
  for (const peer of room) {
    if (peer !== exclude && peer.readyState === 1) {
      peer.send(data);
    }
  }
}

function removePeer(ws) {
  const meta = peerMeta.get(ws);
  if (!meta) return;

  const room = rooms.get(meta.roomId);
  if (room) {
    room.delete(ws);
    broadcast(room, { type: 'peer-left', peerId: meta.peerId }, ws);

    if (room.size === 0) {
      rooms.delete(meta.roomId);
      console.log(`[ws] room deleted (empty): ${meta.roomId}`);
    }
  }
  peerMeta.delete(ws);
}

// ── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n  DB Diagram Designer`);
  console.log(`  ───────────────────────────`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Signal:  ws://localhost:${PORT}/ws\n`);
});
