// The garden around the ring: a sky that goes from morning to night as the ring turns, mountains in mist, and stones, lanterns and pines that differ on every lap.
// All of it is made here from noise and simple shapes, so it adds nothing to download.
import * as T from "three";
import { mergeGeometries, mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { stone } from "./plinths";

type RGB = [number, number, number];
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const mix = (a: RGB, b: RGB, k: number) => a.map((x, i) => x + (b[i] - x) * k) as RGB;
const { smoothstep: step, clamp } = T.MathUtils;

/** One turn through the day, in this much of the ring (about eleven projects). It never lines up with a lap, so a project is met at another hour next time. */
const DAY = 31;
// When, then: the top of the sky, the horizon, the mountains, the sunlight, its strength, what the sand takes on, how dark it is.
const HOURS = ([
  [0, "#9fbcbb", "#f3e3bf", "#6f8f8b", "#fff1dc", 3.6, "#ffffff", 0],
  [.2, "#c9b27f", "#ffe3a4", "#96744f", "#ffe0a8", 3.7, "#fffaee", 0],
  [.38, "#8f4a47", "#ffa45c", "#6a3436", "#ffae72", 3.2, "#ffe6d4", .25],
  [.5, "#27375a", "#c97a5c", "#33323f", "#d9a99a", 2.4, "#dccdca", .7],
  [.6, "#0e1a33", "#3f6078", "#17283d", "#a9c2f5", 2.2, "#c0c8dc", 1],
  [.78, "#0e1a33", "#456a80", "#17283d", "#a9c2f5", 2.2, "#c0c8dc", 1],
  [.9, "#6d8a9c", "#f2b594", "#5d6a80", "#ffd2b4", 3, "#f4e6e0", .15],
  [1, "#9fbcbb", "#f3e3bf", "#6f8f8b", "#fff1dc", 3.6, "#ffffff", 0]
] as [number, string, string, string, string, number, string, number][]).map(([t, top, low, hills, sun, power, sand, dark]) => ({ t, top: rgb(top), low: rgb(low), hills: rgb(hills), sun: rgb(sun), power, sand: rgb(sand), dark }));

/* Numbers that look random but are the same for the same place */
const pick = (n: number, k = 0) => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const h3 = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x: number, y: number, z: number) {   // runs a few hundred thousand times at the start, so it makes no arrays
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const a = h3(i, j, k), b = h3(i, j + 1, k), c = h3(i, j, k + 1), d = h3(i, j + 1, k + 1), p = a + (h3(i + 1, j, k) - a) * u, q = b + (h3(i + 1, j + 1, k) - b) * u, r = c + (h3(i + 1, j, k + 1) - c) * u, s = d + (h3(i + 1, j + 1, k + 1) - d) * u, f = p + (q - p) * v;
  return f + (r + (s - r) * v - f) * w;
}
const cloud = (x: number, y: number, z: number) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;

