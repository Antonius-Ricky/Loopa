export type Tier = 'high' | 'mid' | 'low' | 'none';

export interface Quality {
  tier: Tier;
  maxDpr: number;
  clearcoat: boolean;
  glassBackPass: boolean;
  /** radial segments for lathe-based beads */
  segments: number;
}

const presets: Record<Exclude<Tier, 'none'>, Omit<Quality, 'tier'>> = {
  high: { maxDpr: 2, clearcoat: true, glassBackPass: true, segments: 20 },
  mid: { maxDpr: 1.5, clearcoat: true, glassBackPass: true, segments: 16 },
  low: { maxDpr: 1, clearcoat: false, glassBackPass: false, segments: 12 },
};

export function qualityFor(tier: Exclude<Tier, 'none'>): Quality {
  return { tier, ...presets[tier] };
}

/** Best guess from device hints; refined later by a frame-time probe in the viewer. */
export function detectTier(): Tier {
  if (typeof window === 'undefined') return 'none';
  const forced = new URLSearchParams(location.search).get('q');
  if (forced === 'high' || forced === 'mid' || forced === 'low' || forced === 'none') return forced;

  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return 'none';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const mem = nav.deviceMemory ?? 4;
    const cores = nav.hardwareConcurrency ?? 4;
    if (mem <= 2 || cores <= 4 || /Mali-(4|T)|Adreno \(TM\) [345]\d\d|PowerVR/i.test(gpu)) return 'low';
    const mobile = matchMedia('(pointer: coarse)').matches;
    if (mobile || mem <= 4) return 'mid';
    return 'high';
  } catch {
    return 'none';
  }
}
