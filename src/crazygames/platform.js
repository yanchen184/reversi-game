/**
 * Thin wrapper around window.CGBridge (public/cg-bridge.js) with the game's
 * own ad pacing. Without the bridge (unit tests) every call is a no-op.
 */
export const REWARDED_COOLDOWN_MS = 45_000;
export const MIDGAME_INTERVAL_MS = 180_000;

const memoryStore = new Map();
const STUB = {
  available: false,
  lang: 'en',
  deviceType: 'desktop',
  isMuted: false,
  init: async () => null,
  onMuteChange: (fn) => { fn(false); return () => {}; },
  loadingStart() {}, loadingStop() {}, gameplayStart() {}, gameplayStop() {}, happytime() {},
  midgame: async () => false,
  rewarded: async () => false,
  storage: {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => { memoryStore.set(k, String(v)); },
    removeItem: (k) => { memoryStore.delete(k); },
  },
};

export function bridge() {
  return (typeof window !== 'undefined' && window.CGBridge) || STUB;
}

let lastRewardedAt = -Infinity;
let lastMidgameAt = -Infinity;

/** Milliseconds until another rewarded ad may be offered. */
export function rewardedCooldownLeft(now = Date.now()) {
  return Math.max(0, lastRewardedAt + REWARDED_COOLDOWN_MS - now);
}

const setPaused = (on) => { if (typeof window !== 'undefined') window.__cgPaused = on; };

/**
 * Shows a rewarded ad and resolves true when the reward should be granted.
 * Without the SDK the reward is granted directly.
 */
export async function showRewarded() {
  const b = bridge();
  if (!b.available) return true;
  if (rewardedCooldownLeft() > 0) return false;
  const ok = await b.rewarded({ onPause: () => setPaused(true), onResume: () => setPaused(false) });
  if (ok) lastRewardedAt = Date.now();
  return ok;
}

/** Shows a midgame ad at a natural break, at most once every three minutes. */
export async function maybeMidgame() {
  const b = bridge();
  if (!b.available || Date.now() - lastMidgameAt < MIDGAME_INTERVAL_MS) return false;
  lastMidgameAt = Date.now();
  return b.midgame({ onPause: () => setPaused(true), onResume: () => setPaused(false) });
}

export function isMobileDevice() {
  return bridge().deviceType !== 'desktop';
}
