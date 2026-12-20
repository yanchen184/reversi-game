import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, expectResult, playToEnd, watchErrors } from './playHelpers.js';

test('E2E-1 開啟遊戲：初始盤面、圖示與版面', async ({ page, request }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await expect(page).toHaveTitle('黑白棋 | React Reversi Game');
  await expect(page.getByText('單人對戰電腦 [中等]')).toBeVisible();
  await expect(page.locator('.cell')).toHaveCount(64);
  await expect(page.locator('.cell .piece')).toHaveCount(4);
  await expect(page.locator('.cell.valid-move')).toHaveCount(4);
  for (const file of ['favicon.ico', 'logo192.png', 'logo512.png', 'manifest.json']) {
    const href = await page.evaluate((name) => new URL(name, document.baseURI).href, file);
    expect((await request.get(href)).status(), file).toBe(200);
  }
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon).toBe('/react-reversi-game/favicon.ico');
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

for (const [value, label] of [['medium', '中等'], ['hard', '困難']]) {
  test(`E2E-2 對${label}電腦玩到結算`, async ({ page, hasTouch }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await page.locator('select').nth(1).selectOption(value);
    await expect(page.getByText(`單人對戰電腦 [${label}]`)).toBeVisible();
    const final = await playToEnd(page, { humanPlaysWhite: false, hasTouch });
    await expectResult(page, final, { black: '您（黑方）', white: '電腦（白方）' });
    await expectNoHorizontalScroll(page);
    expect(errors).toEqual([]);
  });
}

test('E2E-3 雙人對戰玩到結算', async ({ page, hasTouch }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await page.locator('select').first().selectOption('pvp');
  await expect(page.getByText('雙人對戰', { exact: true }).first()).toBeVisible();
  const final = await playToEnd(page, { humanPlaysWhite: true, hasTouch });
  await expectResult(page, final, { black: '黑方', white: '白方' });
  expect(errors).toEqual([]);
});

test('E2E-4 地獄提示只在對電腦時顯示，切回電腦仍為地獄', async ({ page, hasTouch }) => {
  const errors = watchErrors(page);
  await page.goto('./');
  await page.locator('select').nth(1).selectOption('hell');
  await expect(page.locator('.hell-mode-warning')).toBeVisible();
  await expect(page.locator('.game-mode-display.hell-mode')).toHaveText('單人對戰電腦 [地獄級]');
  await page.locator('select').first().selectOption('pvp');
  await expect(page.locator('.hell-mode-warning')).toHaveCount(0);
  await expect(page.locator('.game-mode-display.hell-mode')).toHaveCount(0);
  await page.locator('select').first().selectOption('ai');
  await expect(page.locator('.game-mode-display.hell-mode')).toHaveText('單人對戰電腦 [地獄級]');
  const first = page.locator('.cell.valid-move').first();
  await (hasTouch ? first.tap() : first.click());
  await expect(page.locator('.thinking-hell')).toBeVisible();
  await expect(page.locator('.current-player.black')).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});
