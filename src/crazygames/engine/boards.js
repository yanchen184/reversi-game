import { BLACK, WHITE, ROCK, EMPTY } from '../../utils/gameUtils.js';

const CHAR = { '.': EMPTY, B: BLACK, W: WHITE, '#': ROCK };
const BACK = { [BLACK]: 'B', [WHITE]: 'W', [ROCK]: '#' };

/** Builds a board from 8 strings ('.' empty, 'B' sun/black, 'W' moon/white, '#' rock). */
export function parseLayout(rows) {
  if (rows.length !== 8 || rows.some((r) => r.length !== 8)) {
    throw new Error('layout must be 8 rows of 8 characters');
  }
  return rows.map((r) => [...r].map((ch) => {
    if (!(ch in CHAR)) throw new Error(`unknown layout cell "${ch}"`);
    return CHAR[ch];
  }));
}

export function layoutOf(board) {
  return board.map((r) => r.map((v) => BACK[v] || '.').join(''));
}

const START = ['...WB...', '...BW...'];
const withStart = (top, bottom) => [...top, ...START, ...bottom];

/** Named arenas. All keep the standard four stones in the centre. */
export const ARENAS = {
  meadow: withStart(['........', '........', '........'], ['........', '........', '........']),
  pebbles: withStart(['........', '.#....#.', '........'], ['........', '.#....#.', '........']),
  hollow: withStart(['#......#', '........', '........'], ['........', '........', '#......#']),
  ford: withStart(['........', '........', '..#..#..'], ['..#..#..', '........', '........']),
  diamond: withStart(['###..###', '##....##', '#......#'], ['#......#', '##....##', '###..###']),
  thicket: withStart(['.#....#.', '#......#', '........'], ['........', '#......#', '.#....#.']),
  crossroads: withStart(['##....##', '#......#', '........'], ['........', '#......#', '##....##']),
  moonwell: withStart(['...##...', '........', '#......#'], ['#......#', '........', '...##...']),
};
