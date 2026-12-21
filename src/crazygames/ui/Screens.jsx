import { OPPONENTS, RANKS } from '../content/opponents.js';
import { SKINS } from '../content/skins.js';
import { t, pickText } from '../i18n.js';
import Avatar from './Avatar.jsx';
import {
  totalStars, unlockedIndex, nextOpponentIndex, unlockedPuzzleIndex, nextSkin, skinUnlocked, DAILY_GOALS,
} from '../progress.js';

function Stars({ n }) {
  return (
    <span className="cg-stars" aria-label={t('stars', { n })}>
      {[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}
    </span>
  );
}

function SkinPreview({ skin }) {
  const style = {
    '--sun-a': skin.sun[0], '--sun-b': skin.sun[1], '--sun-c': skin.sun[2],
    '--moon-a': skin.moon[0], '--moon-b': skin.moon[1], '--moon-c': skin.moon[2],
  };
  return (
    <span className="cg-skin-preview" style={style}>
      <span className="cg-stone sun" /><span className="cg-stone moon" />
    </span>
  );
}

function Header({ title, onBack }) {
  return (
    <header className="cg-page-head">
      <button type="button" className="cg-btn ghost small" data-testid="btn-back" onClick={onBack}>← {t('back')}</button>
      <h2>{title}</h2>
    </header>
  );
}

const GOAL_TEXT = { win: 'goalWin', puzzle: 'goalPuzzle', corner: 'goalCorner' };

export function Hub({ progress, puzzleCount, onPlay, onDaily, onNavigate, onToggleSound }) {
  const stars = totalStars(progress);
  const next = OPPONENTS[nextOpponentIndex(progress)];
  const upcoming = nextSkin(progress);
  const prevNeed = [...SKINS].reverse().find((s) => s.need <= stars)?.need || 0;
  const pct = upcoming ? Math.round(((stars - prevNeed) / (upcoming.need - prevNeed)) * 100) : 100;
  const beaten = Object.keys(progress.ladder).length;
  const solved = Object.keys(progress.puzzles).length;
  return (
    <div className="cg-hub" data-testid="hub">
      <div className="cg-hero">
        <h1 className="cg-logo">{t('title')}</h1>
        <p className="cg-tagline">{t('tagline')}</p>
        <button type="button" className="cg-btn primary huge" data-testid="btn-play" onClick={onPlay}>
          ▶ {t('play')}
          <span className="cg-play-sub"><Avatar id={next.id} emoji={next.avatar} size="sm" /> {t('playNext', { name: pickText(next.name) })}</span>
        </button>
        <div className="cg-meta">
          <span data-testid="total-stars">★ {stars}</span>
          {progress.streak.count > 0 && <span>🔥 {t('streak', { n: progress.streak.count })}</span>}
          <button type="button" className="cg-btn ghost small" data-testid="btn-sound" onClick={onToggleSound}>
            {progress.soundOn ? '🔊' : '🔇'} {t('sound')}: {progress.soundOn ? t('on') : t('off')}
          </button>
        </div>
        <div className="cg-progress" aria-label={upcoming ? t('nextSkin', { n: upcoming.need }) : t('allSkins')}>
          <div className="cg-progress-bar"><span style={{ width: `${pct}%` }} /></div>
          <div className="cg-small">{upcoming ? t('nextSkin', { n: upcoming.need }) : t('allSkins')}</div>
        </div>
      </div>
      <div className="cg-cards">
        <section className="cg-card daily" data-testid="daily-card">
          <h3>📅 {t('dailyGoals')} <span className="cg-small">{t('goalReward')}</span></h3>
          <ul className="cg-goals">
            {DAILY_GOALS.map((g) => (
              <li key={g} className={progress.daily.goals[g] ? 'done' : ''}>{progress.daily.goals[g] ? '✔' : '○'} {t(GOAL_TEXT[g])}</li>
            ))}
          </ul>
          {progress.daily.puzzleSolved
            ? <div className="cg-small">✔ {t('dailyDone')}</div>
            : <button type="button" className="cg-btn" data-testid="btn-daily" onClick={onDaily}>🧩 {t('dailyPuzzle')} <span className="cg-small">+2 ★</span></button>}
        </section>
        <nav className="cg-card nav">
          <button type="button" className="cg-btn wide" data-testid="nav-ladder" onClick={() => onNavigate('ladder')}>
            🏆 {t('ladder')} <span className="cg-small">{t('ladderProgress', { a: beaten, b: OPPONENTS.length })}</span>
          </button>
          <button type="button" className="cg-btn wide" data-testid="nav-puzzles" onClick={() => onNavigate('puzzles')}>
            🧩 {t('puzzles')} <span className="cg-small">{t('puzzlesProgress', { a: solved, b: puzzleCount })}</span>
          </button>
          <button type="button" className="cg-btn wide" data-testid="nav-stones" onClick={() => onNavigate('stones')}>
            💎 {t('stones')} <span className="cg-small">{SKINS.filter((s) => skinUnlocked(progress, s)).length}/{SKINS.length}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export function LadderScreen({ progress, onPick, onBack }) {
  const top = unlockedIndex(progress);
  const champion = OPPONENTS.every((o) => progress.ladder[o.id]);
  return (
    <div className="cg-page" data-testid="ladder">
      <Header title={t('ladder')} onBack={onBack} />
      {champion && <p className="cg-small">{t('champion')}</p>}
      <div className="cg-small">{t('starRules')}</div>
      {RANKS.map((rank, ri) => (
        <section key={rank.id} className="cg-rank">
          <h3>{pickText(rank)}</h3>
          <div className="cg-rivals">
            {OPPONENTS.map((o, i) => ({ o, i })).filter(({ o }) => o.rank === ri).map(({ o, i }) => {
              const locked = i > top;
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`cg-rival-card${locked ? ' locked' : ''}`}
                  data-testid={`rival-${o.id}`}
                  disabled={locked}
                  title={locked ? t('beatToUnlock') : undefined}
                  onClick={() => onPick(i)}
                >
                  <Avatar id={o.id} emoji={o.avatar} locked={locked} />
                  <span className="cg-rival-card-name">{pickText(o.name)}</span>
                  {locked ? <span className="cg-small">{t('locked')}</span> : <Stars n={progress.ladder[o.id] || 0} />}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function PuzzleScreen({ progress, puzzles, onPick, onBack }) {
  const top = unlockedPuzzleIndex(progress, puzzles.length);
  return (
    <div className="cg-page" data-testid="puzzles">
      <Header title={t('puzzles')} onBack={onBack} />
      <p className="cg-small">{t('puzzleGoal')}</p>
      <div className="cg-puzzle-grid">
        {puzzles.map((p, i) => {
          const solved = !!progress.puzzles[p.id];
          const locked = i > top;
          return (
            <button
              key={p.id}
              type="button"
              className={`cg-puzzle-tile${solved ? ' solved' : ''}${locked ? ' locked' : ''}`}
              data-testid={`puzzle-${p.id}`}
              disabled={locked}
              aria-label={t('puzzleN', { n: i + 1 })}
              onClick={() => onPick(i)}
            >
              {locked ? '🔒' : i + 1}
              {solved && <span className="cg-tick">★</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StonesScreen({ progress, onEquip, onBack }) {
  const stars = totalStars(progress);
  return (
    <div className="cg-page" data-testid="stones">
      <Header title={t('stones')} onBack={onBack} />
      <p className="cg-small">★ {stars}</p>
      <div className="cg-skins">
        {SKINS.map((s) => {
          const open = skinUnlocked(progress, s);
          const active = progress.skin === s.id;
          return (
            <div key={s.id} className={`cg-skin${open ? '' : ' locked'}${active ? ' active' : ''}`} data-testid={`skin-${s.id}`}>
              <SkinPreview skin={s} />
              <div className="cg-skin-name">{pickText(s.name)}</div>
              {open ? (
                <button type="button" className="cg-btn small" disabled={active} onClick={() => onEquip(s.id)}>
                  {active ? t('equipped') : t('equip')}
                </button>
              ) : <span className="cg-small">🔒 {t('needStars', { n: s.need })}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
