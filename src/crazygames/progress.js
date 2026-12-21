/**
 * Save data for the CrazyGames build. Every function returns a new state object.
 * Stored as JSON under STORAGE_KEY through CGBridge.storage (SDK Data module,
 * localStorage when the SDK is not present).
 */
import { OPPONENTS } from './content/opponents.js';
import { SKINS } from './content/skins.js';

export const STORAGE_KEY = 'glimmerflip.v1';
export const DAILY_GOALS = ['win', 'puzzle', 'corner'];

export function defaultProgress() {
  return {
    v: 1,
    ladder: {},
    puzzles: {},
    bonusStars: 0,
    daily: { date: '', goals: {}, puzzleSolved: false },
    streak: { last: '', count: 0 },
    skin: 'dawn',
    tutorialDone: false,
    soundOn: true,
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Parses stored JSON; anything malformed falls back to defaults field by field. */
export function parseProgress(raw) {
  const base = defaultProgress();
  if (!raw) return base;
  let data;
  try { data = JSON.parse(raw); } catch { return base; }
  if (!isObj(data)) return base;
  const ladder = {};
  if (isObj(data.ladder)) {
    for (const o of OPPONENTS) {
      const s = Number(data.ladder[o.id]);
      if (Number.isInteger(s) && s >= 1 && s <= 3) ladder[o.id] = s;
    }
  }
  const puzzles = {};
  if (isObj(data.puzzles)) {
    for (const [k, v] of Object.entries(data.puzzles)) if (v === true && /^p\d+$/.test(k)) puzzles[k] = true;
  }
  const daily = isObj(data.daily) && typeof data.daily.date === 'string'
    ? {
      date: data.daily.date,
      goals: Object.fromEntries(DAILY_GOALS.filter((g) => isObj(data.daily.goals) && data.daily.goals[g] === true).map((g) => [g, true])),
      puzzleSolved: data.daily.puzzleSolved === true,
    }
    : base.daily;
  const streak = isObj(data.streak) && typeof data.streak.last === 'string' && Number.isInteger(data.streak.count)
    ? { last: data.streak.last, count: Math.max(0, data.streak.count) }
    : base.streak;
  return {
    ...base,
    ladder,
    puzzles,
    daily,
    streak,
    bonusStars: Number.isInteger(data.bonusStars) && data.bonusStars >= 0 ? data.bonusStars : 0,
    skin: SKINS.some((s) => s.id === data.skin) ? data.skin : base.skin,
    tutorialDone: data.tutorialDone === true,
    soundOn: data.soundOn !== false,
  };
}

export function loadProgress(storage) {
  return parseProgress(storage.getItem(STORAGE_KEY));
}

export function saveProgress(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Local calendar date as YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function previousDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/** Days since 2026-01-01, used to rotate the daily puzzle. */
export function dayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000);
}

/** Resets the daily goals when the calendar day changed. */
export function ensureDaily(state, today) {
  if (state.daily.date === today) return state;
  return { ...state, daily: { date: today, goals: {}, puzzleSolved: false } };
}

/** Counts today as played and extends or restarts the streak. */
export function markPlayed(state, today) {
  if (state.streak.last === today) return state;
  const count = state.streak.last === previousDay(today) ? state.streak.count + 1 : 1;
  return { ...state, streak: { last: today, count } };
}

/** Completes a daily goal once per day; each completion is worth one star. */
export function completeGoal(state, goal, today) {
  const s = ensureDaily(state, today);
  if (!DAILY_GOALS.includes(goal) || s.daily.goals[goal]) return s;
  return { ...s, bonusStars: s.bonusStars + 1, daily: { ...s.daily, goals: { ...s.daily.goals, [goal]: true } } };
}

export function solveDailyPuzzle(state, today) {
  const s = ensureDaily(state, today);
  if (s.daily.puzzleSolved) return s;
  return { ...s, bonusStars: s.bonusStars + 2, daily: { ...s.daily, puzzleSolved: true } };
}

/** Stars for a finished ladder match from the player's view. */
export function matchStars({ mine, theirs, assisted }) {
  if (mine <= theirs) return 0;
  if (mine - theirs < 10) return 1;
  return assisted ? 2 : 3;
}

export function recordLadder(state, opponentId, stars) {
  const best = state.ladder[opponentId] || 0;
  if (stars <= best) return state;
  return { ...state, ladder: { ...state.ladder, [opponentId]: stars } };
}

export function recordPuzzle(state, puzzleId) {
  if (state.puzzles[puzzleId]) return state;
  return { ...state, puzzles: { ...state.puzzles, [puzzleId]: true } };
}

export function totalStars(state) {
  const ladder = Object.values(state.ladder).reduce((a, b) => a + b, 0);
  return ladder + Object.keys(state.puzzles).length + state.bonusStars;
}

/** Index of the furthest unlocked rival (beaten rivals plus the next one). */
export function unlockedIndex(state) {
  let i = 0;
  while (i < OPPONENTS.length - 1 && state.ladder[OPPONENTS[i].id]) i += 1;
  return i;
}

/** First rival without three stars inside the unlocked range, or the furthest unlocked. */
export function nextOpponentIndex(state) {
  const top = unlockedIndex(state);
  if (!state.ladder[OPPONENTS[top].id]) return top;
  const missing = OPPONENTS.findIndex((o, i) => i <= top && (state.ladder[o.id] || 0) < 3);
  return missing >= 0 ? missing : top;
}

export function unlockedPuzzleIndex(state, total) {
  let i = 0;
  while (i < total - 1 && state.puzzles[`p${i + 1}`]) i += 1;
  return i;
}

export function skinUnlocked(state, skin) {
  return totalStars(state) >= skin.need;
}

export function nextSkin(state) {
  const stars = totalStars(state);
  return SKINS.find((s) => s.need > stars) || null;
}

export function setSkin(state, id) {
  const skin = SKINS.find((s) => s.id === id);
  if (!skin || !skinUnlocked(state, skin)) return state;
  return { ...state, skin: id };
}
