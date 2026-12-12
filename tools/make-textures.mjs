// Generates the small decorative textures used by the site (paper grain,
// crayon band, crayon ring) as WebP files in public/textures/.
// Run: node tools/make-textures.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'public/textures/';
mkdirSync(OUT, { recursive: true });

// Seeded PRNG so the textures are reproducible between runs.
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Waxy grain: punches small irregular holes into whatever it is applied to,
// which is what makes a flat fill read as crayon on paper.
const waxFilter = (id, freq = 0.55) => `
  <filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix"
      values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.15" result="holes"/>
    <feComposite in="SourceGraphic" in2="holes" operator="in" result="waxed"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="warp"/>
    <feDisplacementMap in="waxed" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;

async function paperGrain() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">
    <filter id="g" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch"/>
      <!-- ink-coloured speckles whose alpha follows the noise: works over any section colour -->
      <feColorMatrix type="matrix"
        values="0 0 0 0 0.169  0 0 0 0 0.106  0 0 0 0 0.133  0.55 0 0 0 -0.22"/>
    </filter>
    <rect width="160" height="160" filter="url(#g)"/>
  </svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 40, alphaQuality: 40 }).toFile(OUT + 'paper-grain.webp');
}

// Vertical crayon band, like the green scribbled edges in the slides.
async function crayonBand() {
  const W = 120, H = 960, rnd = mulberry32(42);
  const shades = ['#adc261', '#a3b957', '#b7ca6e', '#9fb34f'];
  let strokes = '';
  for (let y = -20; y < H + 20; y += 3.2) {
    const reach = 62 + Math.sin(y / 37) * 14 + Math.sin(y / 11) * 6 + rnd() * 12;
    const x0 = -6 + rnd() * 6;
    const tilt = 10 + rnd() * 14;
    const c = shades[Math.floor(rnd() * shades.length)];
    const w = 2.2 + rnd() * 2.4;
    strokes += `<path d="M${x0.toFixed(1)} ${y.toFixed(1)} Q ${(reach / 2).toFixed(1)} ${(y - tilt / 2).toFixed(1)} ${reach.toFixed(1)} ${(y - tilt).toFixed(1)}" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" fill="none" opacity="${(0.75 + rnd() * 0.25).toFixed(2)}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>${waxFilter('wax')}</defs>
    <g filter="url(#wax)">${strokes}</g>
  </svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 60, alphaQuality: 70 }).toFile(OUT + 'crayon-band.webp');
}

// Hand-drawn crayon circle for step numbers ①②③.
async function crayonRing() {
  const S = 160, rnd = mulberry32(9);
  let loops = '';
  for (let pass = 0; pass < 2; pass++) {
    const pts = [];
    const start = rnd() * Math.PI * 2;
    for (let i = 0; i <= 46; i++) {
      const a = start + (i / 40) * Math.PI * 2; // overshoot past 360° like a quick hand-drawn circle
      const r = 60 + Math.sin(a * 3 + pass) * 3 + (rnd() - 0.5) * 2.5 - i * 0.08;
      pts.push(`${(S / 2 + Math.cos(a) * r).toFixed(1)},${(S / 2 + Math.sin(a) * r * 0.96).toFixed(1)}`);
    }
    loops += `<polyline points="${pts.join(' ')}" fill="none" stroke="#adc261" stroke-width="${pass ? 7 : 10}" stroke-linecap="round" stroke-linejoin="round" opacity="${pass ? 0.8 : 1}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
    <defs>${waxFilter('wax', 0.7)}</defs><g filter="url(#wax)">${loops}</g></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 75, alphaQuality: 85 }).toFile(OUT + 'crayon-ring.webp');
}

// Short crayon scribble used under hand-written notes and as a divider accent.
async function crayonUnderline() {
  const W = 480, H = 40, rnd = mulberry32(5);
  const pts = [];
  for (let x = 6; x <= W - 6; x += 8) pts.push(`${x},${(20 + Math.sin(x / 40) * 5 + (rnd() - 0.5) * 3).toFixed(1)}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>${waxFilter('wax', 0.8)}</defs>
    <polyline filter="url(#wax)" points="${pts.join(' ')}" fill="none" stroke="#adc261" stroke-width="9" stroke-linecap="round"/></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 75, alphaQuality: 85 }).toFile(OUT + 'crayon-underline.webp');
}

await Promise.all([paperGrain(), crayonBand(), crayonRing(), crayonUnderline()]);
console.log('textures written to', OUT);
