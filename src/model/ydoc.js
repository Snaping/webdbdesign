import * as Y from 'yjs';
import { WebrtcProvider } from 'y-webrtc';

// Resolve the collaboration room from the URL (?room=...). If absent, generate
// one and write it back so the link can be shared with collaborators.
function resolveRoom() {
  const url = new URL(window.location.href);
  let room = url.searchParams.get('room');
  if (!room) {
    room = 'db-' + Math.random().toString(36).slice(2, 8);
    url.searchParams.set('room', room);
    window.history.replaceState({}, '', url.toString());
  }
  return room;
}

export const ROOM = resolveRoom();

// The Y.Doc is the single source of truth for the whole schema.
export const ydoc = new Y.Doc();
export const ymTables = ydoc.getMap('tables'); // id -> table object
export const ymRels = ydoc.getMap('relations'); // id -> relation object
export const ymMeta = ydoc.getMap('meta'); // shared settings, e.g. { dialect }

const USER_COLORS = [
  '#ef4444', '#f59e0b', '#10b981', '#3b82f6',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
];

export const localUser = {
  id: 'u_' + Math.random().toString(36).slice(2, 8),
  name: 'User-' + Math.random().toString(36).slice(2, 6),
  color: USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)],
};

// WebrtcProvider's transport is the WebRTC DataChannel. Peers in the same room
// discover each other via the signaling servers, then sync the Y.Doc P2P.
// maxConns/filterBcConns let multiple local tabs interconnect as well.
export const provider = new WebrtcProvider(ROOM, ydoc, {
  signaling: ['ws://localhost:4444', 'wss://y-webrtc-eu.fly.dev'],
  maxConns: Number.POSITIVE_INFINITY,
  filterBcConns: false,
});

export const awareness = provider.awareness;
awareness.setLocalStateField('user', localUser);
