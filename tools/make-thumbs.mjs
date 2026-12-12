// Captures a 3D thumbnail per bead type (dev server must run).
// Run: node tools/make-thumbs.mjs   → src/assets/beads/<shape>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://localhost:4321';
const out = 'src/assets/beads/';
mkdirSync(out, { recursive: true });

// representative colour per bead type
const items = [
  ['barrel', 'yellow-cream'],
  ['barrel-long', 'green'],
  ['round', 'pink'],
  ['crystal', 'clear'],
  ['crystal-round', 'clear'],
  ['flower-small', 'clear'],
  ['heart', 'peach'],
  ['heart-big', 'yellow'],
  ['bow', 'pink'],
  ['flower', 'orange'],
  ['leaf', 'green'],
  ['star', 'yellow'],
  ['letter', 'white', 'L'],
  ['spacer', 'gold'],
];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 320, height: 320 }, deviceScaleFactor: 1 });
for (const [shape, color, char] of items) {
  await page.goto(`${base}/dev/thumb?shape=${shape}&color=${color}${char ? `&char=${char}` : ''}`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
  await page.waitForSelector('body[data-ready]', { timeout: 60000 });
  await page.waitForTimeout(250);
  await page.locator('canvas#c').screenshot({ path: `${out}${shape}.png`, omitBackground: true });
  console.log('thumb', shape);
}
await browser.close();
