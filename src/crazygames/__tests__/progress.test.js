import { describe, it, expect } from 'vitest';
import {
  defaultProgress, parseProgress, loadProgress, saveProgress, STORAGE_KEY, dayKey, dayNumber,
  markPlayed, completeGoal, solveDailyPuzzle, matchStars, recordLadder, recordPuzzle,
  totalStars, unlockedIndex, nextOpponentIndex, unlockedPuzzleIndex, nextSkin, setSkin,
} from '../progress.js';
import { OPPONENTS } from '../content/opponents.js';
import { SKINS } from '../content/skins.js';
import { STRINGS, t, setLang, pickText } from '../i18n.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('progress storage', () => {
  it('round-trips through storage and survives garbage', () => {
    const storage = memoryStorage();
    expect(loadProgress(storage)).toEqual(defaultProgress());
    const s = recordLadder(recordPuzzle(defaultProgress(), 'p1'), 'pip', 3);
    saveProgress(storage, s);
    expect(loadProgress(storage)).toEqual(s);
    storage.setItem(STORAGE_KEY, '{not json');
    expect(loadProgress(storage)).toEqual(defaultProgress());
    expect(parseProgress(JSON.stringify({ ladder: { pip: 'x', bramble: 9 }, bonusStars: -4 }))).toEqual(
      expect.objectContaining({ bonusStars: 0 }),
    );
  });

  it('does not mutate the input state', () => {
    const s = Object.freeze(defaultProgress());
    expect(() => recordLadder(s, 'pip', 2)).not.toThrow();
    expect(s.ladder).toEqual({});
  });
});

describe('daily loop', () => {
  it('counts streaks across consecutive days and restarts after a gap', () => {
    let s = markPlayed(defaultProgress(), '2026-12-20');
    s = markPlayed(s, '2026-12-21');
    s = markPlayed(s, '2026-12-21');
    expect(s.streak).toEqual({ last: '2026-12-21', count: 2 });
    s = markPlayed(s, '2026-12-24');
    expect(s.streak.count).toBe(1);
  });

  it('pays each daily goal once per day and resets the next day', () => {
    let s = completeGoal(defaultProgress(), 'win', '2026-12-21');
    s = completeGoal(s, 'win', '2026-12-21');
    s = completeGoal(s, 'nonsense', '2026-12-21');
    s = solveDailyPuzzle(s, '2026-12-21');
    s = solveDailyPuzzle(s, '2026-12-21');
    expect(s.bonusStars).toBe(3);
    s = completeGoal(s, 'win', '2026-12-22');
    expect(s.bonusStars).toBe(4);
    expect(s.daily.date).toBe('2026-12-22');
  });

  it('formats local day keys and numbers days from 2026-01-01', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayNumber('2026-01-01')).toBe(0);
    expect(dayNumber('2027-01-01')).toBe(365);
  });
});

describe('stars and unlocks', () => {
  it('scores matches', () => {
    expect(matchStars({ mine: 30, theirs: 34, assisted: false })).toBe(0);
    expect(matchStars({ mine: 33, theirs: 31, assisted: false })).toBe(1);
    expect(matchStars({ mine: 40, theirs: 24, assisted: true })).toBe(2);
    expect(matchStars({ mine: 40, theirs: 24, assisted: false })).toBe(3);
  });

  it('keeps the best ladder result and unlocks rivals in order', () => {
    let s = recordLadder(defaultProgress(), OPPONENTS[0].id, 2);
    s = recordLadder(s, OPPONENTS[0].id, 1);
    expect(s.ladder[OPPONENTS[0].id]).toBe(2);
    expect(unlockedIndex(s)).toBe(1);
    expect(nextOpponentIndex(s)).toBe(1);
    s = recordLadder(s, OPPONENTS[1].id, 3);
    // Every unlocked rival beaten: replay the first one still short of three stars.
    expect(unlockedIndex(s)).toBe(2);
    expect(nextOpponentIndex(s)).toBe(2);
    expect(totalStars(s)).toBe(5);
  });

  it('caps unlock indexes at the last rival and puzzle', () => {
    const ladder = Object.fromEntries(OPPONENTS.map((o) => [o.id, 3]));
    const s = { ...defaultProgress(), ladder };
    expect(unlockedIndex(s)).toBe(OPPONENTS.length - 1);
    expect(nextOpponentIndex(s)).toBe(OPPONENTS.length - 1);
    expect(unlockedPuzzleIndex(recordPuzzle(defaultProgress(), 'p1'), 24)).toBe(1);
  });

  it('only equips unlocked skins', () => {
    const s = defaultProgress();
    expect(setSkin(s, SKINS[1].id)).toBe(s);
    expect(nextSkin(s).id).toBe(SKINS[1].id);
    const rich = { ...s, bonusStars: SKINS[1].need };
    expect(setSkin(rich, SKINS[1].id).skin).toBe(SKINS[1].id);
  });
});

describe('content and i18n', () => {
  it('has twelve rivals with unique ids and both languages', () => {
    expect(OPPONENTS).toHaveLength(12);
    expect(new Set(OPPONENTS.map((o) => o.id)).size).toBe(12);
    for (const o of OPPONENTS) {
      expect(o.name.en && o.name.zh && o.line.en && o.line.zh, o.id).toBeTruthy();
    }
  });

  it('every string has English and Chinese text and fills placeholders', () => {
    for (const [key, v] of Object.entries(STRINGS)) {
      expect(v.en, key).toBeTruthy();
      expect(v.zh, key).toBeTruthy();
    }
    setLang('en');
    expect(t('playNext', { name: 'Pip' })).toBe('Next: Pip');
    expect(pickText({ en: 'a', zh: 'b' })).toBe('a');
    setLang('zh');
    expect(pickText({ en: 'a', zh: 'b' })).toBe('b');
    setLang('en');
  });
});
