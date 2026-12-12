import {
  BackSide,
  CanvasTexture,
  FrontSide,
  LinearFilter,
  MeshPhysicalMaterial,
  NoColorSpace,
  type Material,
  type Texture,
} from 'three';
import { fragmentColor, fragmentEmissive, fragmentGlass, noiseGLSL, vertexMain, vertexPars } from './shaders';
import type { MaterialKind } from '../data/beads';
import type { Quality } from './quality';

export type MaterialRole = MaterialKind | 'glass-back';

interface PatchOptions {
  defines: Record<string, string | number | boolean>;
  uniforms?: Record<string, { value: unknown }>;
  extraPars?: string;
}

/** Inject the shared Loopa shader code into a physical material. */
function patch(mat: MeshPhysicalMaterial, key: string, opts: PatchOptions) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, opts.uniforms ?? {});
    const defs = Object.entries(opts.defines)
      .map(([k, v]) => `#define ${k}${v === true ? '' : ' ' + v}`)
      .join('\n');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${defs}\n${noiseGLSL}\n${vertexPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertexMain}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${defs}\n${noiseGLSL}\n${opts.extraPars ?? ''}\nvarying vec3 vColA;\nvarying vec3 vColB;\nvarying vec3 vAccent;\nvarying vec4 vParams;\nvarying vec3 vObjPos;\nvarying vec3 vObjNormal;\nvarying float vPart;`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${fragmentColor}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fragmentGlass}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${fragmentEmissive}`);
  };
  // different define sets must compile to different programs
  mat.customProgramCacheKey = () => key;
}

/** Letter atlas: 8×8 grid of glyphs drawn at runtime (no download). */
export function createLetterAtlas(chars: string): Texture {
  const size = 512;
  const cell = size / 8;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${cell * 0.72}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`;
  [...chars].forEach((ch, i) => {
    const x = (i % 8) * cell + cell / 2;
    const y = Math.floor(i / 8) * cell + cell / 2 + cell * 0.04;
    ctx.fillText(ch, x, y);
  });
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = NoColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function createMaterials(q: Quality, letterAtlas: Texture): Record<MaterialRole, Material> {
  const octaves = q.tier === 'low' ? 2 : 4;

  const resin = new MeshPhysicalMaterial({
    roughness: 0.5,
    clearcoat: q.clearcoat ? 1 : 0,
    clearcoatRoughness: 0.06,
    specularIntensity: q.clearcoat ? 0.4 : 0.9,
  });
  if (!q.clearcoat) resin.roughness = 0.22;
  patch(resin, `lp-resin-${octaves}-${q.clearcoat}`, {
    defines: { LP_RESIN: true, LP_OCTAVES: octaves, LP_HALF_LEN: '3.0', LP_HOLE_R: '1.3', LP_GLOW: '0.07' },
  });

  const glassFront = new MeshPhysicalMaterial({
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    side: FrontSide,
    envMapIntensity: 1.5,
    specularIntensity: 1,
    ior: 1.5,
  });
  patch(glassFront, 'lp-glass-front', {
    defines: { LP_GLASS: true, LP_OCTAVES: 1, LP_GLASS_MIN_ALPHA: '0.16', LP_GLOW: '0.05' },
  });

  // Back faces drawn first give the "inner facets" look of real crystal for little cost.
  const glassBack = new MeshPhysicalMaterial({
    roughness: 0.1,
    transparent: true,
    depthWrite: false,
    side: BackSide,
    envMapIntensity: 1.1,
  });
  patch(glassBack, 'lp-glass-back', {
    defines: { LP_GLASS: true, LP_OCTAVES: 1, LP_GLASS_MIN_ALPHA: '0.08', LP_GLOW: '0.03' },
  });

  const plastic = new MeshPhysicalMaterial({
    roughness: 0.38,
    clearcoat: q.clearcoat ? 0.55 : 0,
    clearcoatRoughness: 0.18,
  });
  patch(plastic, `lp-plastic-${q.clearcoat}`, { defines: { LP_PLASTIC: true, LP_OCTAVES: 1, LP_GLOW: '0.09' } });

  const metal = new MeshPhysicalMaterial({ metalness: 1, roughness: 0.26 });
  patch(metal, 'lp-metal', { defines: { LP_OCTAVES: 1, LP_GLOW: '0.0' } });

  const letter = new MeshPhysicalMaterial({
    roughness: 0.32,
    clearcoat: q.clearcoat ? 0.5 : 0,
    clearcoatRoughness: 0.2,
  });
  patch(letter, 'lp-letter', {
    defines: { LP_LETTER: true, LP_OCTAVES: 1, LP_CUBE: '6.5', LP_GLOW: '0.05' },
    uniforms: { lpAtlas: { value: letterAtlas } },
    extraPars: 'uniform sampler2D lpAtlas;',
  });

  return { resin, glass: glassFront, 'glass-back': glassBack, plastic, metal, letter };
}
