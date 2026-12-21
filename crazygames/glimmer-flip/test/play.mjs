// Shared helpers: read the board from the DOM and play the player's moves with the hard AI.
import { BLACK, getAIMoveHard } from '../../../src/utils/gameUtils.js';

const VALUE = { empty: null, black: 'black', white: 'white', rock: 'rock' };

export async function readBoard(page) {
  const states = await page.$$eval('[data-testid^="cell-"]', (cells) => cells.map((c) => c.dataset.state));
  return Array.from({ length: 8 }, (_, r) => states.slice(r * 8, r * 8 + 8).map((s) => VALUE[s]));
}

const turnOf = (page) => page.getByTestId('match').getAttribute('data-turn');

/** Waits until it is the player's turn or the match is over. */
export async function waitPlayerTurn(page, timeoutMs = 20000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const turn = await turnOf(page);
    if (turn === 'black' || turn === 'over') return turn;
    await page.waitForTimeout(100);
  }
  throw new Error('rival never finished its move');
}

/** Clicks (or taps) the cell; `tap` uses touch input. */
export async function playCell(page, { row, col }, { tap = false } = {}) {
  const cell = page.getByTestId(`cell-${row}-${col}`);
  if (tap) await cell.tap();
  else await cell.click();
}

/** Plays the match to the end with the hard AI on the player's side. Returns the number of player moves. */
export async function playToEnd(page, { tap = false, maxMoves = 64 } = {}) {
  let moves = 0;
  let seed = 7;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  while (moves < maxMoves) {
    const turn = await waitPlayerTurn(page);
    if (turn === 'over') return moves;
    const mv = getAIMoveHard(await readBoard(page), BLACK, rng);
    if (!mv) throw new Error('no move found on the player turn');
    await playCell(page, mv, { tap });
    moves++;
    await page.waitForTimeout(150);
  }
  return moves;
}

/** Smallest computed font size among visible text nodes. */
export function smallestFont(page) {
  return page.evaluate(() => {
    let min = Infinity;
    let where = '';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      const el = node.parentElement;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!rect.width || !rect.height || style.visibility === 'hidden' || el.closest('[aria-hidden="true"]')) continue;
      const size = parseFloat(style.fontSize);
      if (size < min) { min = size; where = node.textContent.trim().slice(0, 30); }
    }
    return { min, where };
  });
}

/** Buttons whose box falls outside the viewport or is smaller than 44px on its short side. */
export function badButtons(page, minSize = 44) {
  return page.evaluate((m) => {
    const out = [];
    for (const b of document.querySelectorAll('button')) {
      const r = b.getBoundingClientRect();
      if (!r.width) continue;
      if (b.closest('.cg-board')) continue;
      if (Math.min(r.width, r.height) < m - 0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) {
        out.push(`${b.dataset.testid || b.textContent.trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)}`);
      }
    }
    return out;
  }, minSize);
}