/* The pieces */
const bare = (g: T.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); return q; };
/** Color every corner of a shape by where it is and which way it faces. */
function tint(g: T.BufferGeometry, f: (x: number, y: number, z: number, up: number) => RGB) {
  if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), k = new T.Color;
  for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); k.setRGB(...v, T.SRGBColorSpace); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute("color", new T.BufferAttribute(c, 3)); return g;
}
/** A weathered boulder: a ball pushed about by noise, with a few flat faces broken off, moss on top and a dark, damp foot. */
function boulder(seed: number, tall: number, moss: number, detail: number) {
  let g: T.BufferGeometry = new T.IcosahedronGeometry(1, detail); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new T.Vector3, flats = Array.from({ length: 7 }, (_, i) => ({ n: new T.Vector3(pick(seed, i) - .5, pick(seed, i + 20) * .9 - .25, pick(seed, i + 40) - .5).normalize(), at: .62 + pick(seed, i + 60) * .26 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const r = .78 + .5 * cloud(v.x * 1.3 + seed * 9, v.y * 1.3, v.z * 1.3); v.multiplyScalar(r);
    for (const f of flats) { const over = v.dot(f.n) - f.at; if (over > 0) v.addScaledVector(f.n, -over * .9); }
    v.addScaledVector(v.clone().normalize(), (cloud(v.x * 5 + seed, v.y * 5, v.z * 5) - .5) * .07); p.setXYZ(i, v.x * (1 + pick(seed, 90) * .35), v.y * tall, v.z);
  }
  g.computeVertexNormals();
  return tint(g, (x, y, z, up) => { const a = cloud(x * 3 + seed, y * 3, z * 3), rock = mix([.41, .4, .39], [.66, .63, .57], a), green = mix([.27, .33, .14], [.5, .53, .24], cloud(x * 9, y * 9, z * 9)); return mix(mix([.2, .17, .14], rock, step(y, -.05, .28)), green, moss * step(up + (a - .5) * 1.3, .5, .85)); });
}
const slab = (seed: number, y: number, s: number, x = 0) => { const g = boulder(seed, .42, 0, 2); g.scale(s, s, s); g.rotateY(seed); g.translate(x, y, 0); return g; };
/** Cloud-pruned: a leaning trunk and flat pads of needles. */
function pine(seed: number, detail: number) {
  const lean = pick(seed) - .5, path = new T.CatmullRomCurve3([[0, -.1, 0], [.16 * lean + .1, .5, .05], [-.25 * lean - .12, 1.05, -.05], [.5 * lean, 1.55, .02], [.35 * lean + .1, 2, 0]].map(q => new T.Vector3(...q as RGB)));
  const trunk = new T.TubeGeometry(path, 26, .1, 7), p = trunk.attributes.position, c = new T.Vector3; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 8) / 26, k = 1.25 - t * .95; path.getPointAt(t, c); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); } trunk.computeVertexNormals();
  const parts = [tint(bare(trunk), (x, y, z) => mix([.2, .14, .1], [.38, .28, .2], cloud(x * 14, y * 5, z * 14)))];
  for (let i = 0; i < 8; i++) {
    const t = .36 + i / 7 * .64, side = i === 7 ? 0 : (i % 2 ? 1 : -1) * (1.15 - t) * (.85 + pick(seed, i) * .5), deep = i === 7 ? 0 : (pick(seed, i + 9) - .5) * .8, s = (.62 - t * .22) * (.85 + pick(seed, i + 18) * .35); path.getPointAt(t, c);
    let g: T.BufferGeometry = new T.IcosahedronGeometry(1, detail); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-4); const q = g.attributes.position;
    for (let j = 0; j < q.count; j++) { const x = q.getX(j), y = q.getY(j), z = q.getZ(j), k = .74 + .5 * cloud(x * 2.4 + i * 5, y * 2.4, z * 2.4 + seed) + .3 * (noise(x * 7 + i, y * 7, z * 7) - .5) + .16 * (noise(x * 16 + i, y * 16, z * 16) - .5); q.setXYZ(j, x * k * s * 1.1, (y > 0 ? y : y * .4) * k * s * .62, z * k * s); }
    g.computeVertexNormals(); tint(g, (x, y, z, up) => mix(mix([.07, .13, .09], [.17, .27, .15], cloud(x * 8, y * 8, z * 8)), [.38, .46, .22], step(up, .35, 1) * .75)); g.translate(c.x + side, c.y + .03, c.z + deep); parts.push(bare(g));
    if (side) { const arm = new T.CylinderGeometry(.018, .035, Math.hypot(side, deep), 5).rotateZ(Math.PI / 2).rotateY(-Math.atan2(deep, side)).translate(c.x + side / 2, c.y - .02, c.z + deep / 2); parts.push(tint(bare(arm), () => [.26, .19, .14])); }
  }
  return mergeGeometries(parts);
}
/** A stone garden lantern. Its windows are a separate piece, so they can light up. */
function lantern() {
  const six = (a: number, b: number, h: number, y: number) => bare(new T.CylinderGeometry(a, b, h, 6).translate(0, y + h / 2, 0)), roof = bare(new T.LatheGeometry([[0, 1.36], [.07, 1.35], [.13, 1.27], [.26, 1.17], [.42, 1.12], [.44, 1.15], [.44, 1.09], [.4, 1.06], [0, 1.05]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 6));
  const parts = [six(.3, .34, .1, -.02), six(.2, .28, .08, .08), bare(new T.CylinderGeometry(.095, .12, .46, 14).translate(0, .39, 0)), bare(new T.TorusGeometry(.108, .022, 6, 16).rotateX(Math.PI / 2).translate(0, .4, 0)), six(.3, .15, .1, .62), six(.31, .31, .05, .72), roof, bare(new T.SphereGeometry(.062, 12, 8).scale(1, 1.25, 1).translate(0, 1.42, 0)), six(.24, .24, .05, .77), six(.24, .24, .04, 1.02)];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; parts.push(bare(new T.BoxGeometry(.055, .24, .055).translate(0, .93, .215).rotateY(a))); }
  return tint(toCreasedNormals(mergeGeometries(parts.map(g => { g.deleteAttribute("normal"); return g; })), .7), (x, y, z, up) => mix(mix([.36, .35, .33], [.62, .6, .55], cloud(x * 6, y * 6, z * 6)), [.36, .4, .2], .8 * step(up + cloud(x * 5, y * 5, z * 5), 1.2, 1.5)));
}
/** A tuft of dry grass. */
function grass(seed: number) {
  const at: number[] = [], tone: number[] = [], c = new T.Color;
  for (let i = 0; i < 70; i++) {
    const a = pick(seed, i) * 6.283, r = Math.sqrt(pick(seed, i + 100)) * .16, h = .26 + pick(seed, i + 200) * .36, out = .1 + pick(seed, i + 300) * .3, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .011, px = -Math.sin(a) * w, pz = Math.cos(a) * w; let last = [x, 0, z, 1];
    for (let k = 1; k <= 4; k++) { const t = k / 4, n = [x + Math.cos(a) * out * t * t, h * (t - .22 * t * t * out * 3), z + Math.sin(a) * out * t * t, 1 - t * .95], [A, B] = [last, n]; at.push(A[0] - px * A[3], A[1], A[2] - pz * A[3], A[0] + px * A[3], A[1], A[2] + pz * A[3], B[0] + px * B[3], B[1], B[2] + pz * B[3], A[0] - px * A[3], A[1], A[2] - pz * A[3], B[0] + px * B[3], B[1], B[2] + pz * B[3], B[0] - px * B[3], B[1], B[2] - pz * B[3]);
      for (const q of [k - 1, k - 1, k, k - 1, k, k]) { c.setRGB(...mix([.3, .3, .13], [.78, .66, .36], q / 4), T.SRGBColorSpace); tone.push(c.r, c.g, c.b); } last = n; }
  }
  const g = new T.BufferGeometry; g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tone, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g;
}

