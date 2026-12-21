// Plays the first Grove Ladder match of the CrazyGames package with the SDK in local mode.
// Checks the SDK event order, rewarded Hint and Undo (with the cooldown between them),
// the midgame ad on "Next", saved progress after a reload, the SDK mute setting,
// English text, the initial download size and the 800x450 / 390x844 layouts.
// Run from the repo root: node crazygames/glimmer-flip/test/verify.mjs
import fs from 'node:fs';
import path from 'node:path';
import { unzipToTemp, serve, makeChecker, writeResult } from '../../tools/harness.mjs';
import { openCrazy, initialDownload, checkAdCycle, waitEvent, silent, formatEvents } from '../../tools/cg-harness.mjs';
import { playToEnd, waitPlayerTurn, readBoard, smallestFont, badButtons } from './play.mjs';

const SLUG = 'glimmer-flip';
const OUT = path.resolve('crazygames', SLUG, 'test');
const ZIP = path.resolve('crazygames', SLUG, `${SLUG}-crazygames.zip`);
const CJK = /[\u4e00-\u9fff]/;
const MB = 1024 * 1024;
const { check, results } = makeChecker(SLUG);

/** Screenshots a table of every request made before the first gameplay start. */
async function shootDownloadTable(requests, dl) {
  const kb = (b) => (b / 1024).toFixed(1);
  const rows = requests.map((n) => `<tr><td>${n.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 70)}</td><td>${kb(n.bytes)} KB</td></tr>`).join('');
  const sheet = await browser.newPage({ viewport: { width: 900, height: 400 } });
  await sheet.setContent(`<style>body{font:14px system-ui;margin:20px}td{padding:4px 12px;border-bottom:1px solid #ddd}td:last-child{text-align:right}</style>
    <h3>Initial download before the first gameplay start (${dl.atMs} ms)</h3>
    <table>${rows}<tr><th>Game files (${dl.gameRequests} requests)</th><th>${kb(dl.gameBytes)} KB</th></tr>
    <tr><th>CrazyGames SDK</th><th>${kb(dl.sdkBytes)} KB</th></tr></table>`);
  await sheet.screenshot({ path: path.join(OUT, '10-initial-download.png'), fullPage: true });
  await sheet.close();
}

