import { getBead, getColor } from '../data/beads';
import { presetIds, presetPrices, presets } from '../data/presets';
import type { Locale } from '../i18n/ui';
import { BEAD_GAP, EASE_CM, type Design, type DesignBead } from './types';

const sameBeads = (a: DesignBead[], b: DesignBead[]) =>
  a.length === b.length &&
  a.every((x, i) => x.b === b[i]!.b && x.c === b[i]!.c && x.ch === b[i]!.ch && x.ink === b[i]!.ink);

/** A catalog design keeps its catalog price; once edited, it costs the sum of its beads. */
export function designPrice(d: Pick<Design, 'beads'>) {
  const preset = presetIds.find((id) => sameBeads(d.beads, presets[id].beads));
  return preset ? presetPrices[preset] : d.beads.reduce((sum, b) => sum + getBead(b.b).price, 0);
}

export function formatRupiah(n: number, locale: Locale = 'id') {
  return 'Rp ' + n.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US').replace(/,/g, '.');
}

/** Total bead length along the cord in mm (without per-bead hand-rolled variation). */
export function beadsLengthMm(beads: DesignBead[]) {
  return beads.reduce((a, b) => a + getBead(b.b).length + BEAD_GAP, 0);
}

export function cordLengthMm(wristCm: number) {
  return (wristCm + EASE_CM) * 10;
}

export type FitState = 'short' | 'ok' | 'long';
export interface Fit {
  state: FitState;
  /** 0–1+ how full the cord is */
  ratio: number;
  /** mm still free (negative = over) */
  freeMm: number;
  /** roughly how many more barrels fit */
  moreBeads: number;
}

/** ±6 mm around the cord length counts as a good fit for an elastic bracelet. */
export function fitFor(d: Pick<Design, 'beads' | 'wrist'>): Fit {
  const cord = cordLengthMm(d.wrist);
  const used = beadsLengthMm(d.beads);
  const free = cord - used;
  const barrel = getBead('barrel').length + BEAD_GAP;
  return {
    state: free > 6 ? 'short' : free < -6 ? 'long' : 'ok',
    ratio: used / cord,
    freeMm: free,
    moreBeads: Math.max(0, Math.floor(free / barrel)),
  };
}

export interface SummaryLine {
  key: string;
  count: number;
  label: string;
}

/** Bead counts grouped by type + colour, in first-seen order: "12× Barel Merah Muda". */
export function summarize(d: Pick<Design, 'beads'>, locale: Locale): SummaryLine[] {
  const map = new Map<string, SummaryLine>();
  for (const b of d.beads) {
    // letters with a character are listed as the word; blank cubes count as beads
    if (b.b === 'letter' && b.ch) continue;
    const key = `${b.b}.${b.c}`;
    const line = map.get(key);
    if (line) line.count++;
    else {
      const type = b.b === 'letter' ? (locale === 'id' ? 'Kubus polos' : 'Plain cube') : getBead(b.b).name[locale];
      const color = getColor(b.b, b.c).name[locale];
      map.set(key, { key, count: 1, label: `${type} ${color}` });
    }
  }
  return [...map.values()];
}

/** The word spelled by letter beads (in order), e.g. "MIAW". */
export function wordOf(d: Pick<Design, 'beads'>) {
  return d.beads
    .filter((b) => b.b === 'letter' && b.ch)
    .map((b) => b.ch)
    .join('');
}
