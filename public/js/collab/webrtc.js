// ═══════ WebRTC DataChannel Service ═══════

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]
};

export class WebRTCService {
  constructor(signaling) {
    this.signaling = signaling;
    /** @type {Map<string, { pc: RTCPeerConnection, dc: RTCDataChannel }>} */
    this.peers = new Map();
    this._handlers = {};
  }

  on(event, fn) {
    (this._handlers[event] ||= []).push(fn);
  }

  _emit(event, data) {
    (this._handlers[event] || []).forEach(fn => fn(data));
  }

  get peerCount() { return this.peers.size; }

  /**
   * Initiate offer to a remote peer.
   */
  async createOffer(targetPeerId) {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const dc = pc.createDataChannel('state', { ordered: true });

    this._setupDataChannel(dc, targetPeerId);
    this._setupPeerConnection(pc, targetPeerId);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    this.peers.set(targetPeerId, { pc, dc });

    // Wait for ICE gathering
    const fullOffer = await this._waitForICE(pc);
    this.signaling.send({
      type: 'offer',
      targetPeerId,
      offer: fullOffer,
    });
  }

  /**
   * Handle incoming offer and create answer.
   */
  async handleOffer(senderPeerId, offer) {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    this._setupPeerConnection(pc, senderPeerId);

    pc.ondatachannel = (e) => {
      this._setupDataChannel(e.channel, senderPeerId);
      this.peers.set(senderPeerId, { pc, dc: e.channel });
    };

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    const fullAnswer = await this._waitForICE(pc);
    this.signaling.send({
      type: 'answer',
      targetPeerId: senderPeerId,
      answer: fullAnswer,
    });
  }

  /**
   * Handle incoming answer.
   */
  async handleAnswer(senderPeerId, answer) {
    const peer = this.peers.get(senderPeerId);
    if (!peer) return;
    await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
  }

  /**
   * Handle ICE candidate from remote peer.
   */
  async handleICECandidate(senderPeerId, candidate) {
    const peer = this.peers.get(senderPeerId);
    if (!peer) return;
    await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
  }

  /**
   * Broadcast data to all connected peers.
   */
  broadcast(data) {
    const msg = JSON.stringify(data);
    for (const [id, peer] of this.peers) {
      if (peer.dc?.readyState === 'open') {
        peer.dc.send(msg);
      }
    }
  }

  /**
   * Remove a peer connection.
   */
  removePeer(peerId) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.dc?.close();
      peer.pc?.close();
      this.peers.delete(peerId);
      this._emit('peer-disconnected', peerId);
    }
  }

  closeAll() {
    for (const [id] of this.peers) {
      this.removePeer(id);
    }
  }

  // ── Internal ─────────────────────────────────────────

  _setupDataChannel(dc, peerId) {
    dc.onopen = () => {
      this._emit('peer-connected', peerId);
    };

    dc.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        this._emit('data', { peerId, data });
      } catch {}
    };

    dc.onclose = () => {
      this._emit('peer-disconnected', peerId);
    };
  }

  _setupPeerConnection(pc, peerId) {
    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.signaling.send({
          type: 'ice-candidate',
          targetPeerId: peerId,
          candidate: e.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        this.removePeer(peerId);
      }
    };
  }

  _waitForICE(pc) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve(pc.localDescription);
        return;
      }
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState === 'complete') {
          resolve(pc.localDescription);
        }
      });
      // Timeout after 2 seconds
      setTimeout(() => resolve(pc.localDescription), 2000);
    });
  }
}
