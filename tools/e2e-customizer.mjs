// End-to-end check of the customizer flow (dev server must run). Prints PASS/FAIL per step.
import { chromium } from 'playwright';

const base = process.env.BASE ?? 'http://localhost:4321';
const shots = process.argv[2];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => sessionStorage.clear());

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
  if (!ok) failed++;
};
const strip = () => page.locator('.cz-strip button');
const fillText = () => page.locator('.cz-fit-text').innerText();

await page.goto(`${base}/kustom?q=low`, { waitUntil: 'networkidle' });
await page.waitForSelector('.cz-canvas.is-on', { timeout: 60000 });
check('starts with an empty cord', (await strip().count()) === 0);

// add 5 barrels (default type) and 1 heart
for (let i = 0; i < 5; i++) await page.click('.cz-add-go .btn');
await page.click('.cz-type:has-text("Hati") >> nth=0');
await page.click('.cz-sw:has-text("Merah")');
await page.click('.cz-add-go .btn');
check('adds beads', (await strip().count()) === 6, `${await strip().count()} beads`);
check('price updates', (await page.locator('.cz-total strong').innerText()).includes('Rp'), await page.locator('.cz-total strong').innerText());

// fill the cord until it refuses
await page.click('.cz-type:has-text("Barel") >> nth=0');
for (let i = 0; i < 40; i++) {
  if ((await page.getAttribute('.cz-add-go .btn', 'aria-disabled')) === 'true') break;
  await page.click('.cz-add-go .btn');
}
await page.click('.cz-add-go .btn', { force: true }); // a tap on the full cord explains why
const full = await strip().count();
check('stops adding when the cord is full', full < 46 && (await page.locator('.cz-toast').innerText()).length > 0, `${full} beads, ${await fillText()}`);

// select a bead in the strip, recolor it, move it
await strip().nth(2).click();
await page.waitForSelector('[role=tab][aria-selected=true]');
await page.click('[role=tab]:has-text("Ubah")');
await page.click('.cz-edit .cz-swatches .cz-sw:has-text("Biru")');
const label2 = await strip().nth(2).getAttribute('aria-label');
check('changes colour of the selected bead', /Biru/.test(label2 ?? ''), label2);
await page.click('.cz-btn:has-text("kanan")');
const label3 = await strip().nth(3).getAttribute('aria-label');
check('moves the bead right', /Biru/.test(label3 ?? ''), label3);

// undo / redo
await page.click('[aria-label="Urungkan"]');
check('undo restores position', /Biru/.test((await strip().nth(2).getAttribute('aria-label')) ?? ''));
await page.click('[aria-label="Ulangi"]');
check('redo re-applies', /Biru/.test((await strip().nth(3).getAttribute('aria-label')) ?? ''));

// name tool
await page.click('[role=tab]:has-text("Nama")');
await page.fill('#cz-word', 'miaw é!');
const err = await page.locator('#cz-word-err').innerText();
check('flags unsupported characters', err.includes('!'), err);
await page.fill('#cz-word', 'MIAW');
await page.click('.cz-name .btn');
const letters = await page.locator('.cz-strip button[aria-label*="Huruf"]').count();
check('places 4 letter beads', letters === 4, `${letters} letters`);
check('still fits after adding the name', !/Terlalu panjang/.test(await fillText()), await fillText());

// WhatsApp link carries the design
const href = await page.locator('.cz-order a').getAttribute('href');
const text = decodeURIComponent(href.split('text=')[1] ?? '');
check('WhatsApp message has word, size, total and link', /MIAW/.test(text) && /16 cm/.test(text) && /Rp/.test(text) && /#d=/.test(text), text.split('\n').slice(-6).join(' | '));

// reload keeps the design
const before = await strip().count();
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.cz-strip button');
check('reload keeps the design', (await strip().count()) === before, `${before} → ${await strip().count()}`);

// tap a bead in 3D selects it
await page.waitForSelector('.cz-canvas.is-on', { timeout: 60000 });
await page.waitForTimeout(800);
const box = await page.locator('.cz-canvas').boundingBox();
let picked = false;
for (const [fx, fy] of [[0.5, 0.78], [0.5, 0.22], [0.2, 0.5], [0.8, 0.5]]) {
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
  await page.waitForTimeout(300);
  if ((await page.locator('.cz-strip button.is-sel').count()) === 1) {
    picked = true;
    break;
  }
}
check('tapping a bead in 3D selects it', picked);
if (shots) await page.screenshot({ path: `${shots}/e2e-final.png` });

// preset from the landing link
await page.goto(`${base}/kustom?q=low#preset=black`, { waitUntil: 'networkidle' });
await page.waitForSelector('.cz-strip button');
check('#preset=black loads the black bracelet', /Hitam/.test((await page.locator('.cz-summary').innerText()) ?? ''));

check('no page errors', errors.length === 0, errors.join(' / '));
await browser.close();
process.exit(failed ? 1 : 0);
