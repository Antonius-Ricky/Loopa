// Customizer state: the design, the selection, and undo/redo. Every edit goes through commit().
import { computed, signal } from '@preact/signals';
import { getBead, letterChars, type ShapeId } from '../data/beads';
import { BEAD_GAP, MAX_WRIST, MIN_WRIST, type Design, type DesignBead } from './types';
import { cordLengthMm, designPrice, fitFor } from './price';

const HISTORY = 100;

export const design = signal<Design>({ v: 1, seed: 1, wrist: 16, beads: [] });
export const selected = signal<number | null>(null);
const past = signal<Design[]>([]);
const future = signal<Design[]>([]);

export const canUndo = computed(() => past.value.length > 0);
export const canRedo = computed(() => future.value.length > 0);
export const price = computed(() => designPrice(design.value));
export const fit = computed(() => fitFor(design.value));

export function load(d: Design) {
  design.value = d;
  selected.value = null;
  past.value = [];
  future.value = [];
}

function commit(next: Design, sel: number | null = selected.value) {
  past.value = [...past.value.slice(-HISTORY + 1), design.value];
  future.value = [];
  design.value = next;
  selected.value = sel !== null && sel < next.beads.length ? sel : null;
}

export function undo() {
  const p = past.value;
  if (!p.length) return;
  future.value = [design.value, ...future.value];
  design.value = p[p.length - 1]!;
  past.value = p.slice(0, -1);
  if (selected.value !== null && selected.value >= design.value.beads.length) selected.value = null;
}
export function redo() {
  const f = future.value;
  if (!f.length) return;
  past.value = [...past.value, design.value];
  design.value = f[0]!;
  future.value = f.slice(1);
  if (selected.value !== null && selected.value >= design.value.beads.length) selected.value = null;
}

const withBeads = (beads: DesignBead[]): Design => ({ ...design.value, beads });

/** Room left on the cord in mm (allowing the ±6 mm "fits" tolerance). */
export function roomFor(shape: ShapeId) {
  const free = cordLengthMm(design.value.wrist) + 6 - design.value.beads.reduce((a, b) => a + getBead(b.b).length + BEAD_GAP, 0);
  return free - (getBead(shape).length + BEAD_GAP);
}

/** Returns false when the cord is full. */
export function addBead(b: DesignBead): boolean {
  if (roomFor(b.b) < 0) return false;
  const beads = [...design.value.beads];
  const at = selected.value === null ? beads.length : selected.value + 1;
  beads.splice(at, 0, b);
  commit(withBeads(beads), at);
  return true;
}

export function removeAt(i: number) {
  const beads = design.value.beads.filter((_, k) => k !== i);
  commit(withBeads(beads), beads.length ? Math.min(i, beads.length - 1) : null);
}

export function move(i: number, dir: -1 | 1) {
  const n = design.value.beads.length;
  const j = (i + dir + n) % n;
  const beads = [...design.value.beads];
  [beads[i], beads[j]] = [beads[j]!, beads[i]!];
  commit(withBeads(beads), j);
}

export function setColor(i: number, c: string) {
  commit(withBeads(design.value.beads.map((b, k) => (k === i ? { ...b, c } : b))));
}

export function setType(i: number, shape: ShapeId) {
  const def = getBead(shape);
  commit(
    withBeads(
      design.value.beads.map((b, k) => {
        if (k !== i) return b;
        const c = def.colors.some((x) => x.id === b.c) ? b.c : def.colors[0]!.id;
        const next: DesignBead = { b: shape, c };
        if (shape === 'letter') {
          next.ch = 'A';
          next.ink = 'ink';
        }
        return next;
      }),
    ),
  );
}

export function patchLetter(i: number, patch: Partial<Pick<DesignBead, 'ch' | 'ink' | 'c'>>) {
  commit(withBeads(design.value.beads.map((b, k) => (k === i ? { ...b, ...patch } : b))));
}

export function colorAllOfType(shape: ShapeId, c: string) {
  commit(withBeads(design.value.beads.map((b) => (b.b === shape ? { ...b, c } : b))));
}

