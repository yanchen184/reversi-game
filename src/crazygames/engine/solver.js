/**
 * Exact endgame solver for Glimmer Flip puzzles. Works on a flat 64-cell copy
 * of the board (0 empty, 1 black, 2 white, 3 rock) and returns final disc
 * differences from the point of view of the side to move.
 */
import { BLACK, WHITE, ROCK, BOARD_SIZE } from '../../utils/gameUtils.js';

const N = BOARD_SIZE;
const DIRS = [-9, -8, -7, -1, 1, 7, 8, 9];
const CODE = { [BLACK]: 1, [WHITE]: 2, [ROCK]: 3 };

function step(i, d) {
  const r = Math.floor(i / N) + (d >= 7 ? 1 : d <= -7 ? -1 : 0);
  const c = (i % N) + (d - (d >= 7 ? 8 : d <= -7 ? -8 : 0));
  if (r < 0 || r >= N || c < 0 || c >= N) return -1;
  return r * N + c;
}

/** Directions that stay on the board from each square. */
const STEPS = Array.from({ length: N * N }, (_, i) => DIRS.filter((d) => step(i, d) >= 0));

function flipsFor(cells, i, me) {
  if (cells[i] !== 0) return null;
  const opp = 3 - me;
  let all = null;
  for (const d of STEPS[i]) {
    let j = step(i, d);
    const line = [];
    while (j >= 0 && cells[j] === opp) {
      line.push(j);
      j = step(j, d);
    }
    if (line.length && j >= 0 && cells[j] === me) {
      all = all ? all.concat(line) : line;
    }
  }
  return all;
}

function movesOf(cells, me) {
  const out = [];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== 0) continue;
    const f = flipsFor(cells, i, me);
    if (f) out.push({ i, f });
  }
  return out;
}

function diff(cells, me) {
  let d = 0;
  for (const v of cells) {
    if (v === me) d++;
    else if (v === 3 - me) d--;
  }
  return d;
}

function negamax(cells, me, alpha, beta, passed, budget) {
  budget.nodes++;
  const moves = movesOf(cells, me);
  if (moves.length === 0) {
    if (passed) return diff(cells, me);
    return -negamax(cells, 3 - me, -beta, -alpha, true, budget);
  }
  moves.sort((a, b) => b.f.length - a.f.length);
  let best = -Infinity;
  for (const { i, f } of moves) {
    cells[i] = me;
    for (const j of f) cells[j] = me;
    const v = -negamax(cells, 3 - me, -beta, -alpha, false, budget);
    cells[i] = 0;
    for (const j of f) cells[j] = 3 - me;
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** @param {Array<Array<string|null>>} board */
export function toCells(board) {
  return board.flat().map((v) => CODE[v] || 0);
}

/**
 * Scores every legal move exactly.
 * @returns {{ moves: {row:number,col:number,score:number}[], nodes: number }}
 */
export function solveMoves(board, color) {
  const cells = toCells(board);
  const me = CODE[color];
  const budget = { nodes: 0 };
  const moves = movesOf(cells, me).map(({ i, f }) => {
    cells[i] = me;
    for (const j of f) cells[j] = me;
    const score = -negamax(cells, 3 - me, -Infinity, Infinity, false, budget);
    cells[i] = 0;
    for (const j of f) cells[j] = 3 - me;
    return { row: Math.floor(i / N), col: i % N, score };
  });
  moves.sort((a, b) => b.score - a.score);
  return { moves, nodes: budget.nodes };
}

/** Best exact move, or null when the side has to pass. */
export function bestMove(board, color) {
  const { moves } = solveMoves(board, color);
  return moves.length ? { row: moves[0].row, col: moves[0].col } : null;
}

/** Final disc difference with perfect play from both sides (side to move's view). */
export function solveScore(board, color) {
  const cells = toCells(board);
  return negamax(cells, CODE[color], -Infinity, Infinity, false, { nodes: 0 });
}
