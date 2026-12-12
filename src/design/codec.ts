// Compact, versioned design encoding for URLs (#d=...).
// Format v1:  1~<seed>~<wrist×10>~<tokens>
//   token = <shape idx base36><colour idx base36>[<char><ink idx>][!]  ("!" = name-tool bead)
//   repeated identical tokens are run-length encoded as token*N
// Bead/colour order in data/beads.ts must only ever be appended to, never reordered.
import { beadTypes, letterInks, type ShapeId } from '../data/beads';
import { MAX_WRIST, MIN_WRIST, type Design, type DesignBead } from './types';

const b36 = (n: number) => n.toString(36);

function tokenOf(b: DesignBead): string {
  const si = beadTypes.findIndex((t) => t.id === b.b);
  const ci = Math.max(0, beadTypes[si]!.colors.findIndex((c) => c.id === b.c));
  let t = b36(si) + b36(ci);
  if (b.b === 'letter' && b.ch) t += b.ch + b36(Math.max(0, letterInks.findIndex((i) => i.id === (b.ink ?? 'ink'))));
  if (b.w) t += '!';
  return t;
}

export function encodeDesign(d: Design): string {
  const tokens: string[] = [];
  let prev = '';
  let run = 0;
  const flush = () => {
    if (prev) tokens.push(run > 1 ? `${prev}*${run}` : prev);
  };
  for (const b of d.beads) {
    const t = tokenOf(b);
    if (t === prev) run++;
    else {
      flush();
      prev = t;
      run = 1;
    }
  }
  flush();
  return encodeURIComponent(`1~${d.seed}~${Math.round(d.wrist * 10)}~${tokens.join('.')}`);
}

export function decodeDesign(raw: string): Design | null {
  try {
    const s = decodeURIComponent(raw);
    const [v, seed, wrist, body = ''] = s.split('~');
    if (v !== '1') return null;
    const beads: DesignBead[] = [];
    for (const part of body ? body.split('.') : []) {
      const [tok, n] = part.split('*');
      if (!tok || tok.length < 2) continue;
      const type = beadTypes[parseInt(tok[0]!, 36)];
      if (!type) continue;
      const color = type.colors[parseInt(tok[1]!, 36)] ?? type.colors[0]!;
      const bead: DesignBead = { b: type.id as ShapeId, c: color.id };
      let rest = [...tok.slice(2)];
      if (rest[rest.length - 1] === '!') {
        bead.w = 1;
        rest = rest.slice(0, -1);
      }
      if (type.id === 'letter' && rest.length >= 2) {
        bead.ch = rest[0];
        bead.ink = letterInks[parseInt(rest[1]!, 36)]?.id ?? 'ink';
      }
      const count = Math.min(Math.max(1, Number(n) || 1), 120);
      for (let i = 0; i < count; i++) beads.push({ ...bead });
    }
    const w = Number(wrist) / 10;
    return {
      v: 1,
      seed: Number(seed) || 1,
      wrist: Math.min(MAX_WRIST, Math.max(MIN_WRIST, Number.isFinite(w) ? w : 16)),
      beads: beads.slice(0, 120),
    };
  } catch {
    return null;
  }
}
