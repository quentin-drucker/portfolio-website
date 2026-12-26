// The carved stone each project stands on: a molded foot, a drum or block that is fluted, twisted, paneled or coursed, and a molded top.
import * as T from "three";
import { mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

type Cut = { deep: number; dark: number };
const none: Cut = { deep: 0, dark: 0 }, step = T.MathUtils.smoothstep;
/** How deep the stone is cut at a distance `s` along the side and a height `t` (0 to 1) up the shaft. `n` counts the cuts. */
const cuts: Record<string, (s: number, t: number, n: number, wide: number, tall: number) => Cut> = {
  flutes(s, t, n) { const end = step(t, .02, .16) * (1 - step(t, .84, .98)), a = Math.abs((s * n % 1) - .5) * 2, k = a > .84 ? 0 : Math.sqrt(1 - (a / .84) ** 2); return { deep: .034 * k * end, dark: .5 * k * end }; },
  twist(s, t, n) { const a = Math.sin((s * n + t * 1.1) * Math.PI * 2) * .5 + .5, end = step(t, 0, .1) * (1 - step(t, .9, 1)); return { deep: .038 * a * end, dark: .55 * a * a * end }; },
  reeds(s, t, n) { const a = Math.abs((s * n % 1) - .5) * 2, k = 1 - Math.sqrt(1 - a * a * .96), end = step(t, .01, .06) * (1 - step(t, .94, .99)); return { deep: .034 * k * end, dark: .7 * k * end }; },
  courses(s, t, n) { const rows = 3, row = Math.min(rows - 1, Math.floor(t * rows)), y = Math.abs((t * rows % 1) - .5) * 2, x = Math.abs(((s * n + (row % 2) / 2) % 1) - .5) * 2, k = Math.max(step(y, .86, .95), step(x, .94, .975)); return { deep: .022 * k, dark: .65 * k }; },
  panels(s, t, n, wide, tall) { const x = (.5 - Math.abs((s * n % 1) - .5)) * wide, y = (.5 - Math.abs(t - .5)) * tall, d = Math.min(x, y), k = step(d, .03, .042), mid = step(d, .068, .08); return { deep: .032 * k - .02 * mid, dark: .5 * k * (1 - mid) + .06 * mid }; }
};

/** The outline from the ground up: how far it stands out from the block's own width, and its height. */
function outline(h: number) {
  const m = Math.min(1, h / .62), p: [number, number, number][] = [[.07, -.3, -1], [.07, .075 * m, -1], [.06, .085 * m, -1]];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; p.push([.018 + Math.cos(a) * .034, (.122 + Math.sin(a) * .034) * m, -1]); }   // a round roll above the foot
  p.push([-.005, .168 * m, -1]); for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; p.push([-.075 + (1 - Math.sin(a)) * .06, (.172 + (1 - Math.cos(a)) * .05) * m, -1]); }
  const low = .226 * m, high = h - .175 * m, rows = 22; for (let i = 0; i <= rows; i++) p.push([-.075, low + (high - low) * i / rows, i / rows]);
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI; p.push([-.066 + Math.cos(a) * .014, high + (.018 + Math.sin(a) * .013) * m, -1]); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([-.066 + (1 - Math.cos(a)) * .062, h - (.138 - Math.sin(a) * .052) * m, -1]); }   // the hollow under the top
  p.push([.012, h - .08 * m, -1], [.012, h - .016, -1], [0, h, -1]); return p;
}

/** `d` = 0 makes it round. */
export function plinth(w: number, d: number, h: number, style: string) {
  const p = outline(h), cut = cuts[style], around: { x: number; z: number; nx: number; nz: number; s: number; n: number; wide: number; corner: boolean }[] = [], fine = style === "courses" || style === "panels";
  if (!d) { const n = style === "twist" ? 14 : style === "courses" ? 9 : Math.round(w * 17), k = n * (fine ? 20 : 10); for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2; around.push({ x: Math.sin(a) * w / 2, z: Math.cos(a) * w / 2, nx: Math.sin(a), nz: Math.cos(a), s: i / k, n, wide: Math.PI * w / n, corner: false }); } }
  else for (const [sx, sz, long] of [[0, 1, w], [1, 0, d], [0, -1, w], [-1, 0, d]]) {
    const n = Math.max(1, Math.round(long * (style === "panels" ? 1.5 : style === "courses" ? 2.2 : 7))), k = n * (style === "panels" ? 40 : fine ? 40 : 10);
    for (let i = 0; i <= k; i++) { const f = i / k - .5; around.push({ x: sx * w / 2 + sz * f * w, z: sz * d / 2 - sx * f * d, nx: sx, nz: sz, s: i / k, n, wide: long / n, corner: i === 0 || i === k }); }
  }
  const at: number[] = [], tone: number[] = [], index: number[] = [], N = around.length;
  for (const [out, y, t] of p) for (const q of around) {
    const c = t < 0 || !cut || q.corner ? none : cut(q.s, t, q.n, q.wide, h - .401 * Math.min(1, h / .62)), o = out - c.deep; let x = q.x + q.nx * o, z = q.z + q.nz * o;
    if (d) { if (q.nx) z = q.z * (1 + 2 * out / d); else x = q.x * (1 + 2 * out / w); }   // the moldings meet at the corners
    at.push(x, y, z); const k = (1 - c.dark * .6) * (out < -.06 && t < 0 ? .72 : 1) * (.8 + .2 * step(y, 0, .1)); tone.push(k, k, k);
  }
  for (let j = 0; j < p.length - 1; j++) for (let i = 0; i < N - 1; i++) { if (d && around[i].nx !== around[i + 1].nx) continue; const a = j * N + i, b = a + N; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const top = at.length / 3, first = (p.length - 1) * N; at.push(0, h, 0); tone.push(1, 1, 1); for (let i = 0; i < N - 1; i++) index.push(first + i, first + i + 1, top);
  const g = new T.BufferGeometry; g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tone, 3)); g.setIndex(index);
  return mergeVertices(toCreasedNormals(g, .62));
}

/** Gives a material the look of cut stone: clouds and thin veins in the color, and a fine tooth that catches the light. */
export function stone<M extends T.MeshStandardMaterial>(m: M, veins = 1, size = 1) {
  m.vertexColors = true;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vStone;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvStone=position*" + size.toFixed(2) + ";");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vStone;
      float sh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float sn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float sf(vec3 p){return sn(p)*.55+sn(p*2.1+3.)*.28+sn(p*4.3+7.)*.17;}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      {float a=sf(vStone*2.2),v=1.-smoothstep(0.,.045,abs(sf(vStone*1.6+a*1.4+11.)-.5));float g=sn(vStone*70.);
       diffuseColor.rgb*=.84+.3*a+.1*(g-.5);diffuseColor.rgb*=1.-${(.26 * veins).toFixed(3)}*v;}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {float far=1.-smoothstep(5.,14.,length(vViewPosition));vec3 q=vStone*34.;float b=sn(q);vec3 gr=vec3(sn(q+vec3(.6,0,0))-b,sn(q+vec3(0,.6,0))-b,sn(q+vec3(0,0,.6))-b);normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*.34*far);}`);
  };
  m.customProgramCacheKey = () => `stone${veins}/${size}`;
  return m;
}
