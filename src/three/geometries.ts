// Procedural bead geometry. Units are millimetres.
// Local axes for every bead: X = along the cord (the hole axis), Y = radially outward
// in the bracelet plane, Z = up out of the bracelet plane (flat charms face +Z).
import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  RingGeometry,
  Shape,
  SphereGeometry,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ShapeId } from '../data/beads';

const HOLE = 1.3;
const TAU = Math.PI * 2;

/** Prepare a part for merging: non-indexed, tagged with a `part` id. */
function tag(g: BufferGeometry, part: 0 | 1 | 2): BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.getAttribute('position').count;
  ng.setAttribute('part', new Float32BufferAttribute(new Float32Array(n).fill(part), 1));
  if (!ng.getAttribute('uv')) ng.setAttribute('uv', new Float32BufferAttribute(new Float32Array(n * 2), 2));
  return ng;
}

/** Flip a geometry inside-out (used for hole walls seen from inside). */
function inward(g: BufferGeometry): BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  const pos = ng.getAttribute('position');
  const nor = ng.getAttribute('normal');
  for (let i = 0; i < pos.count; i += 3) {
    for (const a of [pos, nor]) {
      const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
  for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
  return ng;
}

/** Lathe geometries revolve around Y; beads need their axis on X. */
function axisToX(g: BufferGeometry) {
  g.rotateZ(-Math.PI / 2);
  return g;
}

function hole(length: number, segs: number, r = HOLE) {
  const g = new CylinderGeometry(r, r, length, segs, 1, true);
  return axisToX(inward(g));
}

function endCaps(length: number, rOuter: number, segs: number, rInner = HOLE) {
  const a = new RingGeometry(rInner, rOuter, segs, 1);
  a.rotateY(Math.PI / 2).translate(length / 2, 0, 0); // faces +X
  const b = new RingGeometry(rInner, rOuter, segs, 1);
  b.rotateY(-Math.PI / 2).translate(-length / 2, 0, 0); // faces -X
  return [a, b];
}

/** Barrel: slightly bulged cylinder with filleted edges, flat rolled ends, real hole. */
function barrel(length: number, diameter: number, segs: number) {
  const R = diameter / 2;
  const f = Math.min(1.1, length * 0.16);
  const h = length / 2;
  const pts: Vector2[] = [];
  // fillet at the -X end
  for (let i = 0; i <= 3; i++) {
    const t = (i / 3) * (Math.PI / 2);
    pts.push(new Vector2(R - f + Math.sin(t) * f, -h + f - Math.cos(t) * f));
  }
  // bulged side
  for (let i = 1; i < 3; i++) {
    const y = -h + f + ((length - 2 * f) * i) / 3;
    const k = 1 - Math.pow(y / h, 2);
    pts.push(new Vector2(R * (1 + 0.035 * k), y));
  }
  for (let i = 0; i <= 3; i++) {
    const t = (i / 3) * (Math.PI / 2);
    pts.push(new Vector2(R - f + Math.cos(t) * f, h - f + Math.sin(t) * f));
  }
  const side = axisToX(new LatheGeometry(pts, segs));
  const caps = endCaps(length, R - f, segs);
  return mergeGeometries([tag(side, 0), ...caps.map((c) => tag(c, 0)), tag(hole(length, segs), 2)])!;
}

/** Round bead: slightly flattened sphere with small flats where the hole exits. */
function round(length: number, diameter: number, segs: number) {
  const R = diameter / 2;
  const h = length / 2;
  const flatR = HOLE + 0.7;
  const t0 = Math.asin(flatR / R);
  const pts: Vector2[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((Math.PI - 2 * t0) * i) / steps;
    pts.push(new Vector2(Math.sin(t) * R, -Math.cos(t) * h));
  }
  const side = axisToX(new LatheGeometry(pts, segs));
  const endX = Math.cos(t0) * h;
  const caps = endCaps(endX * 2, flatR, segs);
  return mergeGeometries([tag(side, 0), ...caps.map((c) => tag(c, 0)), tag(hole(endX * 2, segs), 2)])!;
}

/** Faceted rondelle crystal: flat-shaded bicone with a table on each side. */
function crystal(length: number, diameter: number) {
  const R = diameter / 2;
  const h = length / 2;
  const pts = [
    new Vector2(HOLE, -h),
    new Vector2(R * 0.6, -h),
    new Vector2(R, -h * 0.15),
    new Vector2(R, h * 0.15),
    new Vector2(R * 0.6, h),
    new Vector2(HOLE, h),
  ];
  const body = axisToX(new LatheGeometry(pts, 12)).toNonIndexed();
  body.computeVertexNormals(); // non-indexed → flat facets
  return mergeGeometries([tag(body, 0), tag(hole(length, 10, HOLE * 0.8), 2)])!;
}

function crystalRound(diameter: number) {
  const g = new IcosahedronGeometry(diameter / 2, 1).toNonIndexed();
  g.computeVertexNormals();
  g.scale(0.94, 1, 1);
  return mergeGeometries([tag(g, 0), tag(hole(diameter * 0.9, 10, HOLE * 0.8), 2)])!;
}

/** Extrude a flat outline into a puffy charm, centred, facing +Z. */
function puffy(shape: Shape, thickness: number, bevel: number, curveSegments = 14, bevelSegments = 5) {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(0.2, thickness - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments,
    curveSegments,
  });
  g.center();
  return g;
}

