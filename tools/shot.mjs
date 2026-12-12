// Screenshot helper for visual checks.
// Usage: node tools/shot.mjs <path> <outDir> [width] [fullPage=1] [waitMs]
import { chromium } from 'playwright';

const [, , urlPath = '/', outDir = '.', width = '1366', full = '1', wait = '600'] = process.argv;
const base = process.env.BASE ?? 'http://localhost:4321';
const w = Number(width);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({
  viewport: { width: w, height: w < 600 ? 844 : 900 },
  deviceScaleFactor: 1,
});
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(base + urlPath, { waitUntil: 'networkidle' });
// Scroll through the page so lazy images load before a full-page capture.
await page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  for (let y = 0; y < document.body.scrollHeight; y += 500) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 80));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
});
await page.waitForTimeout(Number(wait));
const name = `${outDir}/${urlPath.replace(/[^a-z0-9]+/gi, '_') || 'root'}_${w}.png`;
await page.screenshot({ path: name, fullPage: full === '1' });
console.log('saved', name);
if (logs.length) console.log(logs.join('\n'));
await browser.close();
