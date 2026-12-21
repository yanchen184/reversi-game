// Takes the 1920x1080 gameplay screenshot that crazygames/tools/make_covers.py turns into covers.
// Run from the repo root: CG_SCALE=1.5 node crazygames/glimmer-flip/test/cover-shots.mjs .work/hires
import fs from 'node:fs';
import path from 'node:path';
import { unzipToTemp, serve } from '../../tools/harness.mjs';
import { openCrazy } from '../../tools/cg-harness.mjs';
import { playToEnd, waitPlayerTurn } from './play.mjs';

const SLUG = 'glimmer-flip';
const out = path.resolve(process.argv[2] || '.work/hires', SLUG);
fs.mkdirSync(out, { recursive: true });

const zip = unzipToTemp(path.resolve('crazygames', SLUG, `${SLUG}-crazygames.zip`));
const server = await serve(zip.dir);
const { browser, page } = await openCrazy(server.url, { viewport: { width: 1280, height: 720 } });
try {
  await page.getByTestId('hub').waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, '01-hub.png') });
  await page.getByTestId('btn-play').click();
  await page.getByTestId('btn-tutorial-skip').click();
  await playToEnd(page, { maxMoves: 10 });
  await waitPlayerTurn(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, '02-play.png') });
  console.log('saved', out);
} finally {
  await browser.close();
  server.close();
}
