// ═══════ Collaboration Manager ═══════
import { store } from '../store.js';
import { SignalingService } from './signaling.js';
import { WebRTCService } from './webrtc.js';

export class CollabManager {
  constructor() {
    this.peerId = this._generateId();
    this.signaling = new SignalingService();
    this.rtc = new WebRTCService(this.signaling);
    this.roomId = null;
    this.isHost = false;
    this._handlers = {};
    this._connected = false;

    this._setupSignaling();
    this._setupWebRTC();
  }

  get isConnected() { return this._connected; }
  getPeerCount() { return this.rtc.peerCount; }

  on(event, fn) {
    (this._handlers[event] ||= []).push(fn);
  }

  _emit(event, data) {
    (this._handlers[event] || []).forEach(fn => fn(data));
  }

  async createRoom() {
    if (!this.signaling.connected) {
      await this.signaling.connect();
    }
    this.isHost = true;
    this.signaling.send({ type: 'create-room', peerId: this.peerId });
  }

  async joinRoom(roomId) {
    if (!this.signaling.connected) {
      await this.signaling.connect();
    }
    this.isHost = false;
    this.roomId = roomId;
    this.signaling.send({ type: 'join-room', roomId, peerId: this.peerId });
  }

  leave() {
    this.signaling.disconnect();
    this.rtc.closeAll();
    this._connected = false;
    this.roomId = null;
    this.isHost = false;
    this._emit('peers-changed');
  }

  broadcastState() {
    if (!this._connected) return;
    this.rtc.broadcast({
      type: 'state-update',
      tables: store.tables,
      relations: store.relations,
    });
  }

  // ── Signaling event handling ─────────────────────────

  _setupSignaling() {
    this.signaling.on('room-created', (msg) => {
      this.roomId = msg.roomId;
      this._connected = true;
      this._emit('room-created', msg.roomId);
    });

    this.signaling.on('room-joined', () => {
      this._connected = true;
    });

    this.signaling.on('peer-joined', (msg) => {
      // A new peer joined — as host or existing peer, create offer
      this.rtc.createOffer(msg.peerId);
    });

    this.signaling.on('peer-exists', (msg) => {
      // We joined and this peer already exists — they will send us an offer
    });

    this.signaling.on('peer-left', (msg) => {
      this.rtc.removePeer(msg.peerId);
      this._emit('peers-changed');
    });

    // WebRTC signaling relay
    this.signaling.on('offer', (msg) => {
      this.rtc.handleOffer(msg.senderPeerId, msg.offer);
    });

    this.signaling.on('answer', (msg) => {
      this.rtc.handleAnswer(msg.senderPeerId, msg.answer);
    });

    this.signaling.on('ice-candidate', (msg) => {
      this.rtc.handleICECandidate(msg.senderPeerId, msg.candidate);
    });

    // State sync from host or other peers
    this.signaling.on('state-sync', (msg) => {
      this._applyRemoteState(msg);
    });

    this.signaling.on('state-update', (msg) => {
      this._applyRemoteState(msg);
    });

    this.signaling.on('disconnected', () => {
      this._connected = false;
      this._emit('peers-changed');
    });
  }

  _setupWebRTC() {
    this.rtc.on('peer-connected', (peerId) => {
      this._emit('peers-changed');

      // If host, send full state to newly connected peer
      if (this.isHost) {
        const snapshot = store.getSnapshot();
        this.rtc.broadcast({
          type: 'state-sync',
          ...snapshot,
        });
      }
    });

    this.rtc.on('peer-disconnected', () => {
      this._emit('peers-changed');
    });

    this.rtc.on('data', ({ peerId, data }) => {
      if (data.type === 'state-update' || data.type === 'state-sync') {
        this._applyRemoteState(data);
      }
    });
  }

  _applyRemoteState(msg) {
    if (msg.tables && msg.relations) {
      store.loadState(msg.tables, msg.relations);
    }
  }

  _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }
}