/* Sky and mountains, painted on the inside of a ball around the camera */
const SKY = `varying vec3 dir;uniform vec3 top,low,hills;uniform float dark,turn,clock;
  float h1(float n,float m){n=mod(n,m);return fract(sin(n*127.1+m*3.7)*43758.5453);}
  float n1(float x,float m){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i,m),h1(i+1.,m),f);}
  float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y);}
  float n2(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    #define H(a,b) h2(vec2(mod(i.x+a,m),i.y+b))
    return mix(mix(H(0.,0.),H(1.,0.),f.x),mix(H(0.,1.),H(1.,1.),f.x),f.y);}
  // A skyline all the way around: broad peaks with sharper ones on their backs. n is how many peaks fit around.
  float ridge(float a,float n){float x=a*n;float p=1.-abs(n1(x,n)*2.-1.);p=p*p*.62+n1(x*2.+5.,n*2.)*.22+(1.-abs(n1(x*5.,n*5.)*2.-1.))*.1+n1(x*13.,n*13.)*.045+n1(x*31.,n*31.)*.018;return p;}
  void main(){vec3 d=normalize(dir);float a=atan(d.x,-d.z)/6.28318,e=d.y/length(d.xz),aa=max(fwidth(e),.0004);
    vec3 c=mix(low,top,pow(clamp((e-.01)/.17,0.,1.),.75));
    // stars, the brighter ones larger, thinning out toward the horizon
    float A=fract(a+turn*.012+2.);vec2 g=vec2(A*760.,e*121.),cell=floor(g);float s=h2(vec2(mod(cell.x,760.),cell.y)),m=h2(cell+7.);vec2 o=fract(g)-.5-(vec2(m,h2(cell+3.))-.5)*.7;float star=step(.86,s)*smoothstep(.09+.17*m*m*m,.0,length(o))*(.3+.7*m);c+=vec3(1.,.95,.84)*star*smoothstep(.45,1.,dark)*smoothstep(.02,.08,e);
    // the sun comes down behind the mountains, and later the moon stands over them
    vec2 sun=vec2(.052,mix(.21,-.02,smoothstep(.12,.47,clock)));if(clock>.8)sun=vec2(-.07,mix(-.03,.21,smoothstep(.8,1.,clock)));
    float ds=length(vec2((a-sun.x)*6.28,e-sun.y)),glow=exp(-ds*9.);c+=mix(vec3(1.,.8,.5),vec3(1.,.55,.3),dark)*glow*.42*(1.-dark);c=mix(c,vec3(1.,.95,.8),smoothstep(.0215+aa,.0215,ds)*(1.-smoothstep(.75,1.,dark)));
    vec2 mo=vec2((a+.047)*6.28,e-mix(.02,.098,smoothstep(.5,.64,clock)));float dm=length(mo),moon=smoothstep(.019+aa,.019,dm)*(1.-.97*smoothstep(.0175+aa,.0175,length(mo-vec2(.009,.005))))*smoothstep(.45,.75,dark);c=mix(c,vec3(.98,.94,.82),moon);c+=vec3(.35,.45,.6)*exp(-dm*14.)*.45*smoothstep(.5,1.,dark);
    // long, thin clouds
    float cl=n2(vec2((a+turn*.02+1.)*26.,e*62.),26.)*.6+n2(vec2((a+turn*.02+1.)*78.,e*140.),78.)*.4;c=mix(c,mix(low,vec3(1.),.28*(1.-dark)),smoothstep(.56,.8,cl)*.5*smoothstep(.015,.05,e)*(1.-.6*dark));
    // four ranges, each nearer one darker, lower and quicker to pass, with mist between them
    for(int i=0;i<4;i++){float k=float(i),t=k/3.,n=i==0?9.:i==1?14.:i==2?20.:31.,b=ridge(fract(a+turn*(.018+.014*k)+3.+k*.13),n);
      float y=i==0?.022+.088*b:i==1?.014+.062*b:i==2?.008+.04*b:.002+.022*b;vec3 far=mix(mix(low,top,.35),hills,.3+.62*t);
      far+=.05*(low-far)*step(.5,n1((a+turn*(.018+.014*k)+3.)*n*9.+e*90.,n*9.));            // a little light on the slopes
      if(i==0)far=mix(far,mix(low,vec3(1.),.45),smoothstep(.06,.085,e+.034*(n2(vec2((a+turn*.018+3.)*500.,e*80.),500.)*.6+n2(vec2((a+turn*.018+3.)*1400.,e*220.),1400.)*.4-.5))*(.85-.4*dark));   // snow on the highest
      vec3 q=mix(mix(low,far,.32+.12*t),far,smoothstep(0.,.55*y+.004,e-.002));c=mix(c,q,smoothstep(y+aa,y-aa,e));}
    c=mix(low,c,smoothstep(-.002,.006,e));c+=(h2(gl_FragCoord.xy)-.5)/170.;gl_FragColor=vec4(c,1.);}`;

