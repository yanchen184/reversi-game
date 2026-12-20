import { defineConfig, devices } from '@playwright/test';

const desktop = { viewport: { width: 1440, height: 900 } };
const mobile = { viewport: { width: 390, height: 844 }, hasTouch: true };
// PROD_VIDEO=1：每頁錄影，尺寸同視窗；測試會加字幕並遮帳號，給 VDD 驗收片用
const video = (use) => (process.env.PROD_VIDEO ? { ...use, video: { mode: 'on', size: use.viewport } } : use);

// 每組用哪個帳號（帳號檔的 key）與大廳電腦難度
export default defineConfig({
  testDir: '.',
  testMatch: /acceptance\.ui\.js$/,
  timeout: 360000,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { locale: 'zh-TW' },
  projects: [
    { name: 'chromium-desktop', use: video({ ...devices['Desktop Chrome'], ...desktop }), metadata: { account: 'a', difficulty: 'easy' } },
    { name: 'chromium-mobile', use: video({ ...devices['Pixel 7'], ...mobile, isMobile: true }), metadata: { account: 'b', difficulty: 'medium' } },
    { name: 'firefox-desktop', use: video({ ...devices['Desktop Firefox'], ...desktop }), metadata: { account: 'a', difficulty: 'hard' } },
    { name: 'firefox-mobile', use: video({ browserName: 'firefox', ...mobile }), metadata: { account: 'b', difficulty: 'hell' } },
    { name: 'webkit-desktop', use: video({ ...devices['Desktop Safari'], ...desktop }), metadata: { account: 'a', difficulty: 'medium' } },
    { name: 'webkit-mobile', use: video({ ...devices['iPhone 13'], ...mobile, isMobile: true }), metadata: { account: 'b', difficulty: 'easy' } },
  ],
});
