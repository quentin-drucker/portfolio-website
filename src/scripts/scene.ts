// The 3D scene: objects stand for projects on sand that is raked around them. It stays alive while pages change.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Area } from "../areas";
import { garden, type Fixed } from "./garden";
import { plinth, stone } from "./plinths";
import { signs } from "./signs";
import { toys } from "./toys";

type Vec2 = [number, number];
interface Exhibit { w: number; d: number; h: number; turn: number; near: number; top: number; [k: string]: any }
export interface Where { view: string; object: string | null; colors: string[] }
interface Options { root: string; order: string[]; about: Record<string, { area: Area; name: string; years?: string; award?: string }>; calm: boolean; first: Where; open(id: string): void; enter(): void; paint(sand: string, accent: string): void; lost(): void; raked(pixels: number, x: number): void; moving(ring: number, view: number): void; settled(): void; fronted(id: string): void }

// The visitor stands in the middle of a ring this wide. Its circumference is not the limit: objects wait in an endless queue, and only those near the front exist.
const RAKE = { w: 32, h: 20, z: -6.5, px: 64 };   // the sand that can be raked: everything a visitor can see, at this many pixels to the unit
const R = 9, GAP = 1.25, BREAK = 2.3, SLOTS = 9, TAN = .6115;   // BREAK: the wider gap between two areas, where a sign stands; SLOTS: the most objects the sand can be raked around at once; TAN: the height the camera sees at distance 1
const narrow = () => innerWidth <= 760, upright = () => narrow() && innerHeight > innerWidth;   // a phone; a phone held upright, where the name takes two lines
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

