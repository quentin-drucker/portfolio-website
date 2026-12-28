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
/** Needles on a rounded pad: short blades in tufts, lit as one soft shape, over a dark core that keeps the sky from showing through. */
function needles(pads: { x: number; y: number; z: number; rx: number; ry: number; rz: number }[], seed: number, tufts: number, long: number, box = false) {
  const at: number[] = [], nor: number[] = [], tone: number[] = [], c = new T.Color, n = new T.Vector3, d = new T.Vector3, side = new T.Vector3, q = new T.Vector3; let k = seed * 1000; const r = () => pick(k++, seed);
  const put = (v: T.Vector3, w: T.Vector3, color: RGB) => { at.push(v.x, v.y, v.z); nor.push(w.x, w.y, w.z); c.setRGB(...color, T.SRGBColorSpace); tone.push(c.r, c.g, c.b); };
  for (const b of pads) {
    const wave = r() * 6, core = new T.IcosahedronGeometry(1, 2), p = core.attributes.position;
    const round = (v: T.Vector3) => { const a = Math.atan2(v.z, v.x), e = box ? 1 : 1 + .13 * Math.sin(a * 3 + wave) + .07 * Math.sin(a * 5 + wave * 2); if (box) { const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), f = .62 / m + .38; v.multiplyScalar(f); } return v.set(v.x * b.rx * e, (v.y > 0 || box ? v.y : v.y * .38) * b.ry, v.z * b.rz * e); };
    for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); d.copy(n); round(q.copy(n)).multiplyScalar(.9); put(q.add(b), d, mix([.05, .085, .05], [.13, .19, .09], step(d.y, -.3, .9))); }
    const many = Math.round(tufts * (b.rx * b.rz) / .3);
    for (let i = 0; i < many; i++) {
      n.set(r() - .5, r() - .5, r() - .5).normalize(); if (n.y < -.35) n.y *= -1; const base = round(q.copy(n)).add(b).clone(), up = step(n.y, -.25, .8), hue = r(), out = n.clone().setY(n.y * .9 + .35).normalize();
      for (let j = 0; j < 5; j++) {
        d.copy(out).add(side.set(r() - .5, r() - .5, r() - .5).multiplyScalar(1.5)).normalize(); const l = long * (.7 + r() * .6), w = long * .1; side.crossVectors(d, n).normalize().multiplyScalar(w); const root = mix([.08, .13, .06], [.17, .26, .11], up), tip = mix(mix([.2, .3, .13], [.44, .53, .24], up), [.5, .5, .24], hue * hue * .35);
        put(base.clone().add(side), out, root); put(base.clone().sub(side), out, root); put(base.clone().addScaledVector(d, l), out, tip);
      }
    }
  }
  const g = new T.BufferGeometry; g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tone, 3)); return g;
}
/** A cloud-pruned pine: a leaning, tapering trunk with bark, limbs that carry flat pads of needles. */
function pine(seed: number, small: boolean) {
  const lean = pick(seed) - .5, path = new T.CatmullRomCurve3([[0, -.12, 0], [.3 * lean + .1, .5, .05], [-.35 * lean - .14, 1.05, -.05], [.6 * lean, 1.55, .02], [.4 * lean + .08, 1.95, 0]].map(q => new T.Vector3(...q as RGB))), c = new T.Vector3, parts: T.BufferGeometry[] = [], pads: Parameters<typeof needles>[0] = [];
  const bark = (line: T.Curve<T.Vector3>, long: number, thick: number, thin: number, around: number) => {
    const g = new T.TubeGeometry(line, long, 1, around), p = g.attributes.position, n = around + 1; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / n) / long, a = (i % n) % around / around * 6.283, ridge = noise(Math.cos(a) * 3.2 + seed, Math.sin(a) * 3.2, t * long * .32), r = (thick + (thin - thick) * t ** .8 + (around > 9 ? .07 * Math.max(0, 1 - t * 9) : 0)) * (.8 + .42 * ridge); line.getPointAt(t, c); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); }
    g.computeVertexNormals(); parts.push(bare(tint(g, (x, y, z) => mix([.17, .115, .085], [.43, .33, .25], step(noise(x * 22 + seed, y * 6, z * 22), .2, .8)))));
  };
  bark(path, small ? 24 : 44, .115, .035, small ? 9 : 14);
  for (let i = 0; i < 8; i++) {
    const t = .4 + i / 7 * .6, side = i === 7 ? 0 : (i % 2 ? 1 : -1) * (1.12 - t) * (.95 + pick(seed, i) * .45), deep = i === 7 ? 0 : (pick(seed, i + 9) - .5) * .95, s = (.6 - t * .24) * (.85 + pick(seed, i + 18) * .4); path.getPointAt(t, c);
    pads.push({ x: c.x + side, y: c.y + .07, z: c.z + deep, rx: s * 1.05, ry: s * .5, rz: s * .9 }); if (side) bark(new T.CatmullRomCurve3([c.clone(), new T.Vector3(c.x + side * .4, c.y - .05, c.z + deep * .35), new T.Vector3(c.x + side * .92, c.y + .05, c.z + deep * .92)]), 9, .034, .014, 6);
  }
  return { trunk: mergeGeometries(parts), leaves: needles(pads, seed, small ? 110 : 300, small ? .12 : .092) };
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
  float ridge(float a,float n){float x=a*n;float p=1.-abs(n1(x,n)*2.-1.);p=p*p*.64+n1(x*2.+5.,n*2.)*.2+(1.-abs(n1(x*5.,n*5.)*2.-1.))*.1+n1(x*13.,n*13.)*.045+n1(x*31.,n*31.)*.014;return p;}
  // The sun and the moon are drawn like a woodblock print: a wide disc that dissolves downward into the haze, inside rings raked as in the sand.
  float disc(vec2 p,float r,float aa){return smoothstep(r+aa,r-aa,length(p))*smoothstep(-r*1.05,r*.45,p.y);}
  float raked(vec2 p,float r){float l=length(p)-r,w=.5+.5*cos(l*6.28318/.0165);return smoothstep(.004,.014,l)*exp(-l*17.)*smoothstep(-.03,.05,p.y)*w*w;}
  void main(){vec3 d=normalize(dir);float a=atan(d.x,-d.z)/6.28318,e=d.y/length(d.xz),aa=max(fwidth(e),.0004);
    vec3 c=mix(low,top,pow(clamp((e-.01)/.17,0.,1.),.75));
    // Sun and moon each cross the sky once a day, right to left like everything else here, at a steady pace: up from behind the mountains, over, and down again. The moon stays low enough to be seen below the menu.
    float su=fract(clock-.82)/.66,mu=(clock-.5)/.36,mq=2.*mu-1.;vec2 sun=vec2(.07-.14*su,1.44*su*(1.-su)-.09),pm=vec2((a-.085+.17*mu)*6.28318,e-.07+.16*mq*mq*mq*mq);
    // stars, the brighter ones larger, thinning out toward the horizon
    float A=fract(a+turn*.012+2.);vec2 g=vec2(A*760.,e*121.),cell=floor(g);float s=h2(vec2(mod(cell.x,760.),cell.y)),m=h2(cell+7.);vec2 o=fract(g)-.5-(vec2(m,h2(cell+3.))-.5)*.7;float star=step(.86,s)*smoothstep(.09+.17*m*m*m,.0,length(o))*(.3+.7*m);c+=vec3(1.,.95,.84)*star*smoothstep(.45,1.,dark)*smoothstep(.02,.08,e)*smoothstep(.055,.075,length(pm));
    float day=1.-smoothstep(.72,1.,dark),R=.05;
    vec2 ps=vec2((a-sun.x)*6.28318,e-sun.y);float warm=smoothstep(.2,-.02,sun.y);vec3 gold=mix(vec3(1.,.96,.84),vec3(1.,.87,.66),warm);
    c+=gold*vec3(1.,.8,.55)*exp(-length(ps*vec2(1.,1.5))*6.5)*.2*day;c=mix(c,gold,raked(ps,R)*.34*day);c=mix(c,gold,disc(ps,R,aa)*day*.96);
    float up=smoothstep(.4,.75,dark),mare=smoothstep(.42,.68,n2(pm*46.+20.,999.)*.62+n2(pm*98.+50.,999.)*.38);
    vec3 pearl=vec3(.97,.94,.85)*(1.-.13*mare)*(1.-.12*smoothstep(R*.55,R,length(pm)));c+=vec3(.42,.5,.62)*exp(-length(pm)*11.)*.34*up;c=mix(c,vec3(.8,.86,.92),raked(pm,R)*.2*up);c=mix(c,pearl,disc(pm,R,aa)*up*.97);
    // two or three veils of cloud
    float cl=n2(vec2((a+turn*.016+1.)*9.,e*34.),9.)*.7+n2(vec2((a+turn*.016+1.)*27.,e*70.),27.)*.3;c=mix(c,mix(low,vec3(1.),.22*(1.-dark)),smoothstep(.5,.95,cl)*.42*smoothstep(.02,.07,e)*(1.-.5*dark));
    // four ranges, each nearer one darker, lower and quicker to pass. Every one is deepest at its crest and melts into mist at its foot.
    for(int i=0;i<4;i++){float k=float(i),t=k/3.,n=i==0?9.:i==1?14.:i==2?20.:31.,b=ridge(fract(a+turn*(.018+.014*k)+3.+k*.13),n);
      float y=i==0?.026+.09*b:i==1?.018+.062*b:i==2?.011+.041*b:.004+.023*b;vec3 far=mix(mix(low,top,.3),hills,.26+.62*t);
      far+=(low-far)*.2*exp(-(y-e)*260.)*(1.-.5*dark);                                      // light along the crest
      vec3 q=mix(low,far,smoothstep(-.1,1.,e/y)*(.8+.2*t));c=mix(c,q,smoothstep(y+aa,y-aa,e));}
    c=mix(low,c,smoothstep(0.,.012,e));c+=(h2(gl_FragCoord.xy)-.5)/170.;gl_FragColor=vec4(c,1.);}`;

export type Stone = { x: number; z: number; r: number; glow: number };
interface Item { a: number; far: number; size: number; r: number; near: boolean; lamp: boolean; fixed?: boolean; tall?: boolean; body: T.Object3D }
/** Something with its own place among the projects, such as a sign. */
export interface Fixed { s: number; far: number; r: number; body?: T.Object3D }

export function garden(small: boolean, R: number, root: string, load: (name: string) => Promise<T.Object3D>, warm: (sample: T.Object3D) => Promise<unknown>, grown: () => void) {
  const group = new T.Group, U = { top: { value: new T.Vector3 }, low: { value: new T.Vector3 }, hills: { value: new T.Vector3 }, dark: { value: 0 }, turn: { value: 0 }, clock: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(60, 48, 24), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: SKY })); sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky);
  const lit1 = <M extends T.Material>(m: M) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")); }; return m; };   // both sides of a blade take the same light
  const pic = (n: string, color = false) => { const t = new T.TextureLoader().load(`${root}textures/stones-${n}.webp`, grown); t.flipY = false; t.anisotropy = 4; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  const rock = new T.MeshStandardMaterial({ roughness: .93, envMapIntensity: .75 }), hewn = stone(new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .7 }), .5, 1.4), trunk = stone(new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: .6 }), 0, 1.1);
  const leaf = lit1(new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide, envMapIntensity: .7 })), blades = lit1(new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide })), window = new T.MeshBasicMaterial({ color: "#3a2c1c" });
  const mesh = (g: T.BufferGeometry, m: T.Material, s = 1, x = 0, z = 0, ry = 0, y = 0) => { const o = new T.Mesh(g, m); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; };
  // The stones were sculpted and baked by scripts/make-stones.py. The rest is made here, one piece at a time, so the page never freezes.
  const breathe = () => new Promise<void>(r => setTimeout(r)), G: Record<string, T.BufferGeometry> = {}, pines: { trunk: T.BufferGeometry; leaves: T.BufferGeometry }[] = [], tufts: T.BufferGeometry[] = [], hedges: T.BufferGeometry[] = []; let since = 0;
  const lamp = lantern(), panes = new T.CylinderGeometry(.2, .2, .22, 6, 1, true).translate(0, .93, 0);
  let failed = false, sown = () => {}; const planted = new Promise<void>(r => sown = r);   // the hedges are ready
  const begin = () => (async () => {   // called once the ring itself is on screen
    rock.map = pic("Diffuse", true); rock.normalMap = pic("nor_gl");
    await 0; const stones = load("stones"); await breathe(); for (const s of [31, 32, 33]) { pines.push(pine(s, small)); await breathe(); } for (const s of [41, 42, 43]) { tufts.push(grass(s)); await breathe(); }
    for (const s of [51, 52]) { hedges.push(needles([{ x: 0, y: .2, z: 0, rx: .5, ry: .3, rz: .15 }], s, small ? 900 : 2300, .05, true)); await breathe(); } sown();
    (await stones).traverse((o: any) => { if (o.isMesh) { o.updateMatrixWorld(true); const g = o.geometry.clone(), q = g.attributes.position; g.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: q.count * 3 }, (_, i) => q.getComponent(i / 3 | 0, i % 3)), 3)); G[o.name] = g.applyMatrix4(o.matrixWorld); } });   // out of the packed form, which cannot hold more than 1
    const sample = new T.Group; sample.add(mesh(G.slab, rock), mesh(lamp, hewn), mesh(pines[0].trunk, trunk), mesh(pines[0].leaves, leaf), mesh(tufts[0], blades), mesh(panes, window)); await warm(sample);
  })().then(() => { since = performance.now() - (document.querySelector("#dawn:not(.open)") ? 900 : 0); grown(); })   // behind the opening screen it is simply there
   .catch(e => { failed = true; console.warn("The garden did not load", e); });
  const some = <X>(list: X[], n: number) => list[Math.floor(n * list.length) % list.length];

  const low = ["boulder-c", "boulder-e", "slab", "boulder-a", "pebbles"], big = ["boulder-a", "boulder-b", "boulder-c", "boulder-d", "boulder-e", "boulder-f", "pair"], piles = ["stack-a", "stack-b", "stack-c"];
  const tree = (k: number, ry: number) => { const p = some(pines, k), g = new T.Group; g.add(mesh(p.trunk, trunk), mesh(p.leaves, leaf)); g.rotation.y = ry; return g; }, light = (ry: number) => [mesh(lamp, hewn, 1, 0, 0, ry), mesh(panes, window, 1, 0, 0, ry)];
  /** What stands at this place in the garden, if anything. */
  function grow(band: "back" | "gap" | "near", n: number, a: number): Item | null {
    const k = (i: number) => pick(n * 1.37 + (band === "back" ? 0 : band === "gap" ? 500 : 900), i), body = new T.Group, it: Item = { a, far: 0, size: 1, r: 0, near: band === "near", lamp: false, body };
    if (band === "back") {
      if (k(0) < .12) return null; it.a += (k(1) - .5) * 1.6 / R; it.far = 13.4 + k(2) * 4.2; const kind = k(3);
      if (kind < .46) { it.size = .75 + k(4) * .6; body.add(mesh(G[some(big, k(5))], rock, 1, 0, 0, k(6) * 6.3)); if (k(7) > .35) body.add(mesh(G[some(low, k(8))], rock, .5, 1.35, .35, k(9) * 6.3)); if (k(10) > .5) body.add(mesh(some(tufts, k(11)), blades, 1.1, -1.25, .5)); it.r = 1.25; }
      else if (kind < .8) { it.size = 1.1 + k(4) * .4; it.tall = true; body.add(tree(k(5), k(6) * 6.3), mesh(G[some(low, k(8))], rock, .42, .62, .28, k(9) * 6.3)); if (k(10) > .5) body.add(mesh(some(tufts, k(11)), blades, .7, -.4, .3)); it.r = .95; }
      else { it.size = 1.15; it.lamp = true; body.add(...light(k(6)), mesh(G.pebbles, rock, .42, .62, .15, k(7) * 6)); it.r = .62; }
    } else if (band === "gap") {
      if (k(0) < .3) return null; it.far = R + .75 + k(1) * .4; const kind = k(2);
      if (kind < .34) { it.size = .3 + k(3) * .1; body.add(mesh(G[some(big, k(4))], rock, 1, 0, 0, k(5) * 6.3), mesh(some(tufts, k(6)), blades, 1.5, -1.05, .3)); it.r = 1.15; }
      else if (kind < .62) { it.size = .62 + k(3) * .2; body.add(mesh(G[some(piles, k(4))], rock, 1, 0, 0, k(5) * 6.3)); it.r = .5; }
      else if (kind < .8) { it.size = .75; it.lamp = true; body.add(...light(k(5))); it.r = .42; }
      else { it.size = .85; body.add(mesh(some(tufts, k(4)), blades), mesh(G.pebbles, rock, .3, .26, .1, k(5) * 6)); it.r = .32; }
    } else {
      if (k(0) < .28) return null; it.far = 3.35 + k(1) * .5; const kind = k(2);
      if (kind < .62) { it.size = .3 + k(3) * .14; body.add(mesh(G[some(low, k(4))], rock, 1, 0, 0, k(5) * 6.3), mesh(G.pebbles, rock, .6, 1.3, .4, k(6) * 6)); if (k(7) > .4) body.add(mesh(some(tufts, k(8)), blades, .8, -1.1, -.2)); it.r = 1.15; }
      else { it.size = .8; body.add(mesh(some(tufts, k(4)), blades, .75), mesh(G.pebbles, rock, .32, .28, .1, k(5) * 6)); it.r = .3; }
    }
    body.scale.setScalar(it.size); group.add(body); return it;
  }
  const hedge = (w: number, k: number) => { const o = mesh(some(hedges, pick(k)), leaf); o.scale.x = w; o.rotation.y = pick(k, 1) > .5 ? Math.PI : 0; return o; };
  const items = new Map<string, Item | null>;
  /** Keep what is near the front and let the rest go; everything appears and leaves well outside the picture. `gaps`: the places between projects, each with a number that is new on every lap. `fixed`: signs and fences, `lap` long. */
  function stock(pos: number, wide: number, gaps: { n: number; s: number }[], fixed: Fixed[], lap: number) {
    if (!since) return; const seen = new Set<string>, want = (id: string, make: () => Item | null) => { seen.add(id); if (!items.has(id)) items.set(id, make()); };
    const back = small ? 4.4 : 3.3, near = 4.4; for (let i = Math.floor((pos - wide) / back); i <= (pos + wide) / back; i++) want("back" + i, () => grow("back", i, (i + .5) * back / R));
    for (const g of gaps) want("gap" + g.n, () => grow("gap", g.n, g.s / R)); if (!small) for (let i = Math.floor((pos - 13) / near); i <= (pos + 13) / near; i++) want("near" + i, () => grow("near", i, (i + .5) * near / R));
    fixed.forEach((f, i) => { const body = f.body, s = f.s + Math.round((pos - f.s) / lap) * lap; if (!body || Math.abs(s - pos) >= wide) return;
      want(`fixed${i}`, () => { group.add(body); return { a: 0, far: f.far, size: 1, r: f.r, near: false, lamp: false, fixed: true, body }; }); items.get(`fixed${i}`)!.a = s / R; });   // one body for every lap, so only its place changes
    for (const [id, it] of items) if (!seen.has(id)) { if (it) group.remove(it.body); items.delete(id); }
  }
  /** `open`: 1 in the gallery, where stones also lie close to the visitor. `above`: 1 on the opening page, which is seen from overhead and has no signs, fences or pines. Returns the stones the sand is raked around, the ones in view first. */
  function place(pos: number, open: number, above: number, most: number): Stone[] {
    const out: (Stone & { d: number })[] = [], t = rising(), rise = since ? 1 - (1 - t) ** 3 : 0;
    for (const it of items.values()) if (it) {
      const a = it.a - pos / R, up = rise * (it.near ? open : it.fixed || it.tall ? 1 - above : 1), x = Math.sin(a) * it.far, z = -Math.cos(a) * it.far;
      it.body.visible = up > .01; it.body.position.set(x, -(1 - up) * it.size * (it.near ? .9 : 2.4), z); it.body.rotation.y = -a; if (it.r && up > .05) out.push({ x, z, r: it.r * it.size * up, glow: it.lamp ? U.dark.value : 0, d: Math.abs(a) });
    }
    return out.sort((p, q) => p.d - q.d).slice(0, most);
  }
  /** How far the garden has come up out of the sand since it loaded. */
  const rising = () => since ? Math.min(1, (performance.now() - since) / 900) : 1;
  const risen = () => failed || since > 0 && rising() >= 1;
  const day = { low: [0, 0, 0] as RGB, top: [0, 0, 0] as RGB, hills: [0, 0, 0] as RGB, sun: [0, 0, 0] as RGB, sand: [0, 0, 0] as RGB, power: 0, dark: 0 }, glass = new T.Color("#3a2c1c"), lit = new T.Color("#ffc46b").multiplyScalar(1.7);
  /** The hour follows the ring. `own` (0 to 1) is how far the sky takes on the color of the project being read, `sand`. */
  function hour(turned: number, sand: RGB, own: number, camera: T.Vector3) {
    const t = ((turned / DAY) % 1 + 1) % 1, i = Math.max(1, HOURS.findIndex(h => h.t >= t)), [a, b] = [HOURS[i - 1], HOURS[i]], k = step(t, a.t, b.t), w = .14 + own * .4;
    day.dark = a.dark + (b.dark - a.dark) * k; day.power = a.power + (b.power - a.power) * k; day.sun = mix(a.sun, b.sun, k); day.sand = mix(a.sand, b.sand, k); const shade = 1 - day.dark * .55;
    day.top = mix(mix(a.top, b.top, k), sand.map(c => c * .8 * shade) as RGB, w); day.low = mix(mix(a.low, b.low, k), mix(sand, [1, 1, 1], .35).map(c => c * shade) as RGB, w); day.hills = mix(mix(a.hills, b.hills, k), sand.map(c => c * .42 * shade) as RGB, w);
    U.top.value.set(...day.top); U.low.value.set(...day.low); U.hills.value.set(...day.hills); U.dark.value = day.dark; U.turn.value = turned / R; U.clock.value = t; sky.position.copy(camera); window.color.copy(glass).lerp(lit, clamp(day.dark * 1.3, 0, 1)); return day;
  }
  return { group, stock, place, hour, rising, risen, planted, hedge, begin };
}
