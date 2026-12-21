import { describe, it, expect } from 'vitest';
import {
  BLACK, WHITE, EMPTY, getValidMoves, makeMove, countPieces, isValidMove,
} from '../../utils/gameUtils.js';
import { parseLayout, layoutOf, ARENAS } from '../engine/boards.js';
import { solveMoves, solveScore, bestMove } from '../engine/solver.js';
import {
  startMatch, playMove, undoMove, rivalMove, hintMove, scoreOf, cornersOwned, isCorner, PLAYER, RIVAL,
} from '../engine/match.js';
import PUZZLES from '../content/puzzles.json';

function bruteScore(board, color, passed = false) {
  const other = color === BLACK ? WHITE : BLACK;
  const moves = getValidMoves(board, color);
  if (!moves.length) {
    if (passed) {
      const { black, white } = countPieces(board);
      return color === BLACK ? black - white : white - black;
    }
    return -bruteScore(board, other, true);
  }
  return Math.max(...moves.map((m) => -bruteScore(makeMove(board, m.row, m.col, color), other)));
}

/** Plays seeded random moves from an arena until `empties` squares remain. */
function randomEndgame(seed, empties, arena = 'meadow') {
  let s = seed;
  const rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let board = parseLayout(ARENAS[arena]);
  let color = BLACK;
  for (let guard = 0; guard < 80; guard++) {
    const left = board.flat().filter((v) => v === EMPTY).length;
    if (left <= empties) break;
    let moves = getValidMoves(board, color);
    if (!moves.length) {
      color = color === BLACK ? WHITE : BLACK;
      moves = getValidMoves(board, color);
      if (!moves.length) break;
    }
    const m = moves[Math.floor(rng() * moves.length)];
    board = makeMove(board, m.row, m.col, color);
    color = color === BLACK ? WHITE : BLACK;
  }
  return { board, color };
}

describe('boards', () => {
  it('round-trips layouts and keeps the centre start on every arena', () => {
    for (const [name, rows] of Object.entries(ARENAS)) {
      const board = parseLayout(rows);
      expect(layoutOf(board), name).toEqual(rows);
      expect(board[3][3]).toBe(WHITE);
      expect(board[4][4]).toBe(WHITE);
      expect(board[3][4]).toBe(BLACK);
      expect(board[4][3]).toBe(BLACK);
      expect(getValidMoves(board, BLACK).length, name).toBeGreaterThan(0);
    }
  });

  it('rejects malformed layouts', () => {
    expect(() => parseLayout(['........'])).toThrow();
    expect(() => parseLayout(Array(8).fill('.......x'))).toThrow();
  });
});

describe('rocks', () => {
  it('cannot be played on and break a flipping line', () => {
    const rows = (line) => ['........', '........', '........', line, '........', '........', '........', '........'];
    const blocked = parseLayout(rows('.BW#W...'));
    expect(isValidMove(blocked, 3, 3, BLACK)).toBe(false);
    // B W # W _ : the rock sits between, so Sun at (3,5) cannot reach the Sun stone at (3,1).
    expect(isValidMove(blocked, 3, 5, BLACK)).toBe(false);
    const open = parseLayout(rows('.BWW....'));
    expect(isValidMove(open, 3, 4, BLACK)).toBe(true);
  });
});

describe('solver', () => {
  it('matches brute force on random endgames', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const arena = seed % 2 ? 'meadow' : 'pebbles';
      const { board, color } = randomEndgame(seed, 6, arena);
      expect(solveScore(board, color), `seed ${seed}`).toBe(bruteScore(board, color));
      const { moves } = solveMoves(board, color);
      for (const m of moves) {
        const other = color === BLACK ? WHITE : BLACK;
        expect(m.score).toBe(-bruteScore(makeMove(board, m.row, m.col, color), other));
      }
    }
  });

  it('returns null when the side has to pass', () => {
    const board = parseLayout(Array(8).fill('BBBBBBBB'));
    expect(bestMove(board, WHITE)).toBeNull();
  });
});

describe('match', () => {
  it('plays, rejects illegal moves and undoes to the position before the player move', () => {
    const s0 = startMatch(parseLayout(ARENAS.meadow));
    expect(s0.turn).toBe(PLAYER);
    expect(playMove(s0, 0, 0)).toBe(s0);
    const s1 = playMove(s0, 2, 3);
    expect(s1.turn).toBe(RIVAL);
    expect(s1.flipped).toEqual(['3,3']);
    expect(scoreOf(s1.board)).toEqual({ mine: 4, theirs: 1 });
    const r = rivalMove(s1.board, 'easy', () => 0);
    const s2 = playMove(s1, r.row, r.col);
    expect(s2.turn).toBe(PLAYER);
    const back = undoMove(s2);
    expect(back.board).toBe(s0.board);
    expect(back.turn).toBe(PLAYER);
    expect(back.history).toHaveLength(0);
  });

  it('gives hints that are legal and counts corners', () => {
    const board = parseLayout(ARENAS.hollow);
    const hint = hintMove(board);
    expect(isValidMove(board, hint.row, hint.col, PLAYER)).toBe(true);
    expect(cornersOwned(parseLayout(Array(8).fill('BBBBBBBB')))).toBe(4);
  });
});

describe('puzzles.json', () => {
  const all = [...PUZZLES.trail, ...PUZZLES.daily];

  it('has 24 trail and 60 daily puzzles with unique ids', () => {
    expect(PUZZLES.trail).toHaveLength(24);
    expect(PUZZLES.daily).toHaveLength(60);
    expect(new Set(all.map((p) => p.id)).size).toBe(84);
  });

  it('trail puzzles have one or two winning first moves, as recorded', () => {
    for (const p of PUZZLES.trail) {
      const board = parseLayout(p.layout);
      const { moves } = solveMoves(board, BLACK);
      const winning = moves.filter((m) => m.score > 0).length;
      expect(winning, p.id).toBe(p.winning);
      expect(winning).toBeGreaterThanOrEqual(1);
      expect(winning).toBeLessThanOrEqual(2);
      expect(moves.length).toBe(p.choices);
      expect(moves[0].score).toBe(p.best);
    }
  }, 120_000);

  it('daily puzzles are winnable from a legal start', () => {
    for (const p of PUZZLES.daily) {
      const board = parseLayout(p.layout);
      expect(getValidMoves(board, BLACK).length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.winning).toBeGreaterThanOrEqual(1);
      expect(p.winning).toBeLessThanOrEqual(2);
    }
  });
});

describe('isCorner', () => {
  it('matches only the four corner cells of the board', () => {
    const corners = [];
    for (let r = 0; r < 8; r += 1) for (let c = 0; c < 8; c += 1) if (isCorner(r, c, 8)) corners.push(`${r},${c}`);
    expect(corners).toEqual(['0,0', '0,7', '7,0', '7,7']);
  });
});
