// A complete bracelet in a viewer: instanced beads + elastic cord. Rebuilt on change.
import {
  CatmullRomCurve3,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  TubeGeometry,
  type Material,
} from 'three';
import { letterChars } from '../data/beads';
import type { Design } from '../design/types';
import { buildBeadMeshes, type BeadMeshes } from './instancing';
import { layoutDesign, type Layout } from './layout';
import { createLetterAtlas, createMaterials, type MaterialRole } from './materials';
import type { Viewer } from './viewer';

export interface SetDesignOptions {
  cordLength?: number;
  selected?: Set<number>;
}

export class Bracelet {
  readonly group = new Group();
  layout: Layout | null = null;
  private meshes: BeadMeshes | null = null;
  private cord: Mesh | null = null;
  private materials: Record<MaterialRole, Material>;
  private cordMaterial = new MeshPhysicalMaterial({
    color: 0xf2ece6,
    roughness: 0.35,
    transmission: 0,
    transparent: true,
    opacity: 0.85,
  });

  constructor(private viewer: Viewer) {
    this.materials = createMaterials(viewer.quality, createLetterAtlas(letterChars));
    viewer.root.add(this.group);
  }

  get lookup() {
    return this.meshes?.lookup ?? new Map();
  }

  setDesign(design: Design, opts: SetDesignOptions = {}) {
    this.meshes?.dispose();
    this.cord?.geometry.dispose();
    this.group.clear();

    const layout = layoutDesign(design, opts.cordLength, opts.selected);
    this.layout = layout;
    this.meshes = buildBeadMeshes(layout.beads, this.materials, this.viewer.quality);
    this.group.add(this.meshes.group);

    const curve = new CatmullRomCurve3(layout.cordPoints, true);
    const tube = new TubeGeometry(curve, layout.cordPoints.length, 0.55, 6, true);
    this.cord = new Mesh(tube, this.cordMaterial);
    this.group.add(this.cord);
    this.viewer.invalidate();
    return layout;
  }

  /** Compile all shader programs up front (async where supported) to avoid a hitch later. */
  async warmUp() {
    const r = this.viewer.renderer as unknown as { compileAsync?: (s: unknown, c: unknown) => Promise<void> };
    if (r.compileAsync) await r.compileAsync(this.viewer.scene, this.viewer.camera);
  }

  dispose() {
    this.meshes?.dispose();
    this.cord?.geometry.dispose();
    this.cordMaterial.dispose();
    Object.values(this.materials).forEach((m) => m.dispose());
    this.group.removeFromParent();
  }
}
