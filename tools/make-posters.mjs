// Captures the hero poster for each preset from the real 3D renderer (dev server must run).
// Run: node tools/make-posters.mjs   → src/assets/posters/<preset>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE ?? 'http://localhost:4321';
const out = 'src/assets/posters/';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const preset of ['pink', 'yellow', 'black', 'green']) {
  const page = await browser.newPage({ viewport: { width: 720, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/dev/poster?preset=${preset}`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
  await page.waitForSelector('body[data-ready]', { timeout: 90000 });
  await page.waitForTimeout(500);
  await page.locator('canvas#c').screenshot({ path: `${out}${preset}.png`, omitBackground: true });
  console.log('poster', preset);
  await page.close();
}
await browser.close();
