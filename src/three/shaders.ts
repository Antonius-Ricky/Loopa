// GLSL snippets injected into MeshPhysicalMaterial via onBeforeCompile.
// Everything procedural: no texture downloads for marbling or paper rings.

/** 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT) + fbm. */
export const noiseGLSL = /* glsl */ `
vec3 lp_mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 lp_mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 lp_perm(vec4 x){return lp_mod289(((x*34.0)+10.0)*x);}
vec4 lp_tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float lp_snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=lp_mod289(i);
  vec4 p=lp_perm(lp_perm(lp_perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=lp_tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float lp_fbm(vec3 p){
  float s=0.0;float a=0.5;
  for(int i=0;i<LP_OCTAVES;i++){s+=a*lp_snoise(p);p=p*2.03+vec3(1.7,9.2,4.1);a*=0.5;}
  return s;
}
`;

/** Shared vertex declarations: per-instance attributes and object-space varyings. */
export const vertexPars = /* glsl */ `
attribute vec3 iColorA;
attribute vec3 iColorB;
attribute vec3 iAccent;
attribute vec4 iParams; // x seed, y marble/tint, z selected, w glyph index
attribute float part;    // 0 body, 1 accent (flower centre), 2 hole wall
varying vec3 vColA;
varying vec3 vColB;
varying vec3 vAccent;
varying vec4 vParams;
varying vec3 vObjPos;
varying vec3 vObjNormal;
varying float vPart;
`;

/** Runs after <begin_vertex>. Hand-rolled irregularity is resin-only (LP_RESIN). */
export const vertexMain = /* glsl */ `
vColA = iColorA; vColB = iColorB; vAccent = iAccent; vParams = iParams; vPart = part;
vObjPos = position; vObjNormal = objectNormal;
#ifdef LP_RESIN
{
  float s = iParams.x;
  float r = length(position.yz);
  // ends sheared a little, like a strip that was not rolled perfectly straight
  float endW = smoothstep(0.3, 1.0, abs(position.x) / LP_HALF_LEN);
  transformed.x += sign(position.x) * endW *
    (position.y * (fract(s * 7.13) - 0.5) * 0.16 + position.z * (fract(s * 3.71) - 0.5) * 0.16);
  // soft lumps on the outer surface only (the hole stays round). Pure function of position,
  // so vertices shared between merged parts move together and no cracks open.
  float outer = smoothstep(LP_HOLE_R + 0.15, LP_HOLE_R + 1.2, r);
  vec2 radial = r > 1e-4 ? position.yz / r : vec2(0.0);
  float lump = lp_snoise(position * 0.32 + vec3(s * 13.0)) * 0.16 + lp_snoise(position * 0.9 + vec3(s * 5.0)) * 0.05;
  transformed.yz += radial * lump * outer;
}
#endif
`;

/** Replaces the diffuse colour after <color_fragment>. */
export const fragmentColor = /* glsl */ `
vec3 lpCol = vColA;
#ifdef LP_RESIN
{
  float seed = vParams.x;
  float strength = vParams.y;
  vec3 sd = vec3(seed * 17.0, seed * 3.0, seed * 29.0);
  // Large soft colour regions, warped a little (half-yellow / half-cream beads).
  vec3 p = vObjPos * 0.085 + sd;
  vec3 q = vec3(lp_snoise(p * 2.0), lp_snoise(p * 2.0 + vec3(5.2, 1.3, 2.8)), 0.0) * 0.35;
  float m = lp_snoise(p + q) * 0.9 + lp_snoise(p * 3.0) * 0.1;
  float regions = smoothstep(-0.4, 0.4, m);
  // Streaks wrapping around the bead, as a printed strip does when it is rolled up.
  float ang = atan(vObjPos.z, vObjPos.y);
  vec3 c = vec3(vObjPos.x * 0.55, cos(ang) * 0.5, sin(ang) * 0.5) + sd;
  float streak = smoothstep(0.08, 0.0, abs(lp_snoise(c + q))) * 0.3;
  float t = clamp(regions * strength + streak * strength, 0.0, 1.0);
  lpCol = mix(vColA, vColB, t);
  // faint paper fibre under the resin
  lpCol *= 1.0 - 0.03 * lp_snoise(vObjPos * 2.0 + seed);

  // rolled-paper layers on the bead ends: a tight spiral read through the clear resin
  float endness = smoothstep(0.72, 0.95, abs(vObjNormal.x));
  float rr = length(vObjPos.yz);
  float spiral = fract(rr * 3.4 + ang / 6.28318 + seed * 4.0 + lp_snoise(vObjPos * 1.5) * 0.12);
  float aa = fwidth(rr * 3.4) * 1.5;
  float layerLine = smoothstep(0.0, 0.12 + aa, spiral) * smoothstep(0.42 + aa, 0.18, spiral);
  lpCol = mix(lpCol, lpCol * 0.8, endness * layerLine);
  lpCol = mix(lpCol, mix(lpCol, vColB, 0.35), endness * (1.0 - layerLine) * 0.5);
}
#endif
#ifdef LP_GLASS
  lpCol = mix(vec3(1.0), vColA, vParams.y);
#endif
#ifdef LP_PLASTIC
  lpCol = mix(vColA, vAccent, step(0.5, vPart) * step(vPart, 1.5));
#endif
#ifdef LP_LETTER
{
  // glyph on the top (+Z) face, sampled from the runtime-drawn atlas
  float top = smoothstep(0.85, 0.97, vObjNormal.z);
  vec2 uv = clamp(vObjPos.xy / LP_CUBE + 0.5, 0.0, 1.0);
  float g = vParams.w;
  vec2 cell = vec2(mod(g, 8.0), 7.0 - floor(g / 8.0));
  float ink = texture2D(lpAtlas, (cell + uv) / 8.0).r * top * step(0.0, g);
  lpCol = mix(vColA, vAccent, ink);
}
#endif
if (vPart > 1.5) lpCol *= 0.38; // inside of the hole is in shadow
diffuseColor.rgb = lpCol;
`;

/** Runs after <normal_fragment_maps>: glass alpha from a fresnel term. */
export const fragmentGlass = /* glsl */ `
#ifdef LP_GLASS
{
  vec3 vdir = normalize(vViewPosition);
  float fres = pow(1.0 - abs(dot(normal, vdir)), 2.2);
  diffuseColor.a = mix(LP_GLASS_MIN_ALPHA + vParams.y * 0.4, 0.92, fres);
}
#endif
`;

/** Runs after <emissivemap_fragment>: soft inner glow so pastels read as resin, plus selection pulse. */
export const fragmentEmissive = /* glsl */ `
totalEmissiveRadiance += diffuseColor.rgb * LP_GLOW;
totalEmissiveRadiance += vec3(0.16, 0.06, 0.09) * vParams.z;
`;
