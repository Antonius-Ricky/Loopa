/** Small seeded PRNG (mulberry32). Same seed → same bracelet everywhere. */
export function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable per-bead seed in 0–1 from a design seed and bead index. */
export function beadSeed(designSeed: number, index: number) {
  const r = mulberry32(designSeed * 7919 + index * 104729);
  r();
  return r();
}
