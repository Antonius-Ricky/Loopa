// Turns a list of placed beads into a few InstancedMeshes (one per shape × material).
import {
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  type Matrix4,
} from 'three';
import { getBead, getColor, letterChars, letterInks, type ShapeId } from '../data/beads';
import { beadGeometry } from './geometries';
import type { MaterialRole } from './materials';
import type { Quality } from './quality';

export interface PlacedBead {
  shape: ShapeId;
  colorId: string;
  matrix: Matrix4;
  /** 0–1, drives marbling pattern and hand-rolled shape variation */
  seed: number;
  char?: string;
  inkId?: string;
  selected?: boolean;
}

export interface BeadMeshes {
  group: Group;
  /** For picking: mesh → index into the bead list for each instance. */
  lookup: Map<InstancedMesh, number[]>;
  dispose(): void;
}

const tmp = new Color();
function linear(hex: string | undefined, fallback = '#ffffff') {
  tmp.setStyle(hex ?? fallback);
  return [tmp.r, tmp.g, tmp.b] as const;
}

/** A geometry that shares the cached bead attributes but carries its own instance attributes. */
function shareGeometry(src: BufferGeometry) {
  const g = new BufferGeometry();
  for (const [name, attr] of Object.entries(src.attributes)) g.setAttribute(name, attr);
  g.boundingSphere = src.boundingSphere;
  return g;
}

export function buildBeadMeshes(
  beads: PlacedBead[],
  materials: Record<MaterialRole, Material>,
  q: Quality,
): BeadMeshes {
  const group = new Group();
  const lookup = new Map<InstancedMesh, number[]>();
  const owned: BufferGeometry[] = [];

  const groups = new Map<string, number[]>();
  beads.forEach((b, i) => {
    const role = getColor(b.shape, b.colorId).material;
    const key = `${b.shape}|${role}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(i);
  });

  for (const [key, idx] of groups) {
    const [shape, role] = key.split('|') as [ShapeId, MaterialRole];
    const def = getBead(shape);
    const src = beadGeometry(shape, def.length, def.width, q.segments);
    const n = idx.length;
    const colA = new Float32Array(n * 3);
    const colB = new Float32Array(n * 3);
    const accent = new Float32Array(n * 3);
    const params = new Float32Array(n * 4);

    idx.forEach((bi, k) => {
      const b = beads[bi]!;
      const c = getColor(shape, b.colorId);
      colA.set(linear(c.base), k * 3);
      colB.set(linear(c.vein ?? c.base), k * 3);
      let acc = c.accent;
      if (shape === 'letter' && b.inkId) acc = letterInks.find((i) => i.id === b.inkId)?.base ?? acc;
      accent.set(linear(acc ?? c.base), k * 3);
      const glyph = b.char ? letterChars.indexOf(b.char) : -1;
      params.set([b.seed, c.marble ?? c.tint ?? 0, b.selected ? 1 : 0, glyph], k * 4);
    });

    const passes: MaterialRole[] =
      role === 'glass' ? (q.glassBackPass ? ['glass-back', 'glass'] : ['glass']) : [role];

    passes.forEach((pass, p) => {
      const g = shareGeometry(src);
      g.setAttribute('iColorA', new InstancedBufferAttribute(colA, 3));
      g.setAttribute('iColorB', new InstancedBufferAttribute(colB, 3));
      g.setAttribute('iAccent', new InstancedBufferAttribute(accent, 3));
      g.setAttribute('iParams', new InstancedBufferAttribute(params, 4));
      owned.push(g);
      const mesh = new InstancedMesh(g, materials[pass], n);
      idx.forEach((bi, k) => mesh.setMatrixAt(k, beads[bi]!.matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.renderOrder = pass === 'glass-back' ? 1 : pass === 'glass' ? 2 : 0;
      mesh.frustumCulled = false;
      group.add(mesh);
      // only the front glass pass (or the single opaque pass) is pickable
      if (p === passes.length - 1) lookup.set(mesh, idx);
    });
  }

  return {
    group,
    lookup,
    dispose() {
      owned.forEach((g) => {
        // Shared attributes belong to the geometry cache: detach them first so dispose()
        // frees only this mesh's instance buffers.
        for (const name of Object.keys(g.attributes)) if (!name.startsWith('i')) g.deleteAttribute(name);
        g.dispose();
      });
      group.clear();
    },
  };
}
