import { useState } from 'react';
import { portraitUrl } from '../content/portraits.js';

/**
 * Opponent portrait. Locked rivals show a dark silhouette with a lock badge.
 * Falls back to the emoji when the image is missing or fails to load.
 * Images are lazy so screens only fetch the portraits they show.
 */
export default function Avatar({ id, emoji, locked = false, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const url = portraitUrl(id);
  const cls = `cg-avatar cg-avatar-${size}${locked ? ' is-locked' : ''}`;
  if (!url || failed) {
    return <span className={`${cls} is-emoji`} aria-hidden="true">{locked ? '🔒' : emoji}</span>;
  }
  return (
    <span className={cls} aria-hidden="true">
      <img src={url} alt="" loading="lazy" decoding="async" draggable="false" onError={() => setFailed(true)} />
      {locked && <span className="cg-avatar-lock">🔒</span>}
    </span>
  );
}
