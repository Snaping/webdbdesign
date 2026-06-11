// ═══════ WebSocket Signaling Client ═══════
import { WS_PATH } from '../config.js';

export class SignalingService {
  constructor() {
    this.ws = null;
    this._handlers = {};
    this._connected = false;
  }

  get connected() { return this._connected; }

  connect() {
    return new Promise((resolve, reject) => {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      this.ws = new WebSocket(`${proto}//${location.host}${WS_PATH}`);

      this.ws.onopen = () => {
        this._connected = true;
        this._emit('connected');
        resolve();
      };

      this.ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          this._emit(msg.type, msg);
        } catch {}
      };

      this.ws.onclose = () => {
        this._connected = false;
        this._emit('disconnected');
      };

      this.ws.onerror = (err) => {
        this._emit('error', err);
        reject(err);
      };
    });
  }

  send(msg) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  on(event, fn) {
    (this._handlers[event] ||= []).push(fn);
  }

  _emit(event, data) {
    (this._handlers[event] || []).forEach(fn => fn(data));
  }

  disconnect() {
    this.send({ type: 'leave-room' });
    this.ws?.close();
    this._connected = false;
  }
}