const zip = unzipToTemp(ZIP);
check('zip has index.html at its root', zip.hasRootIndex);
check('zip within CrazyGames limits (<=1500 files, <=250 MB)', zip.fileCount <= 1500 && zip.bytes <= 250 * MB, `${zip.fileCount} files, ${(zip.bytes / 1024).toFixed(0)} KB`);
const html = fs.readFileSync(path.join(zip.dir, 'index.html'), 'utf8');
check('index.html uses relative asset paths only', !/(src|href)="\/(?!\/)/.test(html));

const server = await serve(zip.dir);
const { browser, page, events, net, log } = await openCrazy(server.url, { viewport: { width: 1280, height: 800 } });
const bodyText = () => page.evaluate(() => document.body.innerText);
const paused = () => page.evaluate(() => window.__cgPaused === true);

await page.getByTestId('hub').waitFor({ timeout: 20000 });
check('SDK runs in local mode', (await page.evaluate(() => window.CGBridge.environment)) === 'local');
await page.waitForTimeout(800);
const hub = await bodyText();
check('hub in English', hub.includes('Glimmer Flip') && hub.includes('Play') && !CJK.test(hub), hub.split('\n').slice(0, 3).join(' / '));
await page.screenshot({ path: path.join(OUT, '01-hub.png') });

await page.getByTestId('btn-play').click();
await page.getByTestId('match').waitFor();
check('one click from the hub reaches the board', await page.getByTestId('board').isVisible());
check('gameplay start sent when the match opens', (await waitEvent(events, 'gameplay start')) >= 0);
const dl = initialDownload(events, net);
check('initial download before first gameplay start <= 20 MB', dl && dl.gameBytes <= 20 * MB, dl ? `${(dl.gameBytes / 1024).toFixed(0)} KB in ${dl.gameRequests} requests` : 'no gameplay start');
if (dl) await shootDownloadTable(net.filter((n) => n.t <= dl.atMs), dl);
check('tutorial shows inside the first match', await page.getByTestId('tutorial').isVisible());
await page.screenshot({ path: path.join(OUT, '02-tutorial.png') });
await page.getByTestId('btn-tutorial-skip').click();
check('tutorial can be skipped', !(await page.getByTestId('tutorial').isVisible().catch(() => false)));

// Rewarded Hint.
let rw = log.bridge.length;
let evIdx = events.length;
await page.getByTestId('btn-hint').click();
check('Hint requests a rewarded ad', (await waitEvent(events, 'rewarded ad', evIdx)) >= 0);
await checkAdCycle(page, log.bridge, { type: 'rewarded', isPaused: paused, check, startIdx: rw, shotDuring: path.join(OUT, '03-rewarded-ad.png') });
const hintCell = page.locator('.cg-cell.is-hint');
await hintCell.waitFor({ timeout: 5000 });
check('hint marks a legal square after the ad', (await hintCell.getAttribute('data-legal')) === 'true');
const undoLabel = await page.getByTestId('btn-undo').innerText();
check('Undo waits for a cooldown right after an ad (no back-to-back ads)', await page.getByTestId('btn-undo').isDisabled(), undoLabel.replace(/\s+/g, ' '));
check('Hint is used up for this match', await page.getByTestId('btn-hint').isDisabled());
await page.screenshot({ path: path.join(OUT, '04-hint.png') });
await hintCell.click();
await waitPlayerTurn(page);

// Rewarded Undo after the cooldown.
await page.waitForFunction(() => !document.querySelector('[data-testid="btn-undo"]').disabled, null, { timeout: 60000 });
const beforeUndo = JSON.stringify(await readBoard(page));
rw = log.bridge.length;
evIdx = events.length;
await page.getByTestId('btn-undo').click();
check('Undo requests a rewarded ad', (await waitEvent(events, 'rewarded ad', evIdx)) >= 0);
await checkAdCycle(page, log.bridge, { type: 'rewarded', isPaused: paused, check, startIdx: rw });
await page.waitForTimeout(300);
const afterUndo = await readBoard(page);
check('Undo rewinds the last move', JSON.stringify(afterUndo) !== beforeUndo && afterUndo.flat().filter(Boolean).length === 4);

const moves = await playToEnd(page);
const resultBox = page.getByTestId('result');
await resultBox.waitFor({ timeout: 10000 });
const over = await bodyText();
const won = (await resultBox.getAttribute('class')).includes('won');
check('first ladder match is won', won, `${moves} player moves; ${(await page.getByTestId('score').innerText()).replace(/\s+/g, ' ')}`);
check('gameplay stop sent on the result screen', (await waitEvent(events, 'gameplay stop')) >= 0);
check('happytime sent on a win', (await waitEvent(events, 'happytime')) >= 0);
check('result screen in English', !CJK.test(over));
check('next rival unlocked', await page.getByTestId('unlock').isVisible());
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(OUT, '05-result.png') });

const mid = log.bridge.length;
evIdx = events.length;
await page.getByTestId('btn-continue').click();
check('Next requests a midgame ad', (await waitEvent(events, 'midgame ad', evIdx)) >= 0);
await checkAdCycle(page, log.bridge, { type: 'midgame', isPaused: paused, check, startIdx: mid, shotDuring: path.join(OUT, '06-midgame-ad.png') });
await page.getByTestId('match').waitFor();
await page.waitForTimeout(400);
check('Next opens the second rival', (await bodyText()).includes('Bramble'));
check('gameplay start sent for the second match', (await waitEvent(events, 'gameplay start', evIdx)) >= 0);

await page.getByTestId('btn-menu').click();
await page.getByTestId('hub').waitFor();
const stars = await page.getByTestId('total-stars').innerText();
await page.screenshot({ path: path.join(OUT, '07-hub-after.png') });
await page.reload();
await page.getByTestId('hub').waitFor({ timeout: 20000 });
await page.waitForTimeout(500);
const starsAfter = await page.getByTestId('total-stars').innerText();
check('progress survives a reload (SDK data)', starsAfter === stars && /[1-9]/.test(stars), `${stars.trim()} -> ${starsAfter.trim()}`);