function fitWidth(g: BufferGeometry, width: number, length: number) {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const sx = length / (b.max.x - b.min.x);
  const sy = width / (b.max.y - b.min.y);
  g.scale(sx, sy, 1);
  return g;
}

function heartShape() {
  // lobes toward +Y (outward), point toward -Y (inward)
  const s = new Shape();
  s.moveTo(0, -5);
  s.bezierCurveTo(-1.5, -3.6, -5.6, -1.2, -5.6, 1.6);
  s.bezierCurveTo(-5.6, 4.2, -3.6, 5.4, -2.4, 5.4);
  s.bezierCurveTo(-1.2, 5.4, -0.3, 4.6, 0, 3.6);
  s.bezierCurveTo(0.3, 4.6, 1.2, 5.4, 2.4, 5.4);
  s.bezierCurveTo(3.6, 5.4, 5.6, 4.2, 5.6, 1.6);
  s.bezierCurveTo(5.6, -1.2, 1.5, -3.6, 0, -5);
  return s;
}

function heart(length: number, width: number, thick: number) {
  const g = fitWidth(puffy(heartShape(), thick, thick * 0.42, 10, 4), width, length);
  return mergeGeometries([tag(g, 0)])!;
}

function petalShape(petals: number, inner: number, outer: number, steps = 60) {
  const s = new Shape();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU + Math.PI / 2;
    const k = Math.pow(Math.abs(Math.cos((a * petals) / 2)), 0.7);
    const r = inner + (outer - inner) * k;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

function flower(size: number, thick: number) {
  const petals = puffy(petalShape(5, size * 0.2, size / 2), thick, thick * 0.4, 1, 3);
  const centre = new SphereGeometry(size * 0.17, 12, 5, 0, TAU, 0, Math.PI / 2);
  centre.rotateX(Math.PI / 2).scale(1, 1, 0.55).translate(0, 0, thick / 2 - 0.15);
  return mergeGeometries([tag(petals, 0), tag(centre, 1)])!;
}

function star(size: number, thick: number) {
  const s = new Shape();
  const pts: Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * TAU;
    const r = i % 2 === 0 ? size / 2 : size * 0.24;
    pts.push(new Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  // rounded tips: quadratic curves through midpoints
  const mid = (a: Vector2, b: Vector2) => new Vector2((a.x + b.x) / 2, (a.y + b.y) / 2);
  const start = mid(pts[9]!, pts[0]!);
  s.moveTo(start.x, start.y);
  for (let i = 0; i < 10; i++) {
    const p = pts[i]!;
    const m = mid(p, pts[(i + 1) % 10]!);
    s.quadraticCurveTo(p.x, p.y, m.x, m.y);
  }
  return mergeGeometries([tag(puffy(s, thick, thick * 0.4, 6, 4), 0)])!;
}

function leaf(length: number, width: number, thick: number) {
  const s = new Shape();
  const L = length / 2;
  const W = width / 2;
  s.moveTo(-L, 0);
  s.bezierCurveTo(-L * 0.5, W * 1.25, L * 0.45, W * 1.05, L, 0);
  s.bezierCurveTo(L * 0.45, -W * 1.05, -L * 0.5, -W * 1.25, -L, 0);
  const g = puffy(s, thick, thick * 0.38, 12, 3);
  // centre vein: a shallow crease along X on the top face
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > 0) pos.setZ(i, z - 0.45 * Math.exp(-Math.pow(pos.getY(i) / 0.45, 2)) * (1 - Math.abs(pos.getX(i)) / L));
  }
  g.computeVertexNormals();
  return mergeGeometries([tag(g, 0)])!;
}

