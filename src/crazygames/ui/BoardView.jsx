import { memo } from 'react';
import { BLACK, WHITE, ROCK } from '../../utils/gameUtils.js';
import { t } from '../i18n.js';

const key = (r, c) => `${r},${c}`;
const FLIP_STAGGER_MS = 55;
const SPARKS = 12;

/** Flip delay grows with distance from the placed stone so a capture ripples outward. */
function flipDelay(lastMove, r, c) {
  if (!lastMove) return 0;
  return (Math.max(Math.abs(r - lastMove.row), Math.abs(c - lastMove.col)) - 1) * FLIP_STAGGER_MS;
}

/** Keeps the label inside the board: it opens toward the centre from the captured corner. */
function labelOffset(fx) {
  const gap = 'calc(var(--cell) * 0.55)';
  return { [fx.col === 0 ? 'left' : 'right']: gap, [fx.row === 0 ? 'top' : 'bottom']: gap };
}

function CornerBurst({ fx }) {
  const style = { left: `${((fx.col + 0.5) / 8) * 100}%`, top: `${((fx.row + 0.5) / 8) * 100}%` };
  return (
    <div className={`cg-burst ${fx.mine ? 'mine' : 'theirs'}`} style={style} data-testid="corner-fx" aria-hidden="true">
      <span className="cg-burst-ring" />
      {Array.from({ length: SPARKS }, (_, i) => (
        <span key={i} className="cg-burst-spark" style={{ '--a': `${(360 / SPARKS) * i}deg` }} />
      ))}
      {fx.mine && <span className="cg-burst-text" style={labelOffset(fx)}>{t('cornerTaken')}</span>}
    </div>
  );
}

/**
 * 8×8 board. Stones use CSS variables from the active skin.
 * @param {{ board: any[][], legal: Set<string>, hint: {row:number,col:number}|null,
 *   lastMove: {row:number,col:number}|null, flipped: string[], cursor: {r:number,c:number}|null,
 *   moveId: number, cornerFx: {row:number,col:number,mine:boolean,id:number}|null,
 *   interactive: boolean, onCell: (r:number, c:number) => void }} props
 */
function BoardView({ board, legal, hint, lastMove, flipped, moveId, cornerFx, cursor, interactive, onCell }) {
  const flippedSet = new Set(flipped);
  return (
    <div className="cg-board" role="grid" aria-label={t('boardLabel')} data-testid="board">
      {board.map((line, r) => line.map((v, c) => {
        const k = key(r, c);
        const isLegal = interactive && legal.has(k);
        const classes = ['cg-cell'];
        if (v === ROCK) classes.push('is-rock');
        if (isLegal) classes.push('is-legal');
        if (hint && hint.row === r && hint.col === c) classes.push('is-hint');
        const isLast = lastMove && lastMove.row === r && lastMove.col === c;
        const isFlip = flippedSet.has(k);
        if (isLast) classes.push('is-last');
        if (cursor && cursor.r === r && cursor.c === c) classes.push('is-cursor');
        return (
          <button
            key={k}
            type="button"
            className={classes.join(' ')}
            data-testid={`cell-${r}-${c}`}
            data-state={v || 'empty'}
            data-legal={isLegal ? 'true' : undefined}
            aria-label={t('cellLabel', { r: r + 1, c: c + 1 })}
            tabIndex={-1}
            onClick={() => isLegal && onCell(r, c)}
          >
            {v === ROCK && <span className="cg-rock" />}
            {(v === BLACK || v === WHITE) && (
              <span
                key={isFlip || isLast ? `${k}-${moveId}` : k}
                className={`cg-stone ${v === BLACK ? 'sun' : 'moon'}${isFlip ? ' flip' : ''}${isLast ? ' placed' : ''}`}
                style={isFlip ? { '--d': `${flipDelay(lastMove, r, c)}ms` } : undefined}
              />
            )}
            {isLast && <span key={`ripple-${moveId}`} className="cg-ripple" />}
            {isLegal && <span className="cg-dot" />}
          </button>
        );
      }))}
      {cornerFx && <CornerBurst key={cornerFx.id} fx={cornerFx} />}
    </div>
  );
}

export default memo(BoardView);
