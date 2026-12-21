// Generates the Glimmer Flip endgame puzzles (src/crazygames/content/puzzles.json).
// A puzzle is a real self-play position where Sun (black) is to move, Sun can still
// win against perfect play, and only one or two of at least three legal moves keep the win.
// Usage: node scripts/make-puzzles.mjs
import { writeFileSync } from 'node:fs';
import * as G from '../src/utils/gameUtils.js';
import { createRng } from '../src/utils/rng.js';
import { solveMoves } from '../src/crazygames/engine/solver.js';
import { parseLayout, layoutOf, ARENAS } from '../src/crazygames/engine/boards.js';

const TRAIL = 24;
const DAILY = 60;
const ARENA_CYCLE = ['meadow', 'meadow', 'pebbles', 'ford', 'thicket', 'meadow', 'hollow', 'crossroads'];
const BOTS = [G.getAIMoveMedium, G.getAIMoveHard];

function emptyCount(board) {
  return board.flat().filter((v) => v === G.EMPTY).length;
}

function candidates(seed, targetEmpties) {
  const rng = createRng(seed);
  let board = parseLayout(ARENAS[ARENA_CYCLE[seed % ARENA_CYCLE.length]]);
  let turn = G.BLACK;
  const black = BOTS[seed % 2];
  const white = BOTS[(seed >> 1) % 2];
  while (!G.isGameOver(board)) {
    const legal = G.getValidMoves(board, turn);
    if (turn === G.BLACK && legal.length >= 3 && emptyCount(board) === targetEmpties) return board;
    if (legal.length) {
      const m = (turn === G.BLACK ? black : white)(board, turn, rng);
      board = G.makeMove(board, m.row, m.col, turn);
    }
    turn = G.getOpponentColor(turn);
  }
  return null;
}

const found = [];
const seen = new Set();
for (let seed = 1; found.length < TRAIL + DAILY && seed < 5000; seed++) {
  const empties = 7 + (seed % 4); // 7..10 empty squares
  const board = candidates(seed, empties);
  if (!board) continue;
  const key = layoutOf(board).join('');
  if (seen.has(key)) continue;
  seen.add(key);
  const { moves } = solveMoves(board, G.BLACK);
  const winning = moves.filter((m) => m.score > 0);
  if (winning.length < 1 || winning.length > 2) continue;
  found.push({ layout: layoutOf(board), empties, best: winning[0].score, choices: moves.length, winning: winning.length });
}

if (found.length < TRAIL + DAILY) throw new Error(`only ${found.length} puzzles found`);
const trail = found.slice(0, TRAIL)
  .sort((a, b) => a.empties - b.empties || b.winning - a.winning || a.choices - b.choices)
  .map((p, i) => ({ id: `p${i + 1}`, ...p }));
const daily = found.slice(TRAIL, TRAIL + DAILY).map((p, i) => ({ id: `d${i + 1}`, ...p }));
writeFileSync(new URL('../src/crazygames/content/puzzles.json', import.meta.url), `${JSON.stringify({ trail, daily }, null, 1)}\n`);
console.log(`trail ${trail.length}, daily ${daily.length}`);
