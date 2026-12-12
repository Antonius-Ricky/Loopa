import type { ShapeId } from '../data/beads';

/** One bead on the cord. Keys are short because designs travel in URLs. */
export interface DesignBead {
  /** bead type */
  b: ShapeId;
  /** colour id (from that bead type's colour list) */
  c: string;
  /** letter beads: the character (empty = plain cube) */
  ch?: string;
  /** letter beads: ink colour id */
  ink?: string;
  /** 1 = placed by the name tool (letters and their spacers), so the word can be replaced */
  w?: 1;
}

export interface Design {
  v: 1;
  /** drives marbling and hand-rolled variation, so a design always looks the same */
  seed: number;
  /** wrist circumference in cm */
  wrist: number;
  /** beads in order around the cord, clockwise from the top */
  beads: DesignBead[];
}

/** Elastic needs a little ease over the wrist size. */
export const EASE_CM = 1.5;
export const MIN_WRIST = 12;
export const MAX_WRIST = 22;
/** gap between beads along the cord, mm */
export const BEAD_GAP = 0.3;