export async function createScene(stage: HTMLElement, { root, order, about, calm, first, open, enter, paint, lost, raked: scratched, moving, settled: landed, fronted }: Options) {
  await document.fonts.load("700 200px 'Familjen Grotesk'").catch(() => 0);
  let view = first.object ?? first.view, pal = first.colors.map(hex), palTo = pal.map(c => [...c]);
  const css = (c: number[]) => `rgb(${c.map(Math.round)})`;
  const small = narrow() || navigator.maxTouchPoints > 1;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.debug.checkShaderErrors = import.meta.env.DEV;
  const scene = new T.Scene, cam = new T.PerspectiveCamera(34, 1, .5, 260), el = r.domElement;
  scene.environmentIntensity = .8;
  const key = new T.DirectionalLight("#fff1dc", 3.6); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.radius = 6; key.shadow.normalBias = .02; key.shadow.bias = -.0004;
  scene.add(key, key.target);

  // Each object: block size (d = 0 makes it round), height, turn, camera distance, room above.
  const EX: Record<string, Exhibit> = {
    "photograph-to-world": { w: 1.8, d: 1.4, h: .86, turn: .3, near: 4.6, top: 1.05 },
    "swerve": { w: 3.65, d: 1.79, h: .68, turn: -.32, near: 5.3, top: .81, toy: .85 },
    "carcassonne": { w: 1.75, d: 1.75, h: .64, turn: -.35, near: 4.8, top: .8 },
    "claus-for-alarm": { w: 1.25, d: 0, h: .91, turn: -.2, near: 4.4, top: 1.35 },
    "photographs": { w: 1.3, d: 1.1, h: .78, turn: .3, near: 3.8, top: .5 },
    "jelly": { w: 1.3, d: 0, h: .74, turn: 0, near: 3.7, top: .75 },
    // The web toys.
    "feed-the-fish": { w: 1.5, d: .95, h: .66, turn: .2, near: 4, top: 1.2, toy: 1.22 },
    "walk-the-planet": { w: 1.25, d: 0, h: .66, turn: 0, near: 4, top: 1.25, toy: 1.22 },
    "slow-motion-internet": { w: 1.25, d: 0, h: .66, turn: 0, near: 4, top: 1.3, toy: 1.22 },
    "window-through-the-earth": { w: 1.3, d: 0, h: .66, turn: 0, near: 4.1, top: 1.35, toy: 1.2 },
    "stir-the-stars": { w: 1.6, d: 0, h: .66, turn: 0, near: 4, top: .4, toy: 1.22 },
    "stitch-the-sky": { w: 1.45, d: 0, h: .66, turn: -.12, near: 4, top: .75, toy: 1.22 },
    "rattle-the-desk": { w: 1.5, d: 1.25, h: .66, turn: .35, near: 4, top: .9, toy: 1.22 },
    "marble-run-music-box": { w: 1.4, d: 0, h: .66, turn: 0, near: 4.2, top: 1.4, toy: 1.22 },
    "fake-sale-detector": { w: 1.55, d: 1.05, h: .66, turn: -.2, near: 4, top: 1.2, toy: 1.22 },
    "what-a-dollar-was": { w: 1.6, d: 0, h: .66, turn: 0, near: 4, top: .6, toy: 1.22 },
    "street-names": { w: 1.6, d: 1.4, h: .66, turn: -.22, near: 4, top: .95, toy: 1.22 },
    "museum-of-one-color": { w: 1.6, d: 1.3, h: .66, turn: -.38, near: 4.1, top: 1.1, toy: 1.22 },
    "wobbly-creatures": { w: 1.6, d: 1.3, h: .66, turn: -.2, near: 4, top: 1, toy: 1.22 },
    "love-letter": { w: 1.55, d: 1.45, h: .66, turn: -.2, near: 4.1, top: 1.2, toy: 1.12 },
    "pandemic": { w: 1.5, d: 0, h: .66, turn: 0, near: 4.1, top: 1.2, toy: 1.22 },
    "catan": { w: 1.75, d: 0, h: .66, turn: 0, near: 4, top: .35, toy: 1.22 },
    "north-pole": { w: 1.7, d: 0, h: .66, turn: 0, near: 4.2, top: 1.2 },
    "cpu-scheduler": { w: 1.55, d: 1.55, h: .66, turn: .4, near: 4, top: .6, toy: 1.22 },
    "beat-the-market": { w: 1.6, d: 1.2, h: .66, turn: -.24, near: 4.1, top: 1.3, toy: 1.18 },
    "word-tectonics": { w: 1.6, d: 1.2, h: .66, turn: -.24, near: 4.1, top: 1.65, toy: 1.22 },
    "every-pixel-a-letter": { w: 1.6, d: 1.4, h: .66, turn: -.3, near: 4.1, top: 1.45, toy: 1.22 },
    "shipwrecks": { w: 1.6, d: 1.15, h: .66, turn: -.24, near: 4.1, top: .9, toy: 1.08 },
    "kitchens": { w: 1.7, d: 1.25, h: .66, turn: -.3, near: 4.2, top: 1.35, toy: 1.12 },
    "how-far-can-i-get": { w: 1.6, d: 0, h: .66, turn: 0, near: 4.1, top: 1, toy: 1.14 },
    "pixel-office-for-ai-agents": { w: 1.6, d: 1.4, h: .66, turn: -.3, near: 4.1, top: 1.6, toy: 1.14 },
    "dollhouse": { w: 1.65, d: 1.5, h: .66, turn: -.12, near: 4.1, top: .8, toy: 1.22 },
    "two-translations": { w: 1.65, d: 1.25, h: .66, turn: -.16, near: 4.1, top: 1, toy: 1.22 }
  }, all = order.filter(id => EX[id]).map(id => EX[id]);
  // Each object's place in the queue, measured along the ring. The queue is LOOP long and starts over at its end.
  let LOOP = 0; for (const id in EX) EX[id].id = id; for (const e of all) { e.wide = Math.cos(e.turn) * e.w + (e.d ? Math.abs(Math.sin(e.turn)) * e.d : 0); e.area = about[e.id].area; e.s = LOOP + e.wide / 2; e.gap = about[order.filter(id => EX[id])[(all.indexOf(e) + 1) % all.length]].area === e.area ? GAP : BREAK; LOOP += e.wide + e.gap; }
  const off = (s: number, from: number) => { const x = (s - from) % LOOP; return x > LOOP / 2 ? x - LOOP : x < -LOOP / 2 ? x + LOOP : x; };

  

  const STONES = small ? 7 : 14;   // the most garden stones the sand is raked around
  /* Sand. Grooves follow the distance to the nearest object, then circle the visitor. */
  const U = { bg: { value: new T.Vector3 }, ex: { value: Array.from({ length: SLOTS }, () => new T.Vector4) }, tr: { value: Array.from({ length: SLOTS }, () => new T.Vector4) }, rs: { value: new T.Vector2(1, 0) }, name: { value: null as T.Texture | null }, nr: { value: new T.Vector4 }, rake: { value: null as T.Texture | null }, rk: { value: 0 }, nm: { value: 1 }, rr: { value: new T.Vector4 }, flat0: { value: 9 }, ctr: { value: new T.Vector2 }, far: { value: 16 }, st: { value: Array.from({ length: STONES }, () => new T.Vector4(999, 999, 0, 0)) }, low: { value: new T.Vector3 }, hills: { value: new T.Vector3 }, lit: { value: new T.Vector3(1, 1, 1) } };
  const sand = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: `varying vec2 w;void main(){w=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*viewMatrix*vec4(w.x,0.,w.y,1.);}`, fragmentShader: `
    varying vec2 w;uniform vec3 bg;uniform vec4 ex[${SLOTS}];uniform vec4 tr[${SLOTS}];uniform sampler2D name,rake;uniform vec4 nr,rr;uniform vec2 rs;uniform float rk,flat0,far,nm;uniform vec2 ctr;uniform vec4 st[${STONES}];uniform vec3 low,hills,lit;
    float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y);}
    float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float O,Q;   // how far the nearest object is, and the nearest garden stone
    vec2 field(vec2 p){float d=9.,e=9.;for(int i=0;i<${SLOTS};i++){vec2 q=p-ex[i].xy;float s=tr[i].x,c=tr[i].y;q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
      float rd=min(ex[i].z,ex[i].w),m=tr[i].w>.5?length(q)-ex[i].z:length(max(abs(q)-ex[i].zw+.02,0.))-.02;
      e=min(e,m-tr[i].z);float h=clamp(.5+.5*(d-m)/.7,0.,1.);d=mix(d,m,h)-.7*h*(1.-h);}
      O=d;Q=9.;for(int i=0;i<${STONES};i++){float m=length(p-st[i].xy)-st[i].z;Q=min(Q,m);e=min(e,m-min(.62,st[i].z*.55+.12));float h=clamp(.5+.5*(d-m)/.4,0.,1.);d=mix(d,m,h)-.4*h*(1.-h);}return vec2(d,e);}
    const float K=6.28318/.17;
    float line(float x){float s=sin(x*K);return s*.75+s*s*.45;}
    float Y;float txt(vec2 p){vec2 u=(p-nr.xy)/nr.zw+.5;vec2 k=nm<.01||any(greaterThan(abs(u-.5),vec2(.5)))?vec2(0.,.5):texture2D(name,vec2(u.x,1.-u.y)).rg;Y=k.y;return k.x;}   // 1 in a letter, .5 on the smooth band around it; Y is the light there
    float soft(vec2 u){vec2 e=vec2(${(5 / RAKE.w / RAKE.px).toFixed(6)},0.),f=vec2(0.,${(5 / RAKE.h / RAKE.px).toFixed(6)});u.y=1.-u.y;return (texture2D(rake,u+e).a+texture2D(rake,u-e).a+texture2D(rake,u+f).a+texture2D(rake,u-f).a)*.25;}
    // Where the raked sand ends on the opening page it is closed by a carved border: two cords braided around pearls between rails, and a rosette under the name.
    float cord(float d,float r){float k=1.-d*d/(r*r);return max(k,0.);}
    float braid(vec2 p){float y=p.y-flat0-.56;if(abs(y)>.56)return 0.;float r=length(vec2(p.x,y));
      float a=p.x*3.14159/.44,b=.17*sin(a),n=sqrt(1.+pow(1.214*cos(a),2.)),u=abs(y-b)/n,l=abs(y+b)/n;if(cos(a)<0.){float t=u;u=l;l=t;}   // u is the cord on top here, l the one passing under
      float h=max(cord(u,.066),cord(l,.066)*smoothstep(.066,.1,u));h=max(h,cord(length(vec2((fract(a/3.14159)-.5)*.44,y)),.052));
      h=max(h,max(cord(abs(abs(y)-.33),.04),.6*cord(abs(abs(y)-.425),.022)));
      if(r<.56){float th=atan(p.x,y),petal=cord(r-.27,.15)*sqrt(abs(cos(th*6.)));h=mix(max(max(petal,cord(r,.095)),cord(r-.47,.045)),h,smoothstep(.52,.54,r));}
      return h*2.1;}
    vec2 F;float X,M;   // what height() last found; M is how much of it the visitor raked
    float height(vec2 p,float fade){vec2 f=field(p);float t=txt(p);F=f;X=t;M=0.;float ring=1.-smoothstep(-.02,.02,f.y);
      float h=mix(line(length(p)+.1*smoothstep(2.,5.,length(p))*sin(5.*atan(p.x,-p.y))),line(f.x),ring)*fade*smoothstep(.0,.09,f.x)*smoothstep(.0,.08,abs(f.y))+.95*exp(-pow(f.y/.045,2.))*fade;   // the seam between two patterns is one clean ridge
      h*=1.-smoothstep(flat0-.12,flat0+.12,p.y)*nm;if(nm>.01)h+=braid(p)*nm*fade;h*=1.-smoothstep(.06,.42,t)*nm;
      vec2 u=(vec2(p.x*rs.x-p.y*rs.y,p.y*rs.x+p.x*rs.y)-rr.xy)/rr.zw+.5;if(rk>0.&&all(lessThan(abs(u-.5),vec2(.5)))){vec4 k=texture2D(rake,vec2(u.x,1.-u.y));M=smoothstep(0.,1.,min(2.*soft(u)-k.a,k.a))*rk*(1.-smoothstep(.06,.42,t)*nm);h=mix(h,(k.r/max(k.a,.01)-.5)*2.7*fade,M);}
      return h;}
    void main(){float px=max(length(dFdx(w)),length(dFdy(w))),fade=1.-smoothstep(.045,.11,px),e=max(.008,px*.6);
      vec2 g=vec2(height(w+vec2(e,0.),fade),height(w+vec2(0.,e),fade));float h=height(w,fade);g=(g-h)/e;
      float s=dot(g,normalize(vec2(.62,-.78)))*.0052;s=clamp(s,-.36,.24)+M*fade*(h-.3)*.08;   // raked grooves stay visible even where they run toward the light
      
      float gr=(grain(w*95.)-.5)*.1*(1.-smoothstep(.006,.02,px))+(grain(w*31.)-.5)*.035*(1.-smoothstep(.02,.05,px))+(grain(w*.9)-.5)*.05;
      float d=F.x,t=X,ao=min(smoothstep(-.05,.42,O),mix(.62,1.,smoothstep(-.42,.1,Q)));vec3 deep=bg/max(bg.r,max(bg.g,bg.b));deep*=deep;
      
      // nearest the visitor the sand pales to parchment, keeping a little of its color. Seen from above, that is the bottom of the screen, and the top is far away
      float D=length(w-cameraPosition.xz),V=(w.y-cameraPosition.z)/(cameraPosition.y*${TAN / 2});vec3 base=mix(bg,mix(vec3(.965,.92,.8),bg/max(bg.r,max(bg.g,bg.b)),.22),.95*mix(1.-smoothstep(.5,.98,D/length(cameraPosition.xz-vec2(0.,-${R}.))),smoothstep(-.35,.95,V),nm));
      vec3 c=base*(1.+s+gr);c=mix(c,c*c*.62,clamp(-s*1.1,0.,1.));c=mix(c,base*(1.+gr+(Y-.5)*.62),smoothstep(.06,.42,t)*nm);c=mix(c,(deep*.86+.08)*(.07+.8*Y)*(1.+gr*1.6),smoothstep(.58,.88,t)*nm);c*=mix(deep*.52,vec3(1.),ao);
      float f=1.-smoothstep(far*.5,far,length((w-ctr)*vec2(.8,1.)));f=mix(1.,f,nm);
      // farther off the sand takes on the color of the hills, then disappears in their mist; lanterns warm it at night
      vec3 lamp=vec3(0.);for(int i=0;i<${STONES};i++){float q=length(w-st[i].xy);lamp+=st[i].w*exp(-q*1.25);}
      vec3 g3=mix(base,c,f)*mix(lit,vec3(1.),nm);g3=mix(g3,g3*mix(vec3(1.),hills/max(max(hills.r,max(hills.g,hills.b)),.01),.42)*.86,smoothstep(11.,30.,D)*(1.-nm));g3*=mix(vec3(1.),deep*.34+.42,(1.-smoothstep(-1.15,.05,V))*nm);g3*=1.+(.13*(grain(w*vec2(.12,.5))-.5)+.1*(grain(w*vec2(.5,1.9)+9.)-.5))*smoothstep(14.,30.,D)*(1.-nm);g3+=min(lamp,1.)*vec3(1.,.62,.26)*(.3+c*.5)*(1.-nm)*.62;
      gl_FragColor=vec4(mix(g3,low,(1.-exp(-pow(max(D-16.,0.)/58.,1.35)))*(1.-nm)),1.);}` }));
  sand.frustumCulled = false; scene.add(sand);
  const shade = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: "#2a1408", opacity: .5 })); shade.position.y = .004; shade.receiveShadow = true; scene.add(shade);

  // The name, cut into the ground.
  const tl = new T.TextureLoader;
  // Its letters and the light on them are baked (scripts/make-opening.py): one line on wide screens, two on narrow ones.
  let named: Promise<unknown> = Promise.resolve();
  function writeName(file: string, z: number, w: number, h: number) {
    named = new Promise<void>(done => { const t = tl.load(`${root}textures/${file}.webp`, () => { U.name.value?.dispose(); U.name.value = t; wake(300); done(); }, undefined, () => done()); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; });
    U.nr.value.set(0, z + h / 2, w, h); return z + h;
  }
  // The visitor's own raking. It settles again a few seconds after the last stroke.
  const RW = RAKE.w * RAKE.px, RH = RAKE.h * RAKE.px, rakeC = Object.assign(document.createElement("canvas"), { width: RW, height: RH }), rx = rakeC.getContext("2d")!, rakeT = new T.CanvasTexture(rakeC); rakeT.colorSpace = T.NoColorSpace; rakeT.generateMipmaps = false; rakeT.minFilter = T.LinearFilter; rakeT.premultiplyAlpha = true; U.rake.value = rakeT; U.rr.value.set(0, RAKE.z, RAKE.w, RAKE.h);
  // A flat head of seven teeth is pulled along behind the pointer, as on a string, so it turns smoothly. Its grooves have the same shape as the rest of the sand.
  const TOOTH = .17 * RAKE.px, HALF = 3.5 * TOOTH, REACH = 24;
  const one = Object.assign(document.createElement("canvas"), { width: 32, height: 1 }), line = one.getContext("2d")!;   // one groove, repeated across the head
  for (let k = 0; k < 32; k++) { const s = Math.sin((k / 32 - .25) * Math.PI * 2), g = Math.round(((s * .75 + s * s * .45) / 2.7 + .5) * 255); line.fillStyle = `rgb(${g},${g},${g})`; line.fillRect(k, 0, 1, 1); }
  const grooves = rx.createPattern(one, "repeat")!;
  // Strokes ease in and out of the sand over FADE. The part still fading out is redrawn each frame; the rest is kept in `done`.
  interface Pull { q: number[]; m: number[]; far: number }
  const FADE = 64, done = Object.assign(document.createElement("canvas"), { width: RW, height: RH }).getContext("2d")!;
  let raked = 0, tip: Vec2 | null = null, head: { x: number; y: number; dx: number; dy: number } | null = null, pulls: Pull[] = [], length = 0, fresh = false, laid = 0;   // laid: where the ring stood when the raking was drawn. It turns with the ring from there
  function rake(p) {
    if (Math.abs(goal - pos) > .03) { if (head) lift(); return false; }   // the rake is lifted while the ring turns
    if (!head && laid !== pos) relay();
    const x = (p.x / RAKE.w + .5) * RW, y = ((p.z - RAKE.z) / RAKE.h + .5) * RH, from = tip ?? [x, y], n = Math.ceil(Math.hypot(x - from[0], y - from[1]) / 7); tip = [x, y]; head ??= { x, y, dx: 0, dy: 0 };
    for (let i = 1; i <= n; i++) {
      const vx = from[0] + (x - from[0]) * i / n - head.x, vy = from[1] + (y - from[1]) * i / n - head.y, l = Math.hypot(vx, vy); if (l <= REACH) continue;
      const dx = vx / l, dy = vy / l, hx = head.x + dx * (l - REACH), hy = head.y + dy * (l - REACH), turned = head.dx * dx + head.dy * dy < .8, ox = turned ? dx : head.dx, oy = turned ? dy : head.dy;
      pulls.push({ q: [head.x, head.y, ox, oy, hx, hy, dx, dy], m: [-dy * TOOTH / 32, dx * TOOTH / 32, dx, dy, hx + dy * HALF, hy - dx * HALF], far: length += l - REACH });
      head = { x: hx, y: hy, dx, dy }; raked = performance.now(); fresh = true;
    }
    if (fresh) { U.rk.value = 1; wake(8500); }
    return true;
  }
  function pull(c: CanvasRenderingContext2D, { q: [ax, ay, ox, oy, hx, hy, dx, dy], m, far }: Pull, end = 1) {
    const a = Math.min(1, far / FADE, end), b = a < 1 ? 0 : 1.5, bx = ax - ox * b, by = ay - oy * b;   // solid parts overlap a little, so no seam shows
    grooves.setTransform(new DOMMatrix(m)); c.globalAlpha = a; c.fillStyle = grooves; c.beginPath(); c.moveTo(bx + oy * HALF, by - ox * HALF); c.lineTo(bx - oy * HALF, by + ox * HALF); c.lineTo(hx - dy * HALF, hy + dx * HALF); c.lineTo(hx + dy * HALF, hy - dx * HALF); c.fill(); c.globalAlpha = 1;
  }
  function drawRake() {
    fresh = false; while (pulls.length && pulls[0].far <= length - FADE) pull(done, pulls.shift()!);
    rx.clearRect(0, 0, RW, RH); rx.drawImage(done.canvas, 0, 0); for (const p of pulls) pull(rx, p, (length - p.far) / FADE); rakeT.needsUpdate = true;
  }
  function lift() { if (fresh) drawRake(); done.clearRect(0, 0, RW, RH); done.drawImage(rakeC, 0, 0); pulls = []; length = 0; tip = head = null; }   // keep what is there and start a new stroke

  /** Draw what is left of the raking again where it lies now, so a new stroke can join it. */
  function relay() {
    const t = (pos - laid) / R, y = (.5 - RAKE.z / RAKE.h) * RH; laid = pos; if (!raked) return;
    done.clearRect(0, 0, RW, RH); done.save(); done.translate(RW / 2, y); done.rotate(-t); done.translate(-RW / 2, -y); done.drawImage(rakeC, 0, 0); done.restore(); drawRake();
  }

  /* Materials and models */
  const tex = (n, srgb, rep = 1) => { const t = tl.load(`${root}textures/${n}.webp`, () => wake()); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pbr = (n, rep, o = {}) => new T.MeshPhysicalMaterial({ map: tex(n + "-Diffuse", true, rep), normalMap: tex(n + "-nor_gl", false, rep), roughnessMap: tex(n + "-arm", false, rep), roughness: 1, ...o });
  const plaster = new T.MeshStandardMaterial({ roughness: .92, envMapIntensity: .8 });
  const ivory = new T.Color("#f4ecdc"), land = garden(small, R, root, n => glb(n), async o => { await prepare(o); await nearby; }, () => { stocked = false; wake(2500); }); scene.add(land.group); scene.fog = new T.Fog("#ffffff", 14, 62);
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = {}, glb = async n => (await (files[n] ??= gl.loadAsync(`${root}models/${n}.glb`).catch(() => gl.loadAsync(`${root}models/${n}.glb`)))).scene.clone();
  const place = async (g, n, s, x = 0, y = 0, z = 0, ry = 0, tint = "") => { const o = await glb(n); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry; o.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true;
    if (m.material.transmission) Object.assign(m.material, { transmission: 0, color: new T.Color("#10151c"), transparent: true, opacity: .55, depthWrite: false });   // see-through glass draws the whole scene twice, too much for a lens
    if (tint) { m.material = m.material.clone(); m.material.color.set(tint); } } }); g.add(o); return o; };
  const image = async n => { const t = await tl.loadAsync(`${root}textures/${n}.webp`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  const marks = signs(color => pbr("wood", 1, { color }));
  const make: Record<string, (g: any, e: any) => Promise<void>> = {
    async "photograph-to-world"(g) {
      const art = await image("sip-world"), W = 180, H = 120, c = Object.assign(document.createElement("canvas"), { width: W + 1, height: H + 1 }), x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(art.image, 0, 0, W + 1, H + 1);
      const d = x.getImageData(0, 0, W + 1, H + 1).data, geo = new T.PlaneGeometry(1.5, .85, W, H), q = geo.attributes.position; geo.rotateX(-Math.PI / 2);
      let l = Float32Array.from({ length: q.count }, (_, i) => (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255);
      for (let n = 0; n < 5; n++) for (const [step, size, at] of [[1, W, i => i % (W + 1)], [W + 1, H, i => i / (W + 1) | 0]] as [number, number, (i: number) => number][]) l = l.map((v, i) => (l[at(i) ? i - step : i] + 2 * v + l[at(i) < size ? i + step : i]) / 4);   // smoothed by hand: Safari ignores a canvas blur
      for (let i = 0; i < q.count; i++) { const X = i % (W + 1), Y = i / (W + 1) | 0, e = clamp(Math.min(X, W - X, Y, H - Y) / 14, 0, 1); q.setY(i, .01 + e * e * (3 - 2 * e) * l[i] * .42); }
      geo.computeVertexNormals(); add(g, geo, new T.MeshStandardMaterial({ map: art, roughness: .95 }), 0, 0, .2);
      const wood = pbr("wood", 1, { color: "#7d5c46" }), b = .05, h = .72, w = h * art.image.width / art.image.height, f = new T.Group; f.position.set(0, .02, -.46); f.rotation.x = -.13; g.add(f);
      add(f, new T.BoxGeometry(w + b * 2, b, .06), wood, 0, b / 2); add(f, new T.BoxGeometry(w + b * 2, b, .06), wood, 0, h + b * 1.5); for (const s of [-1, 1]) add(f, new T.BoxGeometry(b, h, .06), wood, s * (w + b) / 2, b + h / 2);
      add(f, new T.BoxGeometry(w, h, .02), new T.MeshStandardMaterial({ map: art, roughness: .5 }), 0, b + h / 2);
    },
    async "swerve"(g) {
      add(g, new T.BoxGeometry(4.24, .03, 2.04), pbr("asph", 2, { color: "#9a9ca0" }), 0, .015).castShadow = false;
      const white = new T.MeshStandardMaterial({ color: "#e4e1d8", roughness: .7 }); for (let i = 0; i < 6; i++) add(g, new T.BoxGeometry(.5, .004, .17), white, 1.78, .032, -.82 + i * .328).castShadow = false;
      const o = new T.Group, car = await place(o, "tesla", 1), box = new T.Box3().setFromObject(o, true);
      const s = 3.15 / (box.max.z - box.min.z), m = box.getCenter(new T.Vector3);
      car.position.set(-m.x, -box.min.y, -m.z); o.scale.setScalar(s); o.rotation.y = Math.PI / 2; o.position.set(-.35, .03, 0);
      o.traverse((x: any) => { if (x.isMesh && /^(carpaint|White)$/.test(x.material.name)) x.material.color.set("#0b2350"); if (x.isMesh && x.material.transparent) { x.castShadow = false; Object.assign(x.material, { color: new T.Color("#0c1014"), opacity: .72, roughness: .04, metalness: 0, depthWrite: false }); } }); g.add(o);
    },
    async "carcassonne"(g) {
      add(g, new RoundedBoxGeometry(1.62, .1, 1.62, 4, .02), pbr("wood", 1), 0, .05);
      add(g, new T.BoxGeometry(1.4, .04, 1.4), new T.MeshStandardMaterial({ map: await image("board"), roughness: .9 }), 0, .12);
      const y = .14; await Promise.all([place(g, "carc-meeple", .27, -.42, y, .42, .3, "#a51616"), place(g, "carc-meeple", .27, .5, y, .28, -.5, "#1c4f9c"), place(g, "carc-keep", .15, .06, y, -.42), ...[[-.16, -.24, .4], [.2, -.18, 2.2], [-.17, -.5, 1.4], [.33, -.44, .2], [.06, -.12, 3.1]].map(p => place(g, "carc-house", .1, p[0], y, p[1], p[2])), place(g, "carc-cottage", .11, .56, y, -.12, 1), ...[[-.6, -.1], [-.55, .1], [-.14, .5], [.12, .56], [-.62, -.52]].map(p => place(g, "carc-tree", .13, p[0], y, p[1])), ...[[.03, .3], [-.24, .1], [.62, .6]].map(p => place(g, "carc-tree-tall", .13, p[0], y, p[1]))]);
    },
    async "claus-for-alarm"(g) { await place(g, "claus", .78, 0, 0, 0, Math.PI); },
    async "north-pole"(g) {   // the game's own models, on a round of snow
      const snow = new T.CylinderGeometry(.76, .8, .07, 72, 1), p = [["claus", .82, .06, .2, Math.PI + .1], ["yeti", .46, -.36, -.24, Math.PI + .35], ["prop_pine", .5, .42, -.38, 0], ["prop_pine", .36, -.05, -.55, 1], ["gift", .5, .5, .22, .4], ["candy_cane", .5, -.42, .32, -.3]] as [string, number, number, number, number][];
      add(g, snow, new T.MeshStandardMaterial({ color: "#eef5ff", roughness: .9 }), 0, .035); await Promise.all(p.map(([n, s, x, z, a]) => place(g, "np-" + n, s, x, .07, z, a)));
    },
    async "photographs"(g) { await place(g, "camera", 4.6, .13, 0, -.3); },
    async "jelly"(g) {
      const pts = [new T.Vector2(0, 0), new T.Vector2(.36, 0)]; for (let i = 32; i >= 0; i--) { const a = i / 32 * Math.PI / 2; pts.push(new T.Vector2(Math.sin(a) ** .6 * .39, .01 + Math.cos(a) ** .72 * .56)); }
      const flute = new T.LatheGeometry(pts, 96), q = flute.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + .035 * Math.cos(Math.atan2(z, x) * 12) * clamp((.5 - y) * 4, 0, 1); q.setX(i, x * k); q.setZ(i, z * k); } flute.computeVertexNormals();
      const m = add(g, flute, small || !ahead ? new T.MeshPhysicalMaterial({ color: "#c3122a", roughness: .06, clearcoat: 1 }) : new T.MeshPhysicalMaterial({ color: "#ff5a63", roughness: .05, transmission: 1, thickness: .55, ior: 1.36, attenuationColor: new T.Color("#d00a22"), attenuationDistance: .28, clearcoat: 1 }), 0, .03);
      add(g, new T.CylinderGeometry(.47, .42, .03, 64), new T.MeshPhysicalMaterial({ color: "#f3eee6", roughness: .25, clearcoat: 1 }), 0, .015); g.userData.jelly = m;
    }
  };
  for (const id in toys) make[id] = async (g: T.Group) => toys[id](g, { add, small, wood: () => pbr("wood", 1) });

  const blank = plinth(1, 0, .6, "flutes"), hits: T.Mesh[] = []; let wired = false;
  order.filter(id => EX[id]).forEach((id, i) => {
    const e = EX[id], base = new T.Group, spin = new T.Group; base.rotation.y = e.turn; scene.add(base);
    e.foot = add(base, blank, e.block = stone(plaster.clone(), .8)); e.style = (e.d ? ["panels", "flutes", "courses"] : ["flutes", "twist", "reeds"])[i % 3]; spin.position.y = e.h; spin.scale.setScalar(e.toy ?? 1); base.add(spin);
    const hit = new T.Mesh(new T.BoxGeometry(e.w, e.h + e.top, e.d || e.w), new T.MeshBasicMaterial); hit.position.y = (e.h + e.top) / 2; hit.visible = false; hit.userData.id = id; base.add(hit); hits.push(hit);
    base.name = id; Object.assign(e, { i, id, root: base, spin, label: null, yaw: 0, yawTo: 0, off: 99, x: 0, z: -R, run: 0, asked: false, up: 0, ready: false, ring: .62 });
  });
  // A sign stands before each area and its fence runs behind it.
  const fixed: (Fixed & { area: Area; hedge?: boolean; make(): T.Object3D | null })[] = [];
  all.forEach((e, i) => {
    const next = all[(i + 1) % all.length]; if (e.gap === GAP) return; const group: Exhibit[] = []; for (let k = 1; k <= all.length; k++) { const n = all[(i + k) % all.length]; if (n.area !== next.area) break; group.push(n); }
    fixed.push({ area: next.area, s: e.s + e.wide / 2 + BREAK / 2, far: R + .25, r: .34, make: () => marks.sign(next.area) });
    const last = group[group.length - 1], side = next.area === "senior" ? .55 : .3, from = next.s - next.wide / 2 - side, long = last.s + last.wide / 2 + side - from, far = R + 2.15, n = Math.max(1, Math.round(long * far / R / 1.35)), w = 2 * far * Math.tan(long / n / R / 2);
    for (let k = 0; k < n; k++) fixed.push({ area: next.area, s: from + long * (k + .5) / n, far, r: 0, hedge: next.area === "art", make: () => next.area === "art" ? land.hedge(w, k) : marks.fence(next.area, w, k) });
    if (next.area === "senior") for (const s of [from, from + long]) fixed.push({ area: next.area, s, far, r: 0, make: marks.ropeEnd });
    if (group.length > 5) { const m = group[group.length / 2 - 1 | 0]; m.taken = true; fixed.push({ area: next.area, s: m.s + m.wide / 2 + GAP / 2, far: R + .95, r: .3, make: () => marks.sign(next.area, true) }); }   // a reminder halfway through a long area
  });
  const light = new HDRLoader().loadAsync(`${root}textures/studio.hdr`).then(h => { h.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(r); scene.environment = pm.fromEquirectangular(h).texture; pm.dispose(); h.dispose(); wake(); }).catch(e => console.warn("Studio light did not load", e));
  // Compile in the background, twice: for the screen, and for the hidden picture that see-through materials look into. Without the extension (Firefox) it would only hold the page up.
  const spare = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  // Without this extension (Firefox) every shader is made while the page waits, so nothing there may use `transmission`, which needs a second version of them all.
  const ahead = r.extensions.has("KHR_parallel_shader_compile"), prepare = async (o: T.Object3D) => { if (!ahead) return; const shown = r.compileAsync(o, cam, scene); r.setRenderTarget(spare); const seen = r.compileAsync(o, cam, scene); r.setRenderTarget(null); await Promise.all([shown, seen]); };
  const scrap = (g: T.Object3D) => g.traverse((o: any) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material ?? []].flat()) { for (const t of Object.values(m)) if ((t as any)?.isTexture) (t as T.Texture).dispose(); m.dispose(); } });
  const fill = async (id: string) => {
    const e = EX[id], g = new T.Group, run = e.run; e.asked = true; if (e.foot.geometry === blank) e.foot.geometry = plinth(e.w, e.d, e.h, e.style);   // carved when it is first needed
    if (!e.marked) {   // its plate, and a plaque for the multi-year projects or a rosette for a winner
      e.marked = true; const { name, years, award } = about[id], m = marks.plate(e.area, e.w, e.d, e.h, years); light.then(() => prepare(m)).then(() => { e.root.add(m); wake(); });
      if (e.area === "senior" || award) { const g = new T.Group; g.name = id; g.add(award ? marks.rosette(e.wide, e.d || e.w) : marks.plaque(name, e.wide, Math.cos(e.turn) * e.d + Math.abs(Math.sin(e.turn)) * e.w)); light.then(() => prepare(g)).then(() => { scene.add(g); e.plaque = g; wake(); }); }
    }
    await make[id](g, e).then(() => light).then(() => prepare(g)).catch((err: unknown) => console.warn(`Object ${id} did not load`, err));
    for (const f in files) delete files[f];   // the parsed files are only shared within one object
    if (run !== e.run) return scrap(g);   // it left the ring while it was loading
    e.spin.add(g); Object.assign(e.spin.userData, g.userData); e.ready = true; wire(wired); wake(2500);
  };
  const drop = e => { e.run++; e.asked = e.ready = false; e.up = 0; scrap(e.spin); e.spin.clear(); e.spin.userData = {}; };
  let ownFirst = true;
  /** How far along the ring objects are kept: what the picture shows and about one more on each side. */
  const reach = () => EX[view] ? 4.8 : view === "opening" ? (narrow() ? 5 : 8.6) : Math.min(11, Math.atan(TAN / 2 * W / H) * 1.12 * R + 3.4);
  function stock() {
    if (ownFirst) return; const far = reach();
    for (const e of all) if (e.asked && Math.abs(off(e.s, goal)) > far && Math.abs(off(e.s, pos)) > far) drop(e);
    for (const e of [...all].sort((a, b) => Math.abs(off(a.s, goal)) - Math.abs(off(b.s, goal)))) if (!e.asked && Math.abs(off(e.s, goal)) <= far) fill(e.id);
  }

  // Behind the opening screen everything takes its place at once, unseen.
  const veiled = () => !!document.querySelector("#dawn:not(.open)"), fog = Object.assign(new Image, { src: `${root}textures/mist.webp` }); let foggy = false; fog.decode().catch(() => {}).then(() => foggy = true);
  /** How much of the first picture stands, from 0 to 1: the objects in view, the garden with its signs, and the mist. */
  const built = () => { const near = all.filter(e => Math.abs(off(e.s, goal)) <= reach()), done = near.filter(e => e.up > .97).length; return (done + +land.risen() + +foggy) / (near.length + 2); };

  /* Camera and layout */
  const cur = { p: new T.Vector3, t: new T.Vector3, ox: 0, oy: 0 }, to = { p: new T.Vector3, t: new T.Vector3, ox: 0, oy: 0 };
  let W = 1, H = 1, pos = 0, goal = 0, lean = 0, front = EX.swerve, mx = 0, my = 0, until = 0, running = false, last = 0, wob = 0, hot: string | null = null, grab = false, was: number | null = null, warm = false, turning = false, stocked = false, inked = 0, going = false;
  function layout() {
    const nr = narrow(), up = upright(), now = +nr + +up; if (now === was) return; was = now;
    U.flat0.value = up ? writeName("name-narrow", -5.7, 5.7, 2.756) + .1 : writeName("name", -5, 12.4, 1.362) + .1;
    key.position.set(-6, 9.5, -4.4).add(key.target.position.set(0, 0, -6)); Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 28 });
    U.ctr.value.set(0, 0); U.far.value = nr ? 24 : 21;
    hint = nr ? "Swipe to turn" : "Scroll or drag to turn. Drag the sand to rake it."; r.shadowMap.needsUpdate = true; tellHint();
  }
  let hint = ""; const tellHint = () => { const p = document.getElementById("hint"); if (p) p.textContent = hint; };
  /** Bring an object to the front, the short way around. */
  function turnTo(e) { goal += off(e.s, goal); front = e; fronted(e.id); aim(); }
  const nearest = () => all.reduce((a, b) => Math.abs(off(b.s, goal)) < Math.abs(off(a.s, goal)) ? b : a);
  const turn = (step: number): HTMLElement | null => { const e = all[(front.i + step + all.length) % all.length]; turnTo(e); return e.label; };
  // How far the gallery steps back. Wide screens show the front object and both neighbors whole, and cut through the next one on each side.
  const away = () => {
    const wide = TAN / 2 * W / H; if (narrow()) return Math.max(9, (front.wide + .9) / wide / 2);
    const show = (s: number) => (R * Math.sin(s / R) / wide - .986 * (1.3 - R + R * Math.cos(s / R))) / .994;   // the distance at which the picture ends s along the ring
    const [a, b] = [1, -1].map(d => { const n = (k: number) => all[(front.i + d * k + all.length) % all.length].wide, one = front.wide / 2 + (d > 0 ? front.gap : all[(front.i - 1 + all.length) % all.length].gap) + n(1); return [one + .15, one + GAP + n(2) * .4]; });
    return clamp(Math.max(show(a[0]), show(b[0]), (show(a[1]) + show(b[1])) / 2), 8.3, 13.5);
  };
  function aim() {
    const e = EX[view], nr = narrow();
    to.ox = e && !nr ? Math.min(W * .47, 680) / 2 : 0; to.oy = e && nr ? H * .235 : 0;   // on a phone the object stands between the buttons in the sky and the panel
    const as = (W - to.ox * 2) / (H - to.oy * 2);
    if (view === "opening") { const up = upright(), k = up ? 7.4 / (TAN * W / H) : Math.max(18 / (TAN * W / H), 12.6 / TAN), z = up ? -3.6 : -5.3; to.t.set(0, 0, z); to.p.set(0, k, z + .02); }
    else if (e) { const k = nr ? Math.max((e.w * 1.1 + .5) / (TAN * W / H), (e.h + e.top + .7) / clamp(.387 - 123 / H, .13, .245)) : Math.max(e.near + .5, (e.h + e.top) * 2.75) * Math.max(1, 1.25 / as); to.t.set(0, (e.h + e.top) * (nr ? .5 : .4), -R); to.p.set(.2 * k, to.t.y + k * .21, -R + k * .97); }
    else { const k = away(); to.t.set(0, .72, 1.3 - R); to.p.set(mx * .9, .72 + k * .165 - my * .35, 1.3 - R + k * .98); }
    stock(); wake();
  }
  // A device that cannot keep up draws fewer pixels, in up to three steps, and stays there.
  let sharp = Math.min(devicePixelRatio, small ? 1.5 : 1.75), slow = 0, drawn = 0;
  function pace(ms: number) {
    if (ms > 250 || document.hidden || all.some(e => e.asked && !e.ready)) return; slow += ms; if (++drawn < 40) return;
    if (slow / drawn > 27 && sharp > .75) { sharp = Math.max(.75, sharp * .78); r.setPixelRatio(sharp); wake(); } slow = drawn = 0;
  }
  function size() { W = innerWidth; H = innerHeight; r.setPixelRatio(sharp); r.setSize(W, H); cam.aspect = W / H; layout(); aim(); }
  function wake(ms = 1600) { until = Math.max(until, performance.now() + ms); if (warm && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  const v = new T.Vector3, spareTr = new T.Vector4;
  function frame(n) {
    if (gone) return;
    const dt = Math.min(.05, (n - last) / 1e3); if (going) pace(n - last); going = true; last = n; const k = calm ? 1 : 1 - Math.exp(-dt * 3), q9 = calm ? 1 : 1 - Math.exp(-dt * 9); let busy = false;
    const went = cur.p.distanceTo(to.p); cur.p.lerp(to.p, k); cur.t.lerp(to.t, k); for (const q of ["ox", "oy"]) cur[q] += (to[q] - cur[q]) * k;
    cam.position.copy(cur.p); cam.lookAt(cur.t); cam.setViewOffset(W, H, cur.ox, cur.oy, W, H); cam.updateMatrixWorld();
    const n0 = U.nm.value; U.nm.value += ((view === "opening" ? 1 : 0) - n0) * k; if (Math.abs(U.nm.value - n0) > 1e-3) busy = true;
    let d = 0; pal = pal.map((c, i) => c.map((x, j) => { d += Math.abs(palTo[i][j] - x); return x + (palTo[i][j] - x) * k; })); if (d > .3) { paint(css(pal[0]), css(pal[1])); busy = true; }
    const [cr, cg, cb] = pal[0].map(x => x / 255); U.bg.value.set(cr, cg, cb); plaster.color.setRGB(cr, cg, cb, T.SRGBColorSpace);
    const p0 = pos, q0 = lean; pos += (goal - pos) * (calm ? 1 : grab ? 1 : 1 - Math.exp(-dt * 5)); if (Math.abs(goal - pos) < 1e-3) pos = goal; lean += ((view === "gallery" ? 1.3 : 0) - lean) * k;
    if (pos !== p0 || Math.abs(lean - q0) > 1e-3) { r.shadowMap.needsUpdate = true; busy = true; stock(); }
    if (dt && !calm) { moving((pos - p0) / dt, (went - cur.p.distanceTo(to.p)) / dt); if (Math.abs(goal - pos) > .5) turning = true; else if (turning && !grab && Math.abs(goal - pos) < .45) { turning = false; if (view === "gallery") landed(); } }
    const far = reach() + 1.5; let slot = 0;
    if (mist.style.opacity !== String(U.nm.value)) mist.style.opacity = String(U.nm.value);
    U.rs.value.set(Math.cos((pos - laid) / R), Math.sin((pos - laid) / R));
    for (const e of all) { e.off = off(e.s, pos); const a = e.off / R, q = R - lean * Math.exp(-e.off * e.off / 3); e.x = Math.sin(a) * q; e.z = -Math.cos(a) * q; e.root.position.x = e.x; e.root.position.z = e.z; e.root.visible = e.up > 0 || e.ready; }
    for (const e of [...all].sort((a, b) => a.off - b.off)) if (e.up > .01 && slot < SLOTS) { e.slot = slot; U.ex.value[slot++].set(e.x, e.z, (e.w / 2 + .07) * e.up, ((e.d || e.w) / 2 + .07) * e.up); }   // the sand gives way as an object rises
      else e.slot = -1;
    for (; slot < SLOTS; slot++) { U.ex.value[slot].set(999, 999, 1, 1); U.tr.value[slot].set(0, 1, 0, 1); }
    const day = land.hour(pos - (EX.swerve.s ?? 0), [cr, cg, cb], view === "gallery" || view === "opening" ? 0 : 1, cam.position);
    U.low.value.set(...day.low); U.hills.value.set(...day.hills); U.lit.value.set(...day.sand); key.color.setRGB(...day.sun, T.SRGBColorSpace); key.intensity = day.power + (3.6 - day.power) * U.nm.value; scene.environmentIntensity = .8 - .3 * day.dark * (1 - U.nm.value); (scene.fog as T.Fog).color.setRGB(...day.low, T.SRGBColorSpace);
    const rising = land.rising() < 1; if (rising) r.shadowMap.needsUpdate = busy = true;
    if (pos !== p0 || !stocked || rising) { stocked = !rising; const gaps: { n: number; s: number }[] = []; for (const e of all) { if (e.gap !== GAP || e.taken) continue; const s = pos + off(e.s + e.wide / 2 + GAP / 2, pos); if (Math.abs(s - pos) < 12) gaps.push({ n: Math.round((s - e.s) / LOOP) * all.length + e.i, s }); } land.stock(pos, narrow() ? 8 : small ? 10 : 13, gaps, fixed, LOOP); }
    const near = land.place(pos, lean / 1.3, U.nm.value, STONES); U.st.value.forEach((v, i) => { const q = near[i]; if (q) v.set(q.x, q.z, q.r, q.glow); else v.set(999, 999, 0, 0); });
    if (Math.abs(day.dark - inked) > .02) { inked = day.dark; document.documentElement.style.setProperty("--sky", day.dark > .42 ? "#fbf3e2" : "var(--ink)"); }
    if (fresh) drawRake();
    if (raked) { const a = (n - raked) / 1e3; U.rk.value = clamp((8 - a) / 2, 0, 1); if (a > 8 || calm && a > 6) { raked = 0; U.rk.value = 0; rx.clearRect(0, 0, RW, RH); lift(); rakeT.needsUpdate = true; } else busy = true; }
    for (const e of all) {
      const c = clamp(1.25 - Math.abs(e.off), 0, 1) * lean / 1.3; e.block.color.copy(plaster.color).lerp(ivory, .42); if (e.glow) e.block.color.lerp(e.glow, c * c * (3 - 2 * c) * .72);   // the block in front takes its project's color
      const y0 = e.up; e.up += ((e.ready ? 1 : 0) - e.up) * (calm || veiled() ? 1 : 1 - Math.exp(-dt * 4)); if (e.up > .999) e.up = 1;
      e.root.position.y = -(1 - e.up) * (e.h + e.top + .4);
      const yw = e.yaw; e.yaw += (e.yawTo - e.yaw) * q9; const tr = U.tr.value[e.slot] ?? spareTr, a = e.root.rotation.y = e.turn + e.yaw - e.off / R; tr.x = Math.sin(a); tr.y = Math.cos(a); tr.w = e.d ? 0 : 1;
      const rr = e.ring; e.ring += ((hot === e.id || view === e.id ? 1.3 : .62) - e.ring) * (calm ? 1 : 1 - Math.exp(-dt * 5)); tr.z = e.ring * e.up;
      if (e.plaque) { e.plaque.visible = e.up > .01; e.plaque.position.set(e.x, -(1 - e.up) * .8, e.z); e.plaque.rotation.y = -e.off / R; }
      if (y0 !== e.up || Math.abs(yw - e.yaw) > 1e-4) { r.shadowMap.needsUpdate = true; busy = true; } if (Math.abs(rr - e.ring) > 1e-3) busy = true;
      if (view === "gallery" && e.label) {
        const q = 1 - ((e.d ? Math.cos(e.turn) * e.d + Math.abs(Math.sin(e.turn)) * e.w : e.w) / 2 + .15) / Math.hypot(e.x, e.z); v.set(e.x * q, 0, e.z * q).project(cam); const lx = (v.x + 1) / 2 * W, hw = e.label.offsetWidth / 2, own = e === front;
        e.label.classList.toggle("front", own); e.label.classList.toggle("away", !own && (Math.abs(e.off) > far || lx < hw || lx > W - hw));
        e.label.style.transform = `translate(${own ? clamp(lx, hw + 6, W - hw - 6) : lx}px,${own ? Math.min((1 - v.y) / 2 * H, H - 68 - e.label.offsetHeight) : (1 - v.y) / 2 * H}px) translate(-50%,0)`;   // the front one stays above the buttons
      }
    }
    if (hot && !calm) { const a = EX[hot].spin.userData.alive; if (a) { a.rotation.y += dt * .7; busy = r.shadowMap.needsUpdate = true; } }
    const j = EX.jelly.spin?.userData.jelly; if (j) { wob *= Math.exp(-dt * 2.2); const q = calm ? 0 : Math.sin(n / 55) * wob * .13; j.scale.set(1 - q * .55, 1 + q, 1 - q * .55); if (wob > .01) { busy = true; r.shadowMap.needsUpdate = true; } }
    r.render(scene, cam);
    const settled = !busy && cur.p.distanceToSquared(to.p) < 1e-5 && cur.t.distanceToSquared(to.t) < 1e-5 && Math.abs(to.ox - cur.ox) + Math.abs(to.oy - cur.oy) < .5;   // a slow device must still finish the move
    if ((n < until || !settled) && !document.hidden) requestAnimationFrame(frame); else running = going = false;
  }
  addEventListener("resize", size); document.addEventListener("visibilitychange", () => document.hidden || wake());

  /* Pointer: click an object to open it, drag one to turn the ring (or the object itself, once open), drag the sand to rake it. Touch always turns. */
  const ray = new T.Raycaster, cast = e => ray.setFromCamera(new T.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam);
  const find = e => { cast(e); for (const h of hits) h.visible = true; const f = ray.intersectObjects(hits.filter(h => EX[h.userData.id].ready), false)[0]; for (const h of hits) h.visible = false; return f?.object.userData.id ?? null; };
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0), heat = id => { if (id === hot) return; hot = id; for (const x of all) x.label?.classList.toggle("hot", x.id === id); wake(); };
  let down: Vec2 | null = null, moved = 0, flick = 0;
  /** Let go of the ring: it carries on a little, then stops with an object in front. */
  const settle = () => { if (grab) { grab = false; if (moved >= 8) { const was = front; goal += clamp(flick * 7, -4, 4); let e = nearest(); if (e === was && Math.abs(off(goal, was.s)) > .45) e = all[(was.i + Math.sign(off(goal, was.s)) + all.length) % all.length]; turnTo(e); } } down = null; };
  el.addEventListener("pointerdown", e => { if (e.button) return; down = [e.clientX, e.clientY]; moved = flick = 0; lift(); grab = view === "gallery" && (e.pointerType !== "mouse" || narrow() || !!find(e)); el.setPointerCapture(e.pointerId); });
  const move = e => {
    if (down && !e.buttons) settle();   // released somewhere else
    if (down) {
      const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved += Math.abs(dx) + Math.abs(dy); down = [e.clientX, e.clientY];
      if (EX[view]) { EX[view].yawTo += dx * .01; wake(); }
      else if (grab) { const by = -dx * TAN * away() / H; goal += by; flick = flick * .6 + by * .4; stock(); wake(); }
      else if (e.pointerType === "mouse") { cast(e); const p = ray.ray.intersectPlane(ground, v); if (p && rake(p)) { scratched(Math.hypot(dx, dy), e.clientX / W * 2 - 1); } }
      return;
    }
    if (e.pointerType !== "mouse") return;
    if (EX[view]) { el.style.cursor = "grab"; return; }
    const id = find(e); heat(id); el.style.cursor = id ? "pointer" : ""; if (view === "gallery" && !calm) { mx = e.clientX / W - .5; my = e.clientY / H - .5; aim(); }
  };
  el.addEventListener("pointermove", move);
  const swipes = (L: HTMLElement) => {   // a swipe may start on a label, and must not open it
    L.addEventListener("pointerdown", e => { moved = flick = 0; if (e.pointerType !== "mouse") { down = [e.clientX, e.clientY]; grab = true; } }); L.addEventListener("pointermove", e => down && move(e));
    for (const t of ["pointerup", "pointercancel"]) L.addEventListener(t, settle); L.addEventListener("click", e => moved >= 8 && e.preventDefault(), true);
  };
  el.addEventListener("pointerup", e => { if (down && moved < 8) { const id = find(e); if (id && id !== view) open(id); else if (id === "jelly") { wob = 1; wake(2500); } else if (view === "opening") enter(); } settle(); });
  el.addEventListener("pointercancel", settle);

  let gone = false; el.addEventListener("webglcontextlost", () => { gone = true; lost(); });
  front = EX[view] ?? front; pos = goal = front.s; lean = view === "gallery" ? 1.3 : 0; size(); stage.append(el); const mist = Object.assign(document.createElement("div"), { id: "mist" }); mist.style.setProperty("--mist", `url(${root}textures/mist.webp)`); stage.append(mist);
  const mine = fill(front.id);   // the object someone came for loads first
  // Then the signs and fences, nearest first and one at a time. The garden rises once those in view are ready.
  let seen = () => {}; const nearby = new Promise<void>(done => seen = done);
  mine.then(async () => {
    const queue = [...fixed], from = (f: Fixed) => Math.abs(off(f.s, pos)), inView = queue.filter(f => from(f) < 9).length; if (!inView) seen();
    for (let i = 1; queue.length; i++) {
      const f = queue.sort((a, b) => from(a) - from(b)).shift()!;   // sorted each time: the visitor may have gone somewhere else meanwhile
      try { if (f.hedge) await land.planted; const o = f.make(); if (o) { o.name = `${f.r ? "sign" : "fence"}: ${f.area}`; await prepare(o); f.body = o; stocked = false; wake(300); } } catch (e) { console.warn("A sign did not load", e); }
      if (i >= inView) seen(); await new Promise(r => setTimeout(r, 15));
    }
  });
  (EX[view] ? mine : Promise.resolve()).then(() => { ownFirst = false; stock(); });
  cur.p.copy(to.p); cur.t.copy(to.t); cur.ox = to.ox; cur.oy = to.oy; U.nm.value = view === "opening" ? 1 : 0;
  function wire(on: boolean) { wired = on; for (const e of all) e.spin.traverse((m: any) => { if (m.isMesh) m.material.wireframe = on && e.id === view; }); wake(); }
  function go(where: Where) {
    view = where.object ?? where.view; palTo = where.colors.map(hex); if (calm) { pal = palTo.map(c => [...c]); paint(css(pal[0]), css(pal[1])); }
    const list = document.getElementById("labels");
    for (const e of all) {
      const l = e.label = list?.querySelector<HTMLElement>(`[data-object="${e.id}"]`) ?? null;
      l?.classList.toggle("front", e === (EX[view] ?? front)); if (l?.dataset.glow) e.glow = new T.Color(l.dataset.glow);
      if (l) { l.onpointerenter = () => heat(e.id); l.onfocus = () => { if (!l.matches(":focus-visible")) return; heat(e.id); if (e !== front) turnTo(e); }; l.onpointerleave = l.onblur = () => heat(null); }
      if (e.id !== view) e.yawTo = Math.round(e.yawTo / (Math.PI * 2)) * Math.PI * 2;
    }
    // From overhead more of the ground is in view, so shadows have to reach farther or they end in a straight line.
    const wide = view === "opening" ? clamp(6.3 * W / H + 4, 11, 19) : 11, deep = view === "opening" ? 12 : 9; Object.assign(key.shadow.camera, { left: -wide, right: wide, top: deep, bottom: -deep }); key.shadow.camera.updateProjectionMatrix();
    if (list) swipes(list); tellHint(); wire(false); heat(null); el.style.cursor = "";
    el.style.touchAction = view === "opening" || view === "gallery" ? "none" : "pan-y"; down = null;   // on a page a vertical swipe scrolls it
    if (EX[view]) turnTo(EX[view]); else { fronted(front.id); aim(); } if (view === "jelly") wob = .8; wake(3200);
  }
  if (view === "opening") await named; if (ahead) { await light; await prepare(scene).catch(() => 0); } warm = true; wake(3200); setTimeout(land.begin, 60);   // the sand, ready before it is first drawn
  Object.assign(el, { scene });   // for scripts/check-gallery.mjs
  /** Go there at once, while a page covers the garden, and wait a moment for the object that will be seen first. */
  async function jump(where: Where) {
    ownFirst = true; setTimeout(() => { ownFirst = false; stock(); }, 1100);   // its neighbors are built after the move, or it would stutter
    go(where); if (!front.asked) fill(front.id); pos = goal; stocked = false; lean = view === "gallery" ? 1.3 : 0; U.nm.value = view === "opening" ? 1 : 0; cur.p.copy(to.p); cur.t.copy(to.t); cur.ox = to.ox; cur.oy = to.oy;
    for (const end = performance.now() + 500; !front.ready && performance.now() < end;) await new Promise(r => setTimeout(r, 30));
    if (front.ready) front.up = 1; r.shadowMap.needsUpdate = true; wake(); for (let i = 0; i < 3; i++) await new Promise(r => { requestAnimationFrame(r); setTimeout(r, 120); });   // drawn once before anyone sees it
  }
  /** Where the project in front stands at rest, on screen: its middle and its half size. */
  function spot() {
    const c = cam.clone(), y = (front.h + front.top) / 2, z = (view === "gallery" ? 1.3 : 0) - R; c.position.copy(to.p); c.lookAt(to.t); c.setViewOffset(W, H, to.ox, to.oy, W, H); c.updateMatrixWorld();
    const x = v.set(0, y, z).project(c).x, up = v.y, side = v.set(Math.max(front.wide, front.h + front.top) / 2, y, z).project(c).x;
    return { id: front.id, x: (x + 1) / 2 * W, y: (1 - up) / 2 * H, r: Math.min((side - x) / 2 * W, W * .42) };
  }
  return { go, jump, built, ahead: (id: string) => { if (!EX[id].asked) fill(id); }, wire, turn, spot, repaint: () => paint(css(pal[0]), css(pal[1])) };
}
