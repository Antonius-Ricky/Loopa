// Threads a design onto a loop: beads placed by cumulative arc length,
// with small seeded irregularities so it looks hand-strung, not CAD-perfect.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { getBead } from '../data/beads';
import { BEAD_GAP, type Design } from '../design/types';
import { mulberry32, beadSeed } from './rng';
import type { PlacedBead } from './instancing';

export interface Layout {
  beads: PlacedBead[];
  /** loop radius, mm */
  radius: number;
  /** total bead length along the cord, mm */
  beadsLength: number;
  /** circle points for drawing the cord (closed loop) */
  cordPoints: Vector3[];
}

const Z = new Vector3(0, 0, 1);

/**
 * @param cordLength optional cord length in mm. When set, the loop is at least this
 *   big and the unfilled part of the cord stays visible (customizer). Otherwise the
 *   loop is exactly as long as the beads (a finished bracelet).
 */
export function layoutDesign(design: Design, cordLength?: number, selected?: Set<number>): Layout {
  const rnd = mulberry32(design.seed);
  const lengths = design.beads.map((d) => {
    const def = getBead(d.b);
    const vary = def.category === 'paper' ? 1 + (rnd() - 0.5) * 0.12 : 1;
    return def.length * vary;
  });
  const beadsLength = lengths.reduce((a, l) => a + l + BEAD_GAP, 0);
  const total = Math.max(beadsLength, cordLength ?? 0, 30);
  const radius = total / (2 * Math.PI);
  // slight oval, like a real bracelet lying on a card
  const ex = 1 + (rnd() - 0.5) * 0.05;
  const ey = 1 / ex;

  const beads: PlacedBead[] = [];
  let s = 0;
  design.beads.forEach((d, i) => {
    const def = getBead(d.b);
    const len = lengths[i]!;
    const mid = s + len / 2;
    s += len + BEAD_GAP;
    // Counter-clockwise from 12 o'clock as seen from +Z, so along the front of the loop
    // (the bottom, nearest the viewer) beads run left to right and a name reads correctly.
    const th = Math.PI / 2 + mid / radius;
    const r = rnd();
    const jitterR = (r - 0.5) * 0.5;
    const pos = new Vector3(Math.cos(th) * (radius + jitterR) * ex, Math.sin(th) * (radius + jitterR) * ey, (rnd() - 0.5) * 0.5);
    const tangent = new Vector3(-Math.sin(th) * ex, Math.cos(th) * ey, 0).normalize();
    const inward = new Vector3().crossVectors(Z, tangent); // tangent × inward = +Z (right-handed)
    const outward = inward.clone().negate();
    // Letters: +Y (top of the glyph) points to the centre, so it is upright at the front.
    // Charms: turned half a turn so hearts/bows keep their top pointing outward.
    const basis = new Matrix4().makeBasis(tangent, inward, Z);
    const q = new Quaternion().setFromRotationMatrix(basis);
    if (def.category === 'charm' || d.b === 'flower-small') q.multiply(new Quaternion().setFromAxisAngle(Z, Math.PI));

    const isPaper = def.category === 'paper';
    // paper beads roll freely around the cord; charms lie roughly flat
    const twist = isPaper ? (rnd() - 0.5) * 1.2 : (rnd() - 0.5) * 0.12;
    const tilt = (rnd() - 0.5) * (isPaper ? 0.08 : 0.05);
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), twist));
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tilt));

    // the selected bead lifts out of the loop a little so it is easy to spot
    if (selected?.has(i)) {
      pos.addScaledVector(outward, 1.6);
      pos.z += 1.4;
    }

    const lenScale = len / def.length;
    const wScale = isPaper ? 1 + (rnd() - 0.5) * 0.07 : 1;
    const oval = isPaper ? 1 + (rnd() - 0.5) * 0.06 : 1;
    const matrix = new Matrix4().compose(pos, q, new Vector3(lenScale, wScale, wScale * oval));

    beads.push({
      shape: d.b,
      colorId: d.c,
      matrix,
      seed: beadSeed(design.seed, i),
      char: d.ch,
      inkId: d.ink,
      selected: selected?.has(i),
    });
  });

  const cordPoints: Vector3[] = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    cordPoints.push(new Vector3(Math.cos(th) * radius * ex, Math.sin(th) * radius * ey, 0));
  }
  return { beads, radius, beadsLength, cordPoints };
}
