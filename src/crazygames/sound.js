/**
 * Synthesised sound effects (no audio files). The AudioContext is suspended
 * whenever the platform or the player mutes audio.
 */
let ctx = null;
let platformMuted = false;
let playerMuted = false;

function context() {
  if (!ctx && typeof window !== 'undefined') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  return ctx;
}

function sync() {
  const c = ctx;
  if (!c) return;
  if (platformMuted || playerMuted) {
    if (c.state === 'running') c.suspend().catch(() => {});
  } else if (c.state === 'suspended') {
    c.resume().catch(() => {});
  }
}

export function setPlatformMuted(m) { platformMuted = m; sync(); }
export function setPlayerMuted(m) { playerMuted = m; sync(); }

/** Creates the context on the first user gesture (browser autoplay rules). */
export function unlockAudio() {
  context();
  sync();
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const c = context();
  if (!c || platformMuted || playerMuted || c.state !== 'running') return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  place: () => tone(520, 0, 0.09, 'triangle'),
  flip: (n) => { for (let i = 0; i < Math.min(n, 6); i += 1) tone(660 + i * 40, 0.05 + i * 0.035, 0.07, 'sine', 0.06); },
  moon: () => tone(330, 0, 0.1, 'triangle', 0.09),
  hint: () => { tone(880, 0, 0.12); tone(1175, 0.08, 0.14); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.1)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.26, 'sine', 0.09)),
  click: () => tone(440, 0, 0.05, 'square', 0.03),
};
