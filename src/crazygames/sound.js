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

function live() {
  const c = context();
  if (!c || platformMuted || playerMuted || c.state !== 'running') return null;
  return c;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12, endFreq = null) {
  const c = live();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

let noiseBuffer = null;

/** Band-passed white noise burst: the wooden "tock" of a stone and the shimmer of a corner. */
function noise(start, dur, freq, gain, q = 1.2) {
  const c = live();
  if (!c) return;
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const t0 = c.currentTime + start;
  const src = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const g = c.createGain();
  src.buffer = noiseBuffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  filter.Q.setValueAtTime(q, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

/** Flip ticks follow the board's outward stagger (55 ms per ring). Bigger captures end on a chime. */
function flipTicks(n, mine) {
  const count = Math.min(n, 8);
  const base = mine ? 700 : 520;
  for (let i = 0; i < count; i += 1) {
    const at = 0.06 + i * 0.045;
    tone(base + i * 55, at, 0.07, 'triangle', 0.05 + i * 0.006);
    noise(at, 0.03, 3200, 0.05, 2);
  }
  if (mine && n >= 4) tone(base * 2, 0.08 + count * 0.045, 0.22, 'sine', 0.06);
}

export const sfx = {
  place: () => { tone(190, 0, 0.14, 'sine', 0.28, 70); noise(0, 0.05, 1800, 0.18); tone(560, 0, 0.07, 'triangle', 0.06); },
  moon: () => { tone(150, 0, 0.14, 'sine', 0.22, 60); noise(0, 0.05, 1300, 0.14); },
  flip: (n, mine = true) => flipTicks(n, mine),
  corner: (mine = true) => {
    const notes = mine ? [784, 988, 1175, 1568] : [392, 466, 587];
    notes.forEach((f, i) => tone(f, 0.12 + i * 0.07, 0.35, 'triangle', 0.08));
    noise(0.1, 0.5, mine ? 5200 : 2400, 0.07, 0.7);
    tone(mine ? 98 : 82, 0.05, 0.3, 'sine', 0.2, 55);
  },
  hint: () => { tone(880, 0, 0.12); tone(1175, 0.08, 0.14); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.1)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.26, 'sine', 0.09)),
  click: () => tone(440, 0, 0.05, 'square', 0.03),
};
