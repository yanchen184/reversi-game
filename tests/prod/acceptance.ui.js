/**
 * 正式站驗收：game.yanchen.app 登入 → 點黑白棋卡片 → reversi.yanchen.app
 * 依序打完三種模式（大廳帳號對電腦、本機對電腦、本機雙人）→ 登出。
 * 帳號來自 LIVE_ACCOUNTS_FILE（repo 外）；截圖遮住 email 與暱稱，acceptance.json 不記帳號資料。
 * ENTRY=direct 時不點卡片、直接開遊戲網址。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { BLACK, WHITE, countPieces, getGameResult, isGameOver } from '../../src/utils/gameUtils.js';
import { expectNoHorizontalScroll, expectResult, playToEnd } from '../../e2e/playHelpers.js';
import { ENTRY, GAME_ORIGIN, LOBBY_ORIGIN, SCREENSHOT_DIR, accountFor } from './prodTarget.js';
import { RECORDING, startRecording } from './recording.js';

const panel = (page) => page.getByTestId('lobby-match');
const board = (page) => page.getByTestId('lobby-board');
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const summary = (values) => ({ count: values.length, minMs: Math.min(...values), medianMs: median(values), maxMs: Math.max(...values) });
const OUTCOME_OF = { [BLACK]: 'win', [WHITE]: 'loss', tie: 'draw' };

// console 錯誤、頁面例外、4xx/5xx 與連線失敗的請求
const watch = (page, label, log, cancelled) => {
  page.on('pageerror', (error) => log.push(`${label} pageerror ${error.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') log.push(`${label} console ${msg.text()}`); });
  page.on('response', (res) => { if (res.status() >= 400) log.push(`${label} ${res.status()} ${res.url()}`); });
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText ?? '';
    // 換頁或 reload 時瀏覽器取消未完成的請求（三引擎字樣不同），另外記錄
    const target = CANCELLED.test(reason) ? cancelled : log;
    target.push(`${label} failed ${reason} ${req.url()}`);
  });
};
const CANCELLED = /ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i;

const readBoard = (page) => page.evaluate(() => {
  const cells = [...document.querySelectorAll('.lobby-board .board .cell')];
  const colorOf = (cell) => {
    if (cell.querySelector('.piece.black')) return 'black';
    if (cell.querySelector('.piece.white')) return 'white';
    return null;
  };
  return Array.from({ length: 8 }, (_, r) => cells.slice(r * 8, r * 8 + 8).map(colorOf));
});

const rootRendered = (page) => page.evaluate(() => {
  const root = document.getElementById('root');
  return Boolean(root && root.children.length > 0 && root.innerText.trim().length > 0);
});

test('PROD-UI 黑白棋正式站：大廳卡片進入，三種模式各打完一局，登出', async ({ page, context }, testInfo) => {
  const project = testInfo.project.name;
  const { account: accountKey, difficulty } = testInfo.project.metadata;
  const account = accountFor(accountKey);
  const rec = startRecording(context, account);
  const { hasTouch, viewport } = testInfo.project.use;
  const tap = (locator) => (hasTouch ? locator.tap() : locator.click());
  const dir = `${SCREENSHOT_DIR}/${project}`;
  mkdirSync(dir, { recursive: true });
  const errors = [];
  const cancelled = [];
  watch(page, 'lobby', errors, cancelled);
  // 錄影時不截圖：全頁截圖會讓影片出現縮放的畫面
  const shot = async (target, name, mask = []) => {
    if (RECORDING) return;
    await target.waitForTimeout(400);
    await target.screenshot({ path: `${dir}/${name}.png`, fullPage: true, mask, maskColor: '#444' });
  };
  const evidence = { project, viewport, entry: ENTRY, accountKey, lobby: LOBBY_ORIGIN, game: GAME_ORIGIN, at: new Date().toISOString(), checks: {} };
  const { checks } = evidence;

  // 1. 大廳登入
  await page.goto(LOBBY_ORIGIN);
  await expect(page.locator('#login-link')).toBeVisible();
  await rec.caption(page, '1. 打開遊戲大廳 game.yanchen.app，按登入');
  await rec.pause(page, 2000);
  await page.locator('#login-link').click();
  await expect(page).toHaveURL(/\/login(\.html)?\?return=/);
  const emailInput = page.locator('#form-login input[name=email]');
  await rec.caption(page, '2. 用大廳帳號登入（帳號已遮蓋）');
  await emailInput.fill(account.email);
  await page.locator('#form-login input[name=password]').fill(account.password);
  await rec.pause(page, 1500);
  await shot(page, '01-lobby-login', [emailInput]);
  await page.locator('#form-login button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  await expect(page.locator('#account-name')).toHaveText(account.name);
  checks.login = { lobbyNameMatchesAccount: true };

  // 2. 黑白棋卡片
  const card = page.locator('article.card[data-id=reversi]');
  await card.scrollIntoViewIfNeeded();
  checks.card = { status: (await card.locator('.status').textContent())?.trim() };
  await shot(page, '02-lobby-card', [page.locator('#account-name')]);
  await rec.caption(page, '3. 大廳顯示已登入，點黑白棋卡片');
  await rec.pause(page, 2500);
  let game;
  if (ENTRY === 'card') {
    const play = card.locator('a[data-game=reversi]');
    await expect(play).toHaveAttribute('href', `${GAME_ORIGIN}/`);
    const popup = context.waitForEvent('page');
    await tap(play);
    game = await popup;
  } else {
    game = await context.newPage();
    await game.goto(`${GAME_ORIGIN}/`);
  }
  watch(game, 'game', errors, cancelled);
  await game.waitForLoadState('networkidle');
  expect(new URL(game.url()).origin).toBe(GAME_ORIGIN);
  expect(await rootRendered(game), '遊戲頁不是白屏').toBe(true);
  const scripts = await game.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean).map((s) => new URL(s).pathname));
  checks.entry = { url: game.url(), rootRendered: true, scripts };
  const nameMask = [game.getByTestId('lobby-player-name')];

  // 3. 以大廳身分進入
  await expect(panel(game)).toHaveAttribute('data-status', 'signed-in', { timeout: 20000 });
  await expect(game.getByTestId('lobby-player-name')).toHaveValue(account.name);
  await expect(game.getByTestId('lobby-player-name')).toHaveAttribute('readonly', '');
  const resign = game.getByTestId('lobby-resign');
  if (await resign.isVisible()) {
    await resign.click();
    await expect(game.getByTestId('lobby-result')).toBeVisible();
    checks.resignedLeftover = true;
  }
  await shot(game, '03-game-signed-in', nameMask);
  await rec.caption(game, '4. 黑白棋直接帶入大廳身分；開局前顯示預覽與提示');
  await rec.pause(game, 3500);
  const statsBefore = await game.getByTestId('lobby-stats').textContent();

  // 4. 模式一：大廳帳號對電腦，從畫面點到終局
  await game.getByTestId('lobby-difficulty').selectOption(difficulty);
  const difficultyLabel = (await game.getByTestId('lobby-difficulty').locator('option:checked').textContent())?.trim();
  await rec.caption(game, `5. 選難度「${difficultyLabel}」按開新局，玩家執黑先下`);
  await rec.pause(game, 1500);
  const startButton = (await game.getByTestId('lobby-rematch').isVisible()) ? game.getByTestId('lobby-rematch') : game.getByTestId('lobby-new-game');
  const started = game.waitForResponse((res) => res.url() === `${GAME_ORIGIN}/api/matches`);
  await startButton.click();
  expect((await started).status()).toBe(200);
  await expect(board(game)).toHaveAttribute('data-match-status', 'playing');
  const timings = [];
  while ((await board(game).getAttribute('data-match-status')) === 'playing') {
    const target = game.locator('.lobby-board .cell.valid-move').first();
    await expect(target.or(game.locator('[data-match-status=finished]'))).toBeVisible({ timeout: 20000 });
    if ((await board(game).getAttribute('data-match-status')) !== 'playing') break;
    const response = game.waitForResponse((res) => res.url().endsWith('/api/matches/current/moves'));
    const at = Date.now();
    await tap(target);
    expect((await response).status()).toBe(200);
    timings.push(Date.now() - at);
    if (timings.length === 1) await rec.caption(game, '6. 點亮的格子可下；電腦由伺服器回應落子');
    await rec.pause(game, 450);
    if (timings.length === 8) await shot(game, '04-lobby-mid-game', nameMask);
  }
  await expect(board(game)).toHaveAttribute('data-match-status', 'finished');
  const result = game.getByTestId('lobby-result');
  await expect(result).toBeVisible();
  const finalBoard = await readBoard(game);
  expect(isGameOver(finalBoard), '結算時雙方都無步可下').toBe(true);
  expect(await result.getAttribute('data-outcome')).toBe(OUTCOME_OF[getGameResult(finalBoard)]);
  const statsAfter = await game.getByTestId('lobby-stats').textContent();
  expect(Number(statsAfter.match(/(\d+) 局/)[1])).toBe(Number(statsBefore.match(/(\d+) 局/)[1]) + 1);
  await expectNoHorizontalScroll(game);
  await shot(game, '05-lobby-finished', nameMask);
  await rec.caption(game, `7. 終局：結果卡與棋盤同在第一屏，戰績 +1（${statsAfter.trim()}）`);
  await rec.pause(game, 5000);
  if (RECORDING) rec.save(`${dir}/video-markers.json`);
  checks.lobbyVsComputer = {
    difficulty, clickedMoves: timings.length, moveResponse: summary(timings), pieces: countPieces(finalBoard),
    outcome: await result.getAttribute('data-outcome'), resultText: (await result.textContent())?.trim(),
  };

  // 5. 模式二：本機對電腦（簡單）
  await game.getByTestId('mode-local').click();
  await expect(game).toHaveURL(/#local$/);
  const selects = game.locator('.controls select');
  await selects.first().selectOption('ai');
  await selects.nth(1).selectOption('easy');
  await expect(game.getByText('單人對戰電腦 [簡單]')).toBeVisible();
  const vsAi = await playToEnd(game, { humanPlaysWhite: false, hasTouch });
  await expectResult(game, vsAi, { black: '您（黑方）', white: '電腦（白方）' });
  await expectNoHorizontalScroll(game);
  await shot(game, '06-local-ai-finished');
  checks.localVsComputer = { pieces: { black: vsAi.counts[0], white: vsAi.counts[1] }, plies: vsAi.plies, skips: vsAi.skips };

  // 6. 模式三：本機雙人
  await selects.first().selectOption('pvp');
  await game.getByRole('button', { name: /新遊戲|重新開始/ }).click();
  await expect(game.locator('.game-result')).toHaveCount(0);
  const pvp = await playToEnd(game, { humanPlaysWhite: true, hasTouch });
  await expectResult(game, pvp, { black: '黑方', white: '白方' });
  await expectNoHorizontalScroll(game);
  await shot(game, '07-local-pvp-finished');
  checks.localTwoPlayers = { pieces: { black: pvp.counts[0], white: pvp.counts[1] }, plies: pvp.plies, skips: pvp.skips };

  // 7. 回大廳模式登出：大廳 session 清掉，大廳首頁回到未登入
  await game.getByTestId('mode-lobby').click();
  await expect(panel(game)).toHaveAttribute('data-status', 'signed-in');
  await game.getByTestId('lobby-logout-button').click();
  await expect(panel(game)).toHaveAttribute('data-status', 'signed-out');
  await game.reload();
  await expect(panel(game)).toHaveAttribute('data-status', 'signed-out');
  await shot(game, '08-game-logged-out');
  const session = await game.evaluate(async (url) => (await fetch(url, { credentials: 'include' })).json(), `${LOBBY_ORIGIN}/api/session`);
  expect(session.user ?? null).toBeNull();
  await page.reload();
  await expect(page.locator('#login-link')).toBeVisible();
  checks.logout = { lobbySessionUser: session.user ?? null, lobbyShowsLogin: true };

  evidence.errors = errors;
  evidence.cancelledOnNavigation = cancelled.length;
  writeFileSync(`${dir}/acceptance.json`, `${JSON.stringify(evidence, null, 2)}\n`);
  expect(errors, 'console 錯誤與失敗請求').toEqual([]);
});