export type Stone = { x: number; z: number; r: number; glow: number };
interface Item { a: number; far: number; size: number; r: number; near: boolean; lamp: boolean; up: number; body: T.Object3D }

export async function garden(small: boolean, R: number) {
  const group = new T.Group, D = small ? 3 : 4, U = { top: { value: new T.Vector3 }, low: { value: new T.Vector3 }, hills: { value: new T.Vector3 }, dark: { value: 0 }, turn: { value: 0 }, clock: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(60, 48, 24), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: SKY })); sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky);
  const rock = stone(new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .7 }), .5, 1.4), leaf = new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, envMapIntensity: .7 }), blades = new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide }), window = new T.MeshBasicMaterial({ color: "#3a2c1c" });
  const breathe = () => new Promise<void>(r => setTimeout(r)), each = async <X, Y>(list: X[], f: (x: X) => Y) => { const out: Y[] = []; for (const x of list) { out.push(f(x)); await breathe(); } return out; };   // one piece at a time, so the page never freezes
  const rocks = await each([[1, .72, .9], [2, .95, .55], [3, .6, 1], [4, 1.35, .35], [5, .5, .2], [6, .8, .75], [7, 1.1, .8]], ([s, tall, moss]) => boulder(s, tall, moss, D)), pebbles = await each([11, 12, 13], s => boulder(s, .6, .15, 2)), stacks = await each([21, 22], s => mergeGeometries([slab(s, .2, .5), slab(s + 3, .52, .37, .03), slab(s + 5, .77, .27, -.03), slab(s + 8, .95, .16, .01)].map(bare)));
  const pines = await each([31, 32, 33], s => pine(s, D - 1)), lamp = lantern(), panes = new T.CylinderGeometry(.2, .2, .22, 6, 1, true).translate(0, .93, 0), tufts = await each([41, 42], grass);
  const mesh = (g: T.BufferGeometry, m: T.Material, s = 1, x = 0, z = 0, ry = 0, y = 0) => { const o = new T.Mesh(g, m); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; };
  const some = <X>(list: X[], n: number) => list[Math.floor(n * list.length) % list.length];

  /** What stands at this place in the garden, if anything. */
  function grow(band: "back" | "gap" | "near", n: number, a: number): Item | null {
    const k = (i: number) => pick(n * 1.37 + (band === "back" ? 0 : band === "gap" ? 500 : 900), i), body = new T.Group, it: Item = { a, far: 0, size: 1, r: 0, near: band === "near", lamp: false, up: 0, body };
    if (band === "back") {
      if (k(0) < .12) return null; it.a += (k(1) - .5) * 1.6 / R; it.far = 12.6 + k(2) * 4.6; const kind = k(3);
      if (kind < .5) { it.size = .75 + k(4) * .75; body.add(mesh(some(rocks, k(5)), rock, 1, 0, 0, k(6) * 6.3)); if (k(7) > .35) body.add(mesh(some(rocks, k(8)), rock, .52, 1.25, .35, k(9) * 6.3)); if (k(10) > .5) body.add(mesh(some(tufts, k(11)), blades, 1.1, -1.15, .5)); it.r = 1.2; }
      else if (kind < .78) { it.size = 1.05 + k(4) * .4; body.add(mesh(some(pines, k(5)), leaf, 1, 0, 0, k(6) * 6.3), mesh(some(rocks, k(8)), rock, .42, .6, .25, k(9) * 6.3)); it.r = .95; }
      else { it.size = 1.15; it.lamp = true; body.add(mesh(lamp, rock, 1, 0, 0, k(6)), mesh(panes, window, 1, 0, 0, k(6)), mesh(some(pebbles, k(7)), rock, .2, .55, .2, 1)); it.r = .62; }
    } else if (band === "gap") {
      if (k(0) < .3) return null; it.far = R + .9 + k(1) * .9; const kind = k(2);
      if (kind < .4) { it.size = .3 + k(3) * .14; body.add(mesh(some(rocks, k(4)), rock, 1, 0, 0, k(5) * 6.3), mesh(some(pebbles, k(6)), rock, .45, 1.2, .4)); it.r = 1.1; }
      else if (kind < .6) { it.size = .62; body.add(mesh(some(stacks, k(4)), rock, 1, 0, 0, k(5) * 6.3)); it.r = .62; }
      else if (kind < .8) { it.size = .75; it.lamp = true; body.add(mesh(lamp, rock, 1, 0, 0, k(5)), mesh(panes, window, 1, 0, 0, k(5))); it.r = .42; }
      else { it.size = .95; body.add(mesh(some(tufts, k(4)), blades), mesh(some(pebbles, k(6)), rock, .15, .28, .1)); it.r = .3; }
    } else {
      if (k(0) < .15) return null; it.far = 4.1 + k(1) * 1.1; const kind = k(2);
      if (kind < .7) { it.size = .34 + k(3) * .2; body.add(mesh(some(rocks, k(4)), rock, 1, 0, 0, k(5) * 6.3), mesh(some(pebbles, k(6)), rock, .34, 1.25, .5)); if (k(7) > .4) body.add(mesh(some(tufts, k(8)), blades, 1.5, -1.05, -.2)); it.r = 1.1; }
      else { it.size = 1; body.add(mesh(some(tufts, k(4)), blades), mesh(some(pebbles, k(6)), rock, .16, .3, .12), mesh(some(pebbles, k(7)), rock, .1, -.25, .2)); it.r = .34; }
    }
    body.scale.setScalar(it.size); group.add(body); return it;
  }
  const items = new Map<string, Item | null>;
  /** Keep what is near the front and let the rest go. `gaps`: the places between projects, each with a number that is new on every lap. */
  function stock(pos: number, wide: number, gaps: { n: number; s: number }[]) {
    const seen = new Set<string>, want = (band: "back" | "gap" | "near", n: number, s: number) => { const id = band + n; seen.add(id); if (!items.has(id)) items.set(id, grow(band, n, s / R)); };
    const back = small ? 4.4 : 3.3, near = 4.4; for (let i = Math.floor((pos - wide) / back); i <= (pos + wide) / back; i++) want("back", i, (i + .5) * back);
    for (const g of gaps) want("gap", g.n, g.s); if (!small) for (let i = Math.floor((pos - 11) / near); i <= (pos + 11) / near; i++) want("near", i, (i + .5) * near);
    for (const [id, it] of items) if (!seen.has(id)) { if (it) group.remove(it.body); items.delete(id); }   // the shapes are shared, so nothing has to be freed
  }
  /** `open`: 1 in the gallery, where stones also lie close to the visitor. Returns the stones the sand is raked around, the nearest first. */
  function place(pos: number, open: number, most: number): Stone[] {
    const out: (Stone & { d: number })[] = [];
    for (const it of items.values()) if (it) {
      const a = it.a - pos / R, up = it.near ? step(Math.abs(a), .42, .55) * open : 1, x = Math.sin(a) * it.far, z = -Math.cos(a) * it.far; it.up = up;   // close ones sink before they would hide the project in front
      it.body.visible = up > .01; it.body.position.set(x, -(1 - up) * it.size * .3, z); it.body.scale.setScalar(it.size * Math.max(up, .001)); it.body.rotation.y = -a; if (up > .05) out.push({ x, z, r: it.r * it.size * up, glow: it.lamp ? U.dark.value : 0, d: Math.abs(a) * it.far + (it.near ? 0 : 2) });
    }
    return out.sort((p, q) => p.d - q.d).slice(0, most);
  }
  const day = { low: [0, 0, 0] as RGB, top: [0, 0, 0] as RGB, hills: [0, 0, 0] as RGB, sun: [0, 0, 0] as RGB, sand: [0, 0, 0] as RGB, power: 0, dark: 0 }, glass = new T.Color("#3a2c1c"), lit = new T.Color("#ffc46b").multiplyScalar(1.7);
  /** The hour follows the ring. `own` (0 to 1) is how far the sky takes on the color of the project being read, `sand`. */
  function hour(turned: number, sand: RGB, own: number, camera: T.Vector3) {
    const t = ((turned / DAY) % 1 + 1) % 1, i = Math.max(1, HOURS.findIndex(h => h.t >= t)), [a, b] = [HOURS[i - 1], HOURS[i]], k = step(t, a.t, b.t), w = .14 + own * .4;
    day.dark = a.dark + (b.dark - a.dark) * k; day.power = a.power + (b.power - a.power) * k; day.sun = mix(a.sun, b.sun, k); day.sand = mix(a.sand, b.sand, k); const shade = 1 - day.dark * .55;
    day.top = mix(mix(a.top, b.top, k), sand.map(c => c * .8 * shade) as RGB, w); day.low = mix(mix(a.low, b.low, k), mix(sand, [1, 1, 1], .35).map(c => c * shade) as RGB, w); day.hills = mix(mix(a.hills, b.hills, k), sand.map(c => c * .42 * shade) as RGB, w);
    U.top.value.set(...day.top); U.low.value.set(...day.low); U.hills.value.set(...day.hills); U.dark.value = day.dark; U.turn.value = turned / R; U.clock.value = t; sky.position.copy(camera); window.color.copy(glass).lerp(lit, clamp(day.dark * 1.3, 0, 1)); return day;
  }
  /** One of everything, to be made ready before it is first seen. */
  const sample = new T.Group; sample.add(mesh(lamp, rock), mesh(pines[0], leaf), mesh(tufts[0], blades), mesh(panes, window));
  return { group, sample, stock, place, hour };
}
