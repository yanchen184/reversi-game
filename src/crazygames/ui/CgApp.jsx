import { useCallback, useEffect, useRef, useState } from 'react';
import { OPPONENTS } from '../content/opponents.js';
import PUZZLES from '../content/puzzles.json';
import { skinById } from '../content/skins.js';
import { ARENAS, parseLayout } from '../engine/boards.js';
import { t, pickText } from '../i18n.js';
import { bridge, maybeMidgame } from '../platform.js';
import {
  loadProgress, saveProgress, dayKey, dayNumber, ensureDaily, markPlayed, completeGoal, solveDailyPuzzle,
  matchStars, recordLadder, recordPuzzle, unlockedIndex, nextOpponentIndex, setSkin,
} from '../progress.js';
import { setPlayerMuted, setPlatformMuted, unlockAudio, sfx } from '../sound.js';
import MatchScreen from './MatchScreen.jsx';
import { Hub, LadderScreen, PuzzleScreen, StonesScreen } from './Screens.jsx';

const MOON = { avatar: '🌙', portrait: 'warden', line: null };

function ladderSetup(index) {
  const o = OPPONENTS[index];
  return {
    kind: 'ladder', index, board: parseLayout(ARENAS[o.arena]), level: o.ai,
    title: pickText(o.name), short: pickText(o.name).split(' ')[0], avatar: o.avatar, portrait: o.id, line: o.line,
  };
}

function puzzleSetup(index) {
  const p = PUZZLES.trail[index];
  return {
    kind: 'puzzle', index, id: p.id, board: parseLayout(p.layout), level: 'perfect',
    title: t('puzzleN', { n: index + 1 }), short: '🌙', goal: t('puzzleGoal'), ...MOON,
  };
}

function dailySetup(today) {
  const p = PUZZLES.daily[((dayNumber(today) % PUZZLES.daily.length) + PUZZLES.daily.length) % PUZZLES.daily.length];
  return {
    kind: 'daily', index: 0, id: p.id, board: parseLayout(p.layout), level: 'perfect',
    title: t('dailyPuzzle'), short: '🌙', goal: t('puzzleGoal'), ...MOON,
  };
}

function skinStyle(id) {
  const s = skinById(id);
  return {
    '--sun-a': s.sun[0], '--sun-b': s.sun[1], '--sun-c': s.sun[2],
    '--moon-a': s.moon[0], '--moon-b': s.moon[1], '--moon-c': s.moon[2],
  };
}

export default function CgApp() {
  const [progress, setProgress] = useState(() => ensureDaily(loadProgress(bridge().storage), dayKey()));
  const [screen, setScreen] = useState({ name: 'hub' });
  const [matchKey, setMatchKey] = useState(0);
  const progressRef = useRef(progress);
  const screenRef = useRef(screen);
  useEffect(() => { screenRef.current = screen; }, [screen]);

  const commit = useCallback((next) => {
    progressRef.current = next;
    setProgress(next);
    saveProgress(bridge().storage, next);
  }, []);

  useEffect(() => bridge().onMuteChange(setPlatformMuted), []);
  useEffect(() => { setPlayerMuted(!progress.soundOn); }, [progress.soundOn]);
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  }, []);

  const startMatch = useCallback((setup) => {
    setMatchKey((k) => k + 1);
    setScreen({ name: 'match', setup });
  }, []);

  const onResult = useCallback((outcome) => {
    const today = dayKey();
    const before = progressRef.current;
    let s = markPlayed(ensureDaily(before, today), today);
    const info = {};
    if (outcome.kind === 'ladder') {
      const index = screenRef.current.setup.index;
      const stars = matchStars(outcome);
      info.stars = stars;
      if (outcome.win) {
        s = recordLadder(s, OPPONENTS[index].id, stars);
        s = completeGoal(s, 'win', today);
      }
      if (outcome.corners >= 2) s = completeGoal(s, 'corner', today);
      const was = unlockedIndex(before);
      const now = unlockedIndex(s);
      if (now > was) info.unlocked = pickText(OPPONENTS[now].name);
    } else if (outcome.win) {
      s = outcome.kind === 'puzzle' ? recordPuzzle(s, screenRef.current.setup.id) : solveDailyPuzzle(s, today);
      s = completeGoal(s, 'puzzle', today);
    }
    const gained = s.bonusStars - before.bonusStars;
    if (gained > 0) info.bonus = `${t('dailyGoals')} +${gained} ★`;
    commit(s);
    return info;
  }, [commit]);

  const goHub = useCallback(() => setScreen({ name: 'hub' }), []);

  const afterBreak = useCallback(async (go) => {
    await maybeMidgame();
    go();
  }, []);

  const onContinue = useCallback(() => {
    const { setup } = screenRef.current;
    afterBreak(() => {
      if (setup.kind === 'ladder') startMatch(ladderSetup(nextOpponentIndex(progressRef.current)));
      else if (setup.kind === 'puzzle' && setup.index + 1 < PUZZLES.trail.length) startMatch(puzzleSetup(setup.index + 1));
      else goHub();
    });
  }, [afterBreak, startMatch, goHub]);

  const onRetry = useCallback(() => {
    const { setup } = screenRef.current;
    startMatch({ ...setup });
  }, [startMatch]);

  const onExit = useCallback(() => {
    const { setup } = screenRef.current;
    const back = setup.kind === 'ladder' ? 'hub' : setup.kind === 'puzzle' ? 'puzzles' : 'hub';
    setScreen({ name: back });
  }, []);

  const navigate = (name) => { sfx.click(); setScreen({ name }); };

  let body;
  if (screen.name === 'match') {
    const { setup } = screen;
    body = (
      <MatchScreen
        key={matchKey}
        setup={setup}
        tutorial={!progress.tutorialDone && setup.kind === 'ladder' && setup.index === 0}
        onTutorialDone={() => commit({ ...progressRef.current, tutorialDone: true })}
        onResult={onResult}
        onContinue={onContinue}
        onRetry={onRetry}
        onExit={onExit}
      />
    );
  } else if (screen.name === 'ladder') {
    body = <LadderScreen progress={progress} onPick={(i) => startMatch(ladderSetup(i))} onBack={goHub} />;
  } else if (screen.name === 'puzzles') {
    body = <PuzzleScreen progress={progress} puzzles={PUZZLES.trail} onPick={(i) => startMatch(puzzleSetup(i))} onBack={goHub} />;
  } else if (screen.name === 'stones') {
    body = <StonesScreen progress={progress} onEquip={(id) => commit(setSkin(progressRef.current, id))} onBack={goHub} />;
  } else {
    body = (
      <Hub
        progress={progress}
        puzzleCount={PUZZLES.trail.length}
        onPlay={() => startMatch(ladderSetup(nextOpponentIndex(progress)))}
        onDaily={() => startMatch(dailySetup(dayKey()))}
        onNavigate={navigate}
        onToggleSound={() => commit({ ...progressRef.current, soundOn: !progressRef.current.soundOn })}
      />
    );
  }

  return <div className="cg-root" style={skinStyle(progress.skin)} data-screen={screen.name}>{body}</div>;
}
