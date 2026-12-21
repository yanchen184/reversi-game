/**
 * Match state machine shared by ladder matches and puzzles.
 * The player is always Sun (BLACK) and moves first; the rival is Moon (WHITE).
 */
import {
  BLACK, WHITE, EMPTY, getValidMoves, makeMove, countPieces,
  getAIMoveEasy, getAIMoveMedium, getAIMoveHard, getAIMoveHell,
} from '../../utils/gameUtils.js';
import { bestMove } from './solver.js';

export const PLAYER = BLACK;
export const RIVAL = WHITE;
const EXACT_ENDGAME_EMPTIES = 10;

const AI = { easy: getAIMoveEasy, medium: getAIMoveMedium, hard: getAIMoveHard, hell: getAIMoveHell };

export function emptiesOf(board) {
  return board.flat().filter((v) => v === EMPTY).length;
}

/** Decides who moves next after `mover` played, handling passes and the end of the game. */
function advance(board, mover) {
  const other = mover === BLACK ? WHITE : BLACK;
  if (getValidMoves(board, other).length) return { turn: other, passed: null, over: false };
  if (getValidMoves(board, mover).length) return { turn: mover, passed: other, over: false };
  return { turn: null, passed: null, over: true };
}

export function startMatch(board) {
  const firstHasMove = getValidMoves(board, PLAYER).length > 0;
  const state = { board, turn: PLAYER, history: [], ply: 0, lastMove: null, flipped: [], passed: null, over: false };
  if (firstHasMove) return state;
  return { ...state, ...advance(board, RIVAL) };
}

function flippedCells(before, after, row, col) {
  const out = [];
  before.forEach((line, r) => line.forEach((v, c) => {
    if (v !== EMPTY && v !== after[r][c] && !(r === row && c === col)) out.push(`${r},${c}`);
  }));
  return out;
}

/** Applies a move for whoever's turn it is. Illegal moves return the same state. ply counts every board change. */
export function playMove(state, row, col) {
  if (state.over || !state.turn) return state;
  const legal = getValidMoves(state.board, state.turn).some((m) => m.row === row && m.col === col);
  if (!legal) return state;
  const board = makeMove(state.board, row, col, state.turn);
  const history = state.turn === PLAYER ? [...state.history, state.board] : state.history;
  return {
    ...state,
    board,
    history,
    ply: state.ply + 1,
    lastMove: { row, col, by: state.turn },
    flipped: flippedCells(state.board, board, row, col),
    ...advance(board, state.turn),
  };
}

/** Rewinds to the position before the player's last move. */
export function undoMove(state) {
  if (!state.history.length || state.over) return state;
  const board = state.history[state.history.length - 1];
  return { ...state, board, history: state.history.slice(0, -1), ply: state.ply + 1, turn: PLAYER, lastMove: null, flipped: [], passed: null };
}

/** Chooses the rival move: puzzles and late hell games are solved exactly. */
export function rivalMove(board, level, rng = Math.random) {
  if (level === 'perfect' || (level === 'hell' && emptiesOf(board) <= EXACT_ENDGAME_EMPTIES)) {
    return bestMove(board, RIVAL);
  }
  return (AI[level] || getAIMoveMedium)(board, RIVAL, rng);
}

/** Strongest move for the player: exact near the end, otherwise the hell search. */
export function hintMove(board) {
  if (emptiesOf(board) <= EXACT_ENDGAME_EMPTIES + 2) return bestMove(board, PLAYER);
  return getAIMoveHell(board, PLAYER, () => 0.5);
}

export function scoreOf(board) {
  const { black, white } = countPieces(board);
  return { mine: black, theirs: white };
}

export function isCorner(row, col, size) {
  const n = size - 1;
  return (row === 0 || row === n) && (col === 0 || col === n);
}

export function cornersOwned(board, color = PLAYER) {
  const n = board.length - 1;
  return [[0, 0], [0, n], [n, 0], [n, n]].filter(([r, c]) => board[r][c] === color).length;
}
