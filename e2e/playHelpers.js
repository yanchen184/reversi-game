// 規則核對工具：從 DOM 讀盤面，逐步對照 src/utils/gameUtils.js
import { expect } from '@playwright/test';
import {
  BLACK, WHITE, countPieces, getGameResult, getOpponentColor, getValidMoves, isGameOver, makeMove,
} from '../src/utils/gameUtils.js';

const MAX_TURNS = 200;
const MAX_PLIES_BETWEEN_READS = 3;

export const watchErrors = (page) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', (res) => { if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`); });
  return errors;
};

export const readState = (page) => page.evaluate(() => {
  const cells = [...document.querySelectorAll('.board .cell')];
  const colorOf = (cell) => {
    if (cell.querySelector('.piece.black')) return 'black';
    if (cell.querySelector('.piece.white')) return 'white';
    return null;
  };
  return {
    over: !!document.querySelector('.game-result'),
    canSkip: !!document.querySelector('.skip-button'),
    blackTurn: !!document.querySelector('.current-player.black'),
    board: Array.from({ length: 8 }, (_, r) => cells.slice(r * 8, r * 8 + 8).map(colorOf)),
    highlighted: cells.flatMap((cell, i) => (cell.classList.contains('valid-move') ? [i] : [])),
    counts: [...document.querySelectorAll('.player-count')].map((n) => Number(n.textContent)),
  };
});

const stateKey = (s) => `${JSON.stringify(s.board)}|${s.blackTurn}|${s.canSkip}|${s.over}`;
const sameBoard = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const legalIndexes = (board, player) => getValidMoves(board, player).map(({ row, col }) => row * 8 + col);

// 新盤面必須能由舊盤面經合法落子（含無步可下時跳過）得到
const reachable = (from, player, to, plies) => {
  if (sameBoard(from, to)) return true;
  if (plies === 0) return false;
  const moves = getValidMoves(from, player);
  if (moves.length === 0) return reachable(from, getOpponentColor(player), to, plies - 1);
  return moves.some(({ row, col }) => reachable(makeMove(from, row, col, player), getOpponentColor(player), to, plies - 1));
};

const expectRulesHold = (state) => {
  const player = state.blackTurn ? BLACK : WHITE;
  const { black, white } = countPieces(state.board);
  expect(state.counts, '畫面子數').toEqual([black, white]);
  if (state.over) {
    expect(isGameOver(state.board), '結算時雙方都無步可下').toBe(true);
    return;
  }
  expect(state.highlighted, '提示的位置等於合法步').toEqual(legalIndexes(state.board, player));
};

// 玩家每回合下第一個合法位置，電腦回合等待，直到出現結算；每個看到的盤面都對照規則
export const playToEnd = async (page, { humanPlaysWhite, hasTouch }) => {
  let skips = 0;
  let plies = 0;
  let state = await readState(page);
  expectRulesHold(state);
  for (let turn = 0; turn < MAX_TURNS; turn += 1) {
    if (state.over) return { ...state, skips, plies };
    const humanTurn = humanPlaysWhite || state.blackTurn;
    // 無合法步時遊戲會在 1 秒後自動跳過，這裡只等待
    if (state.canSkip) {
      skips += 1;
    } else if (humanTurn && state.highlighted.length > 0) {
      const target = page.locator('.board .cell.valid-move').first();
      await (hasTouch ? target.tap() : target.click());
    }
    const previous = state;
    await expect.poll(async () => stateKey(await readState(page)), { timeout: 15_000 })
      .not.toBe(stateKey(previous));
    state = await readState(page);
    expectRulesHold(state);
    const mover = previous.blackTurn ? BLACK : WHITE;
    expect(reachable(previous.board, mover, state.board, MAX_PLIES_BETWEEN_READS), '盤面變化符合規則').toBe(true);
    if (!sameBoard(previous.board, state.board)) plies += 1;
  }
  throw new Error(`${MAX_TURNS} 回合內沒有結算`);
};

export const expectResult = async (page, final, winnerLabels) => {
  const [black, white] = final.counts;
  expect(black + white).toBeGreaterThan(4);
  expect(black + white).toBeLessThanOrEqual(64);
  expect(getGameResult(final.board)).toBe(black === white ? 'tie' : (black > white ? BLACK : WHITE));
  const result = page.locator('.game-result');
  await expect(result).toContainText('遊戲結束！');
  if (black === white) await expect(result).toContainText('平局');
  else await expect(result.locator('.winner')).toHaveText(black > white ? winnerLabels.black : winnerLabels.white);
  await expect(page.getByRole('button', { name: '新遊戲' })).toBeVisible();
};

export const expectNoHorizontalScroll = async (page) => {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(client);
};
