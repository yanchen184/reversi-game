import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getValidMoves } from '../../utils/gameUtils.js';
import {
  PLAYER, RIVAL, startMatch, playMove, undoMove, rivalMove, hintMove, scoreOf, cornersOwned, isCorner,
} from '../engine/match.js';
import { t, pickText } from '../i18n.js';
import { bridge, showRewarded, rewardedCooldownLeft, isMobileDevice } from '../platform.js';
import { sfx } from '../sound.js';
import Avatar from './Avatar.jsx';
import BoardView from './BoardView.jsx';
import ResultPanel from './ResultPanel.jsx';
import Tutorial from './Tutorial.jsx';

const RIVAL_DELAY_MS = 520;
const CORNER_FX_MS = 1100;
const DIRS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

/**
 * One match against a rival (ladder) or the perfect Moon (puzzle / daily).
 * setup = { kind, board, level, title, avatar, line }
 */
export default function MatchScreen({ setup, tutorial, onTutorialDone, onResult, onContinue, onRetry, onExit }) {
  const [state, setState] = useState(() => startMatch(setup.board));
  const [hint, setHint] = useState(null);
  const [used, setUsed] = useState({ hint: false, undo: false });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [cursor, setCursor] = useState(null);
  const [result, setResult] = useState(null);
  const [cornerFx, setCornerFx] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const reported = useRef(false);

  const playerTurn = state.turn === PLAYER && !state.over;
  const legal = useMemo(
    () => new Set(playerTurn ? getValidMoves(state.board, PLAYER).map((m) => `${m.row},${m.col}`) : []),
    [state.board, playerTurn],
  );
  const score = scoreOf(state.board);
  const cooldown = Math.ceil(rewardedCooldownLeft(now) / 1000);
  const sdkAds = bridge().available;

  useEffect(() => {
    if (state.over) return undefined;
    bridge().gameplayStart();
    return undefined;
  }, [state.over]);
  useEffect(() => () => bridge().gameplayStop(), []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    if (state.turn !== RIVAL || state.over) return undefined;
    const id = setTimeout(() => {
      const mv = rivalMove(state.board, setup.level);
      if (!mv) return;
      setState((s) => playMove(s, mv.row, mv.col));
    }, RIVAL_DELAY_MS);
    return () => clearTimeout(id);
  }, [state.turn, state.board, state.over, setup.level]);

  useEffect(() => {
    const mv = state.lastMove;
    if (!mv) return undefined;
    const mine = mv.by === PLAYER;
    if (mine) sfx.place(); else sfx.moon();
    sfx.flip(state.flipped.length, mine);
    if (!isCorner(mv.row, mv.col, state.board.length)) return undefined;
    sfx.corner(mine);
    setCornerFx({ row: mv.row, col: mv.col, mine, id: state.ply });
    const id = setTimeout(() => setCornerFx(null), CORNER_FX_MS);
    return () => clearTimeout(id);
  }, [state.lastMove, state.flipped, state.board.length, state.ply]);

  useEffect(() => {
    if (!state.over || reported.current) return;
    reported.current = true;
    bridge().gameplayStop();
    const final = scoreOf(state.board);
    const outcome = {
      kind: setup.kind,
      win: final.mine > final.theirs,
      draw: final.mine === final.theirs,
      mine: final.mine,
      theirs: final.theirs,
      assisted: used.hint || used.undo,
      corners: cornersOwned(state.board),
    };
    if (outcome.win) { sfx.win(); bridge().happytime(); } else sfx.lose();
    setResult({ ...outcome, ...(onResult(outcome) || {}) });
  }, [state.over, state.board, setup.kind, used, onResult]);

  const place = useCallback((r, c) => {
    if (!playerTurn || busy) return;
    setHint(null);
    setNotice('');
    setState((s) => {
      return playMove(s, r, c);
    });
  }, [playerTurn, busy]);

  const assist = useCallback(async (which) => {
    if (!playerTurn || busy || used[which]) return;
    if (which === 'undo' && !state.history.length) return;
    setBusy(true);
    const ok = await showRewarded();
    setBusy(false);
    setNow(Date.now());
    if (!ok) { setNotice(t('adFailed')); return; }
    setUsed((u) => ({ ...u, [which]: true }));
    if (which === 'hint') {
      setHint(hintMove(state.board));
      setNotice(t('hintShown'));
      sfx.hint();
    } else {
      setState((s) => undoMove(s));
      setHint(null);
      setNotice('');
    }
  }, [playerTurn, busy, used, state.board, state.history.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (result) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (result.win ? onContinue : onRetry)(); }
        if (e.key === 'Escape') onExit();
        return;
      }
      if (e.key === 'Escape') { onExit(); return; }
      if (e.key === 'h' || e.key === 'H') { assist('hint'); return; }
      if (e.key === 'u' || e.key === 'U') { assist('undo'); return; }
      if (DIRS[e.key]) {
        e.preventDefault();
        const [dr, dc] = DIRS[e.key];
        setCursor((cur) => {
          if (!cur) {
            const first = [...legal][0];
            const [r, c] = first ? first.split(',').map(Number) : [3, 3];
            return { r, c };
          }
          return { r: (cur.r + dr + 8) % 8, c: (cur.c + dc + 8) % 8 };
        });
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && cursor) {
        e.preventDefault();
        if (legal.has(`${cursor.r},${cursor.c}`)) place(cursor.r, cursor.c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, cursor, legal, place, assist, onContinue, onRetry, onExit]);

  let status;
  if (state.over) status = '';
  else if (state.passed === PLAYER) status = t('youPass');
  else if (state.passed === RIVAL) status = t('theyPass', { name: setup.title });
  else status = playerTurn ? t('yourTurn') : t('theirTurn', { name: setup.title });

  const assistLabel = (which) => {
    if (used[which]) return t('usedUp');
    if (sdkAds && cooldown > 0) return t('cooldown', { s: cooldown });
    return t(which);
  };
  const assistDisabled = (which) => !playerTurn || busy || used[which] || (sdkAds && cooldown > 0)
    || (which === 'undo' && !state.history.length);

  return (
    <div className="cg-match" data-testid="match" data-turn={state.over ? 'over' : state.turn}>
      <div className="cg-board-wrap">
        <BoardView
          board={state.board}
          legal={legal}
          hint={hint}
          lastMove={state.lastMove}
          flipped={state.flipped}
          moveId={state.ply}
          cornerFx={cornerFx}
          cursor={cursor}
          interactive={playerTurn && !busy}
          onCell={place}
        />
      </div>
      <aside className="cg-side">
        <div className="cg-side-top">
          <button type="button" className="cg-btn ghost small" onClick={onExit} data-testid="btn-menu">← {t('menu')}</button>
          <div className="cg-rival">
            <Avatar id={setup.portrait} emoji={setup.avatar} />
            <div>
              <div className="cg-rival-name">{setup.title}</div>
              {setup.line && <div className="cg-rival-line">“{pickText(setup.line)}”</div>}
            </div>
          </div>
        </div>
        <div className="cg-scores" data-testid="score">
          <div className="cg-score sun"><span className="cg-chip sun" />{t('you')} <b>{score.mine}</b></div>
          <div className="cg-score moon"><span className="cg-chip moon" />{setup.short} <b>{score.theirs}</b></div>
        </div>
        <div className="cg-status" data-testid="status" aria-live="polite">{notice || status}</div>
        {setup.goal && <div className="cg-goal">{setup.goal}</div>}
        {tutorial && !result && <Tutorial onDone={onTutorialDone} />}
        <div className="cg-assists">
          <button type="button" className="cg-btn" data-testid="btn-hint" disabled={assistDisabled('hint')} onClick={() => assist('hint')}>
            💡 {assistLabel('hint')}{sdkAds && !used.hint && cooldown <= 0 && <span className="cg-ad-tag">{t('adTag')}</span>}
          </button>
          <button type="button" className="cg-btn" data-testid="btn-undo" disabled={assistDisabled('undo')} onClick={() => assist('undo')}>
            ↶ {assistLabel('undo')}{sdkAds && !used.undo && cooldown <= 0 && <span className="cg-ad-tag">{t('adTag')}</span>}
          </button>
        </div>
        <div className="cg-keys">{isMobileDevice() ? t('keysTouch') : t('keysDesktop')}</div>
      </aside>
      {result && <ResultPanel result={result} rival={setup} onContinue={onContinue} onRetry={onRetry} onExit={onExit} />}
    </div>
  );
}