const names = events.map((e) => e.name);
const expectedOrder = ['game loading start', 'game loading stop', 'gameplay start', 'rewarded ad', 'rewarded ad', 'gameplay stop', 'happytime', 'midgame ad', 'gameplay start'];
let k = 0;
for (const n of names) if (n === expectedOrder[k]) k++;
check('SDK event order', k === expectedOrder.length, names.join(' > '));
check('no 404 or other failed responses', log.notFound.length === 0, log.notFound.join(', '));
check('no page errors', log.pageErrors.length === 0, log.pageErrors.join(' | '));
await browser.close();

// SDK mute setting (?muteAudio=true) must keep the game silent.
const muted = await openCrazy(`${server.url}?muteAudio=true`);
const mp = muted.page;
await mp.getByTestId('hub').waitFor({ timeout: 20000 });
await mp.getByTestId('btn-play').click();
await mp.getByTestId('btn-tutorial-skip').click();
await mp.locator('.cg-cell.is-legal').first().click();
await mp.waitForTimeout(1500);
check('SDK muteAudio setting silences the game', (await mp.evaluate(() => window.CGBridge.isMuted)) && (await silent(mp)));
await muted.browser.close();

// Smallest CrazyGames desktop iframe (800x450) and a 390px phone.
for (const [label, opts] of [
  ['800x450', { viewport: { width: 800, height: 450 } }],
  ['390x844 phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
]) {
  const small = await openCrazy(server.url, opts);
  const sp = small.page;
  await sp.getByTestId('hub').waitFor({ timeout: 20000 });
  await sp.waitForTimeout(600);
  const hubFont = await smallestFont(sp);
  const hubBad = await badButtons(sp);
  check(`${label}: hub text >= 11px`, hubFont.min >= 11, `${hubFont.min}px "${hubFont.where}"`);
  check(`${label}: hub buttons inside the view and >= 44px`, hubBad.length === 0, hubBad.join(', '));
  check(`${label}: no horizontal overflow`, await sp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (label === '800x450') await sp.screenshot({ path: path.join(OUT, '08-800x450-hub.png') });
  await sp.getByTestId('btn-play').click();
  await sp.getByTestId('match').waitFor();
  await sp.waitForTimeout(600);
  const matchFont = await smallestFont(sp);
  check(`${label}: match text >= 11px`, matchFont.min >= 11, `${matchFont.min}px "${matchFont.where}"`);
  await sp.getByTestId('btn-tutorial-skip').click();
  await sp.waitForTimeout(300);
  const matchBad = await badButtons(sp);
  const fits = label === '800x450' ? await sp.evaluate(() => document.documentElement.scrollHeight <= innerHeight) : true;
  check(`${label}: match buttons inside the view and >= 44px`, matchBad.length === 0 && fits, matchBad.join(', '));
  if (label === '800x450') await sp.screenshot({ path: path.join(OUT, '09-800x450-match.png') });
  await small.browser.close();
}
server.close();

const summary = {
  zipBytes: fs.statSync(ZIP).size,
  unpackedBytes: zip.bytes,
  fileCount: zip.fileCount,
  initialDownload: dl,
  playerMoves: moves,
  stars: stars.trim(),
  events: formatEvents(events),
};
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
const { passed, total } = writeResult(OUT, SLUG, results, { blocked: [], ...log });
fs.appendFileSync(path.join(OUT, 'result.md'), [
  `Initial download before first gameplay start: game files ${(dl.gameBytes / 1024).toFixed(0)} KB in ${dl.gameRequests} requests, SDK ${(dl.sdkBytes / 1024).toFixed(1)} KB`,
  'SDK events (desktop run):',
  ...summary.events.map((e) => `  - ${e}`),
  '',
].join('\n'));
console.log(`${passed}/${total} passed`);
process.exit(passed === total ? 0 : 1);
