// Plays one full Grove Ladder match of the packaged build in installed Chrome and Edge
// (1440x900, mouse) and on a 390x844 touch phone (Chrome, taps), with the SDK in local mode.
// Also captures the first corner-capture effect and the rival ladder with portraits.
// Run from the repo root: node crazygames/glimmer-flip/test/browsers.mjs
import path from 'node:path';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { unzipToTemp, serve, makeChecker } from '../../tools/harness.mjs';
import { playToEnd } from './play.mjs';

const SLUG = 'glimmer-flip';
const OUT = path.resolve('crazygames', SLUG, 'test');
const SDK_EVENT = /Requesting (game loading start|game loading stop|gameplay start|gameplay stop|happytime|midgame ad|rewarded ad)/;
const { check, results } = makeChecker(`${SLUG} browsers`);

const zip = unzipToTemp(path.resolve('crazygames', SLUG, `${SLUG}-crazygames.zip`));
const server = await serve(zip.dir);

const RUNS = [
  { name: 'chrome-1440', channel: 'chrome', viewport: { width: 1440, height: 900 } },
  { name: 'edge-1440', channel: 'msedge', viewport: { width: 1440, height: 900 } },
  { name: 'chrome-390', channel: 'chrome', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, tap: true },
];

async function playRun(run, browser) {
  const context = await browser.newContext({ viewport: run.viewport, isMobile: !!run.isMobile, hasTouch: !!run.hasTouch });
  const page = await context.newPage();
  const events = [];
  const errors = [];
  page.on('console', (m) => { const hit = m.text().match(SDK_EVENT); if (hit) events.push(hit[1]); });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(server.url);
  await page.getByTestId('hub').waitFor({ timeout: 20000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${run.name}-1-hub.png`) });
  const play = page.getByTestId('btn-play');
  if (run.tap) await play.tap(); else await play.click();
  await page.getByTestId('match').waitFor();
  const skip = page.getByTestId('btn-tutorial-skip');
  if (run.tap) await skip.tap(); else await skip.click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, `${run.name}-2-match.png`) });
  const portrait = await page.locator('.cg-side .cg-avatar img').evaluate((img) => img.complete && img.naturalWidth > 0);
  check(`${run.name}: rival portrait image loaded`, portrait);
  let cornerSeen = false;
  const cornerShot = page.getByTestId('corner-fx').first().waitFor({ state: 'attached', timeout: 180000 })
    .then(async () => {
      cornerSeen = true;
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, `${run.name}-2b-corner.png`) });
    })
    .catch(() => {});
  // The rival picks among its moves at random, so a match can end in a draw; replay (max 3) until a win.
  const result = page.getByTestId('result');
  let won = false;
  let moves = 0;
  let score = '';
  for (let attempt = 1; attempt <= 3 && !won; attempt++) {
    if (attempt > 1) {
      const retry = page.getByTestId('btn-retry');
      if (run.tap) await retry.tap(); else await retry.click();
      await result.waitFor({ state: 'detached', timeout: 10000 });
    }
    moves = await playToEnd(page, { tap: run.tap });
    await result.waitFor({ timeout: 10000 });
    await page.waitForTimeout(600);
    won = (await result.getAttribute('class')).includes('won');
    score = `${(await page.getByTestId('score').innerText()).replace(/\s+/g, ' ')} (match ${attempt})`;
  }
  await page.screenshot({ path: path.join(OUT, `${run.name}-3-result.png`) });
  check(`${run.name}: full match played to the result screen`, won, `${moves} moves, ${score}, ${browser.version()}`);
  check(`${run.name}: gameplay start/stop and happytime sent`, ['gameplay start', 'gameplay stop', 'happytime'].every((e) => events.includes(e)), events.join(' > '));
  await Promise.race([cornerShot, page.waitForTimeout(1000)]);
  check(`${run.name}: corner-capture effect shown during the match`, cornerSeen);
  const toMenu = page.getByTestId('btn-result-menu');
  if (run.tap) await toMenu.tap(); else await toMenu.click();
  const nav = page.getByTestId('nav-ladder');
  if (run.tap) await nav.tap(); else await nav.click();
  await page.getByTestId('ladder').waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('.cg-avatar img')].slice(0, 4)
    .every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 10000 });
  await page.screenshot({ path: path.join(OUT, `${run.name}-4-ladder.png`) });
  check(`${run.name}: no page errors`, errors.length === 0, errors.join(' | '));
}

for (const run of RUNS) {
  const browser = await chromium.launch({ channel: run.channel });
  try {
    await playRun(run, browser);
  } finally {
    await browser.close();
  }
}
server.close();
fs.rmSync(zip.dir, { recursive: true, force: true });
const passed = results.filter((r) => r.ok).length;
fs.writeFileSync(path.join(OUT, 'browsers.md'), [
  `# ${SLUG} browser runs`, '', `Run at: ${new Date().toISOString()}`, `Result: ${passed}/${results.length} passed`, '',
  ...results.map((r) => `- ${r.ok ? 'PASS' : 'FAIL'} ${r.label}${r.detail ? ` — ${r.detail}` : ''}`), '',
].join('\n'));
console.log(`${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
