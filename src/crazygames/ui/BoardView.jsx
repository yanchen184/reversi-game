import { memo } from 'react';
import { BLACK, WHITE, ROCK } from '../../utils/gameUtils.js';
import { t } from '../i18n.js';

const key = (r, c) => `${r},${c}`;

/**
 * 8×8 board. Stones use CSS variables from the active skin.
 * @param {{ board: any[][], legal: Set<string>, hint: {row:number,col:number}|null,
 *   lastMove: {row:number,col:number}|null, flipped: string[], cursor: {r:number,c:number}|null,
 *   interactive: boolean, onCell: (r:number, c:number) => void }} props
 */
function BoardView({ board, legal, hint, lastMove, flipped, cursor, interactive, onCell }) {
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
        if (lastMove && lastMove.row === r && lastMove.col === c) classes.push('is-last');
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
              <span className={`cg-stone ${v === BLACK ? 'sun' : 'moon'}${flippedSet.has(k) ? ' flip' : ''}`} />
            )}
            {isLegal && <span className="cg-dot" />}
          </button>
        );
      }))}
    </div>
  );
}

export default memo(BoardView);