/** Coquette bow: two loops, a knot and two tails. */
function bow(length: number, width: number, thick: number) {
  const loop = (dir: 1 | -1) => {
    const s = new Shape();
    s.moveTo(0, 0.4);
    s.bezierCurveTo(dir * 2.5, 3.6, dir * 7.4, 4.2, dir * 7.6, 1.2);
    s.bezierCurveTo(dir * 7.8, -1.6, dir * 3.2, -1.8, 0, -0.6);
    s.lineTo(0, 0.4);
    return puffy(s, thick, thick * 0.4, 10, 3);
  };
  const tail = (dir: 1 | -1) => {
    const s = new Shape();
    s.moveTo(dir * 0.6, -0.4);
    s.lineTo(dir * 3.4, -5.6);
    s.lineTo(dir * 2.3, -4.7);
    s.lineTo(dir * 1.6, -6.2);
    s.lineTo(dir * -0.6, -0.9);
    s.lineTo(dir * 0.6, -0.4);
    const g = puffy(s, thick * 0.7, thick * 0.25, 2, 3);
    g.translate(0, 0, -thick * 0.15);
    return g;
  };
  const knot = new RoundedBoxGeometry(2.6, 2.4, thick * 1.15, 3, 0.9);
  knot.translate(0, 0, 0.1);
  const l = loop(-1);
  l.translate(-3.8, 0.7, 0);
  const r = loop(1);
  r.translate(3.8, 0.7, 0);
  const g = mergeGeometries([tag(l, 0), tag(r, 0), tag(tail(-1), 0), tag(tail(1), 0), tag(knot, 0)])!;
  return fitWidth(g, width, length);
}

function letterCube(size: number) {
  const g = new RoundedBoxGeometry(size, size, size, 2, size * 0.14);
  return mergeGeometries([tag(g, 0), tag(hole(size, 10, 0.9), 2)])!;
}

function spacer(length: number, diameter: number, segs: number) {
  const R = diameter / 2;
  const h = length / 2;
  const pts: Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = -Math.PI / 2 + (i / 10) * Math.PI;
    pts.push(new Vector2(R - h + Math.cos(t) * h, Math.sin(t) * h));
  }
  pts.unshift(new Vector2(0.9, -h));
  pts.push(new Vector2(0.9, h));
  return mergeGeometries([tag(axisToX(new LatheGeometry(pts, segs)), 0), tag(hole(length, segs, 0.9), 2)])!;
}

const cache = new Map<string, BufferGeometry>();

export function beadGeometry(shape: ShapeId, length: number, width: number, segs: number): BufferGeometry {
  const key = `${shape}-${segs}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let g: BufferGeometry;
  switch (shape) {
    case 'barrel':
    case 'barrel-long':
      g = barrel(length, width, segs);
      break;
    case 'round':
      g = round(length, width, segs);
      break;
    case 'crystal':
      g = crystal(length, width);
      break;
    case 'crystal-round':
      g = crystalRound(width);
      break;
    case 'flower-small':
      g = flower(width, 3.4);
      break;
    case 'heart':
      g = heart(length, width, 4.6);
      break;
    case 'heart-big':
      g = heart(length, width, 8.5);
      break;
    case 'flower':
      g = flower(width, 4.2);
      break;
    case 'leaf':
      g = leaf(length, width, 3.6);
      break;
    case 'star':
      g = star(width, 4.2);
      break;
    case 'bow':
      g = bow(length, width, 3.4);
      break;
    case 'letter':
      g = letterCube(width);
      break;
    case 'spacer':
      g = spacer(length, width, segs);
      break;
  }
  g.computeBoundingSphere();
  cache.set(key, g);
  return g;
}
