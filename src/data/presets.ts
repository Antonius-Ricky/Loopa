// The four real Loopa bracelets, bead by bead, read from the product photos
// (clockwise from the top). Approximate: Loopa will confirm the exact order.
// The 3D layout threads beads counter-clockwise, so each list is reversed on export
// to keep every bead where it is in the photo.
import type { Design, DesignBead } from '../design/types';

const B = (c: string): DesignBead => ({ b: 'barrel', c });
const L = (c: string): DesignBead => ({ b: 'barrel-long', c });
const R = (c: string): DesignBead => ({ b: 'round', c });
const X: DesignBead = { b: 'crystal', c: 'clear' };
const XR: DesignBead = { b: 'crystal-round', c: 'clear' };
const rep = (n: number, f: () => DesignBead) => Array.from({ length: n }, f);

const pink: Design = {
  v: 1,
  seed: 1201,
  wrist: 16,
  beads: [
    ...rep(2, () => B('pink')),
    R('pink-light'),
    ...rep(3, () => B('pink')),
    XR,
    { b: 'heart', c: 'peach' },
    ...rep(3, () => B('pink')),
    X,
    ...rep(2, () => B('pink')),
    { b: 'letter', c: 'pink' },
    ...rep(2, () => B('pink')),
    X,
    ...rep(3, () => B('pink')),
    { b: 'heart', c: 'peach' },
    { b: 'heart', c: 'clear' },
    X,
    ...rep(3, () => B('pink')),
    XR,
    B('pink'),
  ],
};

const yellow: Design = {
  v: 1,
  seed: 2207,
  wrist: 16,
  beads: [
    B('yellow-cream'),
    B('yellow'),
    { b: 'flower-small', c: 'clear' },
    { b: 'flower-small', c: 'clear' },
    B('yellow'),
    B('yellow-cream'),
    B('yellow'),
    { b: 'flower-small', c: 'clear' },
    { b: 'flower-small', c: 'clear' },
    B('yellow-cream'),
    B('yellow'),
    B('yellow-cream'),
    B('yellow'),
    { b: 'heart-big', c: 'yellow' },
    B('yellow'),
    B('yellow-cream'),
    B('yellow'),
    XR,
    B('yellow-cream'),
    B('yellow'),
    X,
    B('yellow-cream'),
    B('cream'),
    B('yellow-cream'),
    B('yellow'),
    X,
    B('cream'),
    B('yellow-cream'),
  ],
};

const black: Design = {
  v: 1,
  seed: 3301,
  wrist: 16,
  beads: [
    { b: 'leaf', c: 'green' },
    ...rep(3, () => B('black')),
    { b: 'flower', c: 'purple' },
    ...rep(4, () => R('black')),
    X,
    ...rep(3, () => B('black')),
    X,
    XR,
    ...rep(5, () => B('black')),
    X,
    B('black'),
    { b: 'flower', c: 'orange' },
    ...rep(3, () => B('black')),
  ],
};

const green: Design = {
  v: 1,
  seed: 4409,
  wrist: 16,
  beads: [
    L('green'),
    R('black'),
    L('green'),
    L('green'),
    R('black'),
    L('green'),
    R('black'),
    L('green'),
    R('black'),
    L('green'),
    X,
    L('green'),
    R('black'),
    L('green'),
    R('black'),
    L('green'),
    L('green'),
    R('black'),
    L('green'),
    R('black'),
    L('green'),
  ],
};

const ccw = (d: Design): Design => ({ ...d, beads: [...d.beads].reverse() });
export const presets = { pink: ccw(pink), yellow: ccw(yellow), black: ccw(black), green: ccw(green) } as const;
export type PresetId = keyof typeof presets;
export const presetIds = Object.keys(presets) as PresetId[];

/** Fixed catalog prices in Rupiah. They apply while a design's beads are unchanged. */
export const presetPrices: Record<PresetId, number> = { pink: 20000, yellow: 17000, black: 17000, green: 15000 };