export function setWrist(cm: number) {
  const w = Math.round(Math.min(MAX_WRIST, Math.max(MIN_WRIST, cm)) * 2) / 2;
  if (w !== design.value.wrist) commit({ ...design.value, wrist: w });
}

/** Removes beads from the end until the bracelet fits the cord again. */
export function trimToFit() {
  const beads = [...design.value.beads];
  const cord = cordLengthMm(design.value.wrist) + 6;
  let used = beads.reduce((a, b) => a + getBead(b.b).length + BEAD_GAP, 0);
  while (beads.length && used > cord) used -= getBead(beads.pop()!.b).length + BEAD_GAP;
  commit(withBeads(beads), null);
}

export function clearAll() {
  commit(withBeads([]), null);
}

export function replaceDesign(d: Design) {
  commit(d, null);
}

// ---------- name / word ----------

export function normalizeWord(input: string) {
  const up = input
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, ''); // é → E
  const kept = [...up].filter((ch) => letterChars.includes(ch) || ch === ' ');
  const dropped = [...up].filter((ch) => !letterChars.includes(ch) && ch !== ' ');
  return { word: kept.join('').replace(/\s+/g, ''), dropped: [...new Set(dropped)] };
}

export const wordOnBracelet = computed(() =>
  design.value.beads
    .filter((b) => b.w && b.b === 'letter')
    .map((b) => b.ch)
    .join(''),
);

/** Max letters that fit: what is free on the cord now plus what an existing word uses. */
export function maxLetters(spacers: boolean) {
  const letter = getBead('letter').length + BEAD_GAP;
  const spacer = getBead('spacer').length + BEAD_GAP;
  const beads = design.value.beads;
  const cord = cordLengthMm(design.value.wrist) + 6;
  const nonWord = beads.filter((b) => !b.w).reduce((a, b) => a + getBead(b.b).length + BEAD_GAP, 0);
  // the name tool may swap out paper beads near the front to make room; keep at least half the cord
  const budget = Math.max(cord - nonWord, 0) + cord * 0.35;
  return Math.max(0, Math.min(14, Math.floor((budget - (spacers ? 2 * spacer : 0)) / letter)));
}

/**
 * Puts the word at the front of the bracelet (the middle of the bead order), optionally between
 * two spacers. Replaces a previous word. If the bracelet is then too long, paper beads next to
 * the word are taken out so it still fits the wrist.
 */
export function setWord(word: string, opts: { cube: string; ink: string; spacers: boolean }) {
  const kept = design.value.beads.filter((b) => !b.w);
  if (!word) {
    commit(withBeads(kept), null);
    return;
  }
  const group: DesignBead[] = [...word].map((ch) => ({ b: 'letter' as const, c: opts.cube, ch, ink: opts.ink, w: 1 as const }));
  if (opts.spacers) {
    group.unshift({ b: 'spacer', c: 'gold', w: 1 });
    group.push({ b: 'spacer', c: 'gold', w: 1 });
  }
  const at = Math.round(kept.length / 2);
  const beads = [...kept.slice(0, at), ...group, ...kept.slice(at)];

  const cord = cordLengthMm(design.value.wrist) + 6;
  const len = (bs: DesignBead[]) => bs.reduce((a, b) => a + getBead(b.b).length + BEAD_GAP, 0);
  let left = at - 1;
  let right = at + group.length;
  let side = 0;
  while (len(beads) > cord && (left >= 0 || right < beads.length)) {
    const i = side++ % 2 === 0 ? left : right;
    if (i >= 0 && i < beads.length && getBead(beads[i]!.b).category === 'paper') {
      beads.splice(i, 1);
      if (i < at) {
        left--;
        right--;
      }
    } else if (i === left) left--;
    else right++;
    if (left < 0 && right >= beads.length) break;
  }
  const start = beads.findIndex((b) => b.w);
  commit(withBeads(beads), start >= 0 ? start + (opts.spacers ? 1 : 0) : null);
}
