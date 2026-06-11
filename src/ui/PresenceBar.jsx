import { useAwareness } from '../hooks/useStore.js';
import { localUser, ROOM } from '../model/ydoc.js';

function initials(name) {
  return (name || '?').replace(/^User-/, '').slice(0, 2).toUpperCase();
}

export default function PresenceBar() {
  const peers = useAwareness();
  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
  };

  return (
    <div className="presence">
      <span className="room">
        房间 <code>{ROOM}</code>
      </span>
      <button className="btn small" onClick={copyLink} title="复制协作链接分享给他人">
        分享链接
      </button>
      <div className="avatars">
        <span
          className="avatar me"
          style={{ background: localUser.color }}
          title={localUser.name + '（你）'}
        >
          {initials(localUser.name)}
        </span>
        {peers.map((p) => (
          <span key={p.clientId} className="avatar" style={{ background: p.color }} title={p.name}>
            {initials(p.name)}
          </span>
        ))}
      </div>
      <span className="peer-count">{peers.length + 1} 人在线</span>
    </div>
  );
}
