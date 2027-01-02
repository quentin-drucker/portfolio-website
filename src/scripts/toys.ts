// The smaller pieces in the gallery, one per web toy. All of them are built here from simple shapes, so they add nothing to download.
// A group kept in `userData.alive` turns slowly while the visitor points at the object.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import land from "../data/land.json";
import seattle from "../data/streets.json";
import seafloor from "../data/seafloor.json";
import stock from "../data/stock.json";
import reach from "../data/reach.json";
import portrait from "../assets/toys/portrait-in-letters.webp";
import loveCards from "../assets/toys/love-letter-cards.webp";
import earthPhoto from "../assets/toys/earth-through-spain.webp";
import dishMap from "../assets/toys/seattle-in-a-dish.webp";

type Add = (g: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x?: number, y?: number, z?: number) => T.Mesh;
interface Tools { add: Add; wood: () => T.Material; small: boolean }

const paint = (color: string, roughness = .7, more: T.MeshPhysicalMaterialParameters = {}) => new T.MeshPhysicalMaterial({ color, roughness, ...more });
/** The same "random" numbers on every visit. */
const dice = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
const drawn = (size: number, draw: (c: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d")!); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const UP = new T.Vector3(0, 1, 0);

export const toys: Record<string, (g: T.Group, tools: Tools) => void> = {
  /* A typewriter with a many-colored ribbon, typing a portrait. The print is the app's own output. */
  async "every-pixel-a-letter"(g, { add }) {
    const print = new Image; print.src = portrait.src; await print.decode();
    const W = .98, pine = paint("#12574b", .32, { clearcoat: .8, clearcoatRoughness: .2 }), dark = paint("#0a1f1b", .6), rubber = paint("#1b1d1c", .75), steel = paint("#c3cbc9", .28, { metalness: .9 }), cream = paint("#f7f3e6", .4, { clearcoat: .5 });
    const inks = ["#ff7fa3", "#ffc22e", "#5cc1ff", "#e8553f", "#58c79a", "#8f7be0"];
    // The body is one side view, [toward the viewer, up], pushed across the width.
    const side = new T.Shape([[.43, .03], [.43, .085], [.05, .215], [.02, .3], [-.03, .33], [-.12, .335], [-.13, .25], [-.36, .25], [-.38, .22], [-.38, .03]].map(([z, y]) => new T.Vector2(-z, y)));
    add(g, new T.ExtrudeGeometry(side, { depth: W - .04, bevelSize: .015, bevelThickness: .02, bevelSegments: 4 }).translate(0, 0, -(W - .04) / 2).rotateY(Math.PI / 2), pine);
    for (const x of [-.4, .4]) for (const z of [-.3, .34]) add(g, new T.CylinderGeometry(.035, .04, .03, 20), rubber, x, .008, z);
    // Keys: each row stands level, one step above the row in front of it.
    const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM,.?"], faces: T.BufferGeometry[] = [], stems: T.BufferGeometry[] = [], caps: T.BufferGeometry[][] = [[], ...inks.map(() => [])];
    const letters = drawn(1024, c => { c.fillStyle = "#12302a"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 74px 'Familjen Grotesk',sans-serif"; rows.forEach((row, j) => [...row].forEach((k, i) => c.fillText(k, (i + .5) * 102.4, (j + .5) * 102.4))); });
    rows.forEach((row, j) => [...row].forEach((_, i) => {
      const x = (i - 4.5) * .083 + (j - 1.5) * .018, z = .1 + j * .077, y = .247 - j * .0265, special = (i * 7 + j * 5) % 11;
      stems.push(new T.CylinderGeometry(.008, .008, .07, 8).translate(x, y - .04, z)); caps[special < inks.length && (i + j) % 3 === 0 ? special + 1 : 0].push(new T.CylinderGeometry(.03, .033, .018, 28).translate(x, y, z));
      const f = new T.PlaneGeometry(.05, .05).rotateX(-Math.PI / 2).translate(x, y + .0098, z), uv = f.attributes.uv; for (let n = 0; n < 4; n++) uv.setXY(n, (i + uv.getX(n)) / 10, 1 - (j + 1 - uv.getY(n)) / 10); faces.push(f);
    }));
    add(g, mergeGeometries(stems), steel); caps.forEach((c, i) => { if (c.length) add(g, mergeGeometries(c), i ? paint(inks[i - 1], .4, { clearcoat: .5 }) : cream); });
    add(g, mergeGeometries(faces), new T.MeshStandardMaterial({ map: letters, transparent: true, roughness: .6 })).castShadow = false;
    add(g, new RoundedBoxGeometry(.5, .022, .042, 3, .01), cream, 0, .14, .392); for (const x of [-.18, .18]) add(g, new T.CylinderGeometry(.007, .007, .05, 8), steel, x, .115, .392);
    // The roller, and the frame that carries it.
    const ry = .4, rz = -.215, R = .056, across = (r: number, long: number) => new T.CylinderGeometry(r, r, long, 40).rotateZ(Math.PI / 2);
    add(g, new RoundedBoxGeometry(1.0, .05, .17, 3, .012), dark, 0, .285, -.25); add(g, across(R, .9), rubber, 0, ry, rz); add(g, across(.014, 1.12), steel, 0, ry, rz);
    for (const k of [-1, 1]) { add(g, new RoundedBoxGeometry(.03, .19, .16, 3, .012), pine, k * .468, .37, -.235); add(g, across(.042, .05), dark, k * .535, ry, rz); }
    const lever = new T.TubeGeometry(new T.CatmullRomCurve3([[-.485, .42, -.17], [-.52, .45, -.1], [-.53, .46, 0], [-.51, .455, .07]].map(p => new T.Vector3(...p as [number, number, number]))), 24, .009, 10); add(g, lever, steel); add(g, new T.SphereGeometry(.017, 16, 12), cream, -.51, .455, .075);
    // The type bars lie in a half circle in front of the roller.
    const bowl = new T.CircleGeometry(.15, 40, Math.PI, Math.PI).rotateX(-Math.PI / 2); add(g, bowl, dark, 0, .3515, -.115).castShadow = false;
    const bars = Array.from({ length: 19 }, (_, i) => new T.BoxGeometry(.0055, .007, .095).translate(0, 0, .09).rotateY((i - 9) / 9 * 1.35).translate(0, .355, -.115)); add(g, mergeGeometries(bars), steel);
    // Two spools of many-colored ribbon; both turn together.
    const wound = new T.MeshStandardMaterial({ roughness: .5, map: drawn(256, c => { for (let i = 0; i < 12; i++) { c.fillStyle = inks[i % 6]; c.beginPath(); c.arc(128, 128, 128 - i * 9, 0, 7); c.fill(); } c.fillStyle = "#c3cbc9"; c.beginPath(); c.arc(128, 128, 26, 0, 7); c.fill(); c.fillStyle = "#0a1f1b"; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(128 + Math.cos(i * 2.094) * 15, 128 + Math.sin(i * 2.094) * 15, 5, 0, 7); c.fill(); } }) });
    const band = new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide, map: drawn(256, c => inks.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 43, 0, 43, 256); })) });
    const spools = [-1, 1].map(k => { const s = new T.Group; s.position.set(k * .305, .35, -.045); g.add(s); add(s, new T.CylinderGeometry(.088, .088, .034, 48), [band, wound, wound] as any, 0, .017); add(s, new T.CylinderGeometry(.012, .012, .055, 16), steel, 0, .027); return s; });
    g.userData.alive = { rotation: { get y() { return spools[0].rotation.y; }, set y(v: number) { for (const s of spools) s.rotation.y = v; } } };
    const run = [[-.305, .043], [-.12, -.146], [.12, -.146], [.305, .043]], strip: number[] = [], uvs: number[] = []; let far = 0;
    run.forEach(([x, z], i) => { if (!i) return; const [a, b] = run[i - 1], to = far + Math.hypot(x - a, z - b); for (const [px, pz, h, u] of [[a, b, 0, far], [x, z, 0, to], [x, z, 1, to], [a, b, 0, far], [x, z, 1, to], [a, b, 1, far]]) { const up = pz > 0 ? .355 : .372; strip.push(px, up + h * .024, pz); uvs.push(u * 1.6, h); } far = to; });
    const ribbon = new T.BufferGeometry; ribbon.setAttribute("position", new T.Float32BufferAttribute(strip, 3)); ribbon.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2)); ribbon.computeVertexNormals(); band.map!.wrapS = T.RepeatWrapping; add(g, ribbon, band);
    // The paper hugs the roller, then rises and leans back.
    const pw = .58, rise = .69, turn = [-.75, .24], wrap = (turn[1] - turn[0]) * (R + .003), long = wrap + rise, sheet = new T.PlaneGeometry(pw, 1, 1, 60), p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) { const s = (p.getY(i) + .5) * long, a = turn[0] + Math.min(1, s / wrap) * (turn[1] - turn[0]), t = Math.max(0, s - wrap); p.setXYZ(i, p.getX(i), ry + Math.sin(a) * (R + .003) + Math.cos(a) * t - t * t * .05, rz + Math.cos(a) * (R + .003) - Math.sin(a) * t * 1.0 - t * t * .1); } sheet.computeVertexNormals();
    const page = drawn(1024, c => {
      c.scale(1024 / pw, 1024 / long); c.fillStyle = "#111815"; c.fillRect(0, 0, pw, long); const iw = pw - .09; c.drawImage(print, .045, .045, iw, iw * print.height / print.width);
      c.globalCompositeOperation = "destination-out"; for (let y = .022; y < long; y += .042) for (const x of [.021, pw - .021]) { c.beginPath(); c.arc(x, y, .0095, 0, 7); c.fill(); }
    }); page.anisotropy = 8;
    add(g, sheet, new T.MeshStandardMaterial({ map: page, alphaTest: .5, side: T.DoubleSide, roughness: .75, emissive: "#ffffff", emissiveMap: page, emissiveIntensity: .35 }));
  },

  /* A reef tank on its cabinet, with a lamp over it */
  "feed-the-fish"(g, { add, wood }) {
    const r = dice(7), W = 1.06, H = .56, D = .56, y0 = .16, black = paint("#15130f", .5);
    add(g, new RoundedBoxGeometry(W + .04, .13, D + .04, 2, .012), wood(), 0, .065);
    add(g, new T.BoxGeometry(W + .03, .035, D + .03), black, 0, y0 - .012);
    for (const [w, d, x, z] of [[W + .03, .03, 0, D / 2], [W + .03, .03, 0, -D / 2], [.03, D, W / 2, 0], [.03, D, -W / 2, 0]]) add(g, new T.BoxGeometry(w, .035, d), black, x, y0 + H, z);
    add(g, new T.BoxGeometry(W - .02, .05, D - .02), paint("#d9cdb0", 1), 0, y0 + .03);
    const back = add(g, new T.PlaneGeometry(W - .02, H), new T.MeshBasicMaterial({ color: "#2b7fa3" }), 0, y0 + H / 2, -D / 2 + .012); back.castShadow = false;
    const stone = paint("#6d7680", .95);
    for (const [x, z, s] of [[-.3, -.08, .15], [-.17, .04, .1], [-.42, .06, .08], [.26, -.08, .14], [.38, .04, .09], [.12, .08, .06]]) {
      const geo = new T.IcosahedronGeometry(s, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .22 * Math.sin(p.getX(i) * 31 + x * 50) * Math.cos(p.getZ(i) * 27 + p.getY(i) * 19); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k); } geo.computeVertexNormals();
      add(g, geo, stone, x, y0 + .05 + s * .45, z);
    }
    const twig = new T.ConeGeometry(.011, .12, 5).translate(0, .06, 0);
    for (const [x, y, z, c] of [[-.32, .2, -.06, "#a05cc4"], [-.2, .13, .05, "#e0567a"], [-.43, .13, .05, "#2fae97"], [.25, .19, -.06, "#d977c0"], [.37, .13, .04, "#7a6ee0"], [.12, .1, .08, "#ef8b3a"]] as [number, number, number, string][]) {
      const n = 26, coral = new T.InstancedMesh(twig, paint(c, .8), n), m = new T.Matrix4, q = new T.Quaternion;
      for (let i = 0; i < n; i++) { q.setFromUnitVectors(UP, new T.Vector3(r() * 2 - 1, .7 + r() * .7, r() * 2 - 1).normalize()); const s = .6 + r() * .7; m.compose(new T.Vector3((r() - .5) * .07, 0, (r() - .5) * .07), q, new T.Vector3(s, s, s)); coral.setMatrixAt(i, m); }
      coral.position.set(x, y0 + y, z); coral.castShadow = true; g.add(coral);
    }
    const body = new T.SphereGeometry(.07, 20, 14).scale(1, .62, .3), tail = new T.ConeGeometry(.042, .06, 3).rotateZ(-Math.PI / 2).scale(1, 1, .16), fin = new T.ConeGeometry(.034, .06, 3).scale(1.2, 1, .14), eye = new T.SphereGeometry(.008, 8, 6), dark = paint("#0c0c10", .2);
    const fish = (to: T.Object3D, x: number, y: number, z: number, turn: number, c: string, c2: string, s = 1) => {
      const f = new T.Group, a = paint(c, .35, { clearcoat: .6 }), b = paint(c2, .4); f.position.set(x, y0 + y, z); f.rotation.y = turn; f.scale.setScalar(s); to.add(f);
      add(f, body, a); add(f, tail, b, -.085); add(f, fin, b, -.005, .05); for (const k of [-1, 1]) add(f, eye, dark, .046, .01, .015 * k);
    };
    const swim = g.userData.alive = new T.Group; g.add(swim);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .5; fish(swim, Math.cos(a) * .19, .34 + (i % 2) * .1, Math.sin(a) * .17, -a + Math.PI / 2 + Math.PI, ["#1d43d8", "#f2c521", "#1d43d8", "#f0662b"][i], ["#f2c521", "#e9a90f", "#f2c521", "#fff1e0"][i]); }
    fish(g, -.37, .4, .06, .2, "#f0662b", "#fff1e0", .8); fish(g, .37, .36, .05, Math.PI - .3, "#1d43d8", "#f2c521", .95);
    const glass = add(g, new T.BoxGeometry(W, H, D), new T.MeshPhysicalMaterial({ color: "#bfe6ee", roughness: .02, transparent: true, opacity: .16, depthWrite: false }), 0, y0 + H / 2); glass.castShadow = glass.receiveShadow = false; glass.renderOrder = 2;
    add(g, new T.BoxGeometry(.78, .022, .07), black, 0, y0 + H + .16); add(g, new T.BoxGeometry(.74, .008, .05), new T.MeshBasicMaterial({ color: "#eaf6ff" }), 0, y0 + H + .146).castShadow = false;
    for (const x of [-.36, .36]) add(g, new T.CylinderGeometry(.007, .007, .16, 8), black, x, y0 + H + .08);
  },

  /* The small round world, with its tent, pines and one fallen star */
  "walk-the-planet"(g, { add }) {
    const r = dice(21), R = .42, w = g.userData.alive = new T.Group; w.position.y = R + .02; w.rotation.z = -.2; g.add(w);
    const land = new T.IcosahedronGeometry(R, 24), p = land.attributes.position, v = new T.Vector3, col = new Float32Array(p.count * 3), c = new T.Color, sea = new T.Vector3(-.75, .1, .6).normalize(), sand = new T.Vector3(.1, .8, .62).normalize();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); const n = Math.sin(v.x * 7 + 1) * Math.cos(v.z * 6) * Math.sin(v.y * 5 + 2), wet = v.dot(sea) + n * .05, dry = Math.abs(v.x * .9 - .12 + Math.sin(v.y * 6) * .1);
      c.set(wet > .84 ? "#3f9fd0" : wet > .8 ? "#e6cd92" : dry < .055 && v.z > -.2 && v.dot(sand) > .3 ? "#e0b981" : n > .1 ? "#5fae3c" : "#79c246"); c.toArray(col, i * 3); v.multiplyScalar(R * (wet > .84 ? .985 : 1 + n * .03)); p.setXYZ(i, v.x, v.y, v.z);
    }
    land.setAttribute("color", new T.BufferAttribute(col, 3)); land.computeVertexNormals(); add(w, land, paint("#ffffff", .9, { vertexColors: true }));
    const stand = (x: number, y: number, z: number, turn = 0) => { const o = new T.Group; o.position.set(x, y, z).normalize(); o.quaternion.setFromUnitVectors(UP, o.position); o.rotateY(turn); o.position.multiplyScalar(R * 1.005); w.add(o); return o; };
    const pine = paint("#1c6b5a", .9), bark = paint("#6b4128", .9), leaf = paint("#3f9a3a", .9), cloth = paint("#d9a35c", .85, { side: T.DoubleSide }), gold = paint("#ffcf33", .4), red = paint("#c5303a", .7), cream = paint("#f4ead6", .8);
    const tree = (o: T.Group, s: number) => { add(o, new T.CylinderGeometry(.012 * s, .016 * s, .05 * s, 7), bark, 0, .02 * s); for (let i = 0; i < 3; i++) add(o, new T.ConeGeometry((.07 - i * .017) * s, .085 * s, 9), pine, 0, (.075 + i * .05) * s); };
    for (const [x, y, z, s] of [[-.55, .75, .3, 1.35], [-.75, .6, -.1, 1], [-.35, .85, -.35, 1.1], [.75, .65, -.1, 1], [.9, .3, .25, 1.15], [.6, .5, -.6, 1.2], [-.9, .1, -.35, 1], [.75, -.3, .55, .9], [-.2, -.35, .95, .9], [-.1, .3, -.95, 1.2], [.35, -.55, .75, .8]]) tree(stand(x, y, z, r() * 6), s);
    for (const [x, y, z, s] of [[-.1, .95, -.12, .06], [.5, .82, -.3, .05], [.95, 0, -.1, .055], [-.6, -.3, .75, .045]]) { const o = stand(x, y, z); add(o, new T.IcosahedronGeometry(s, 2), leaf, 0, s * .9); }
    const camp = stand(.22, .93, .2, .35); add(camp, new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-.085, 0), new T.Vector2(0, .13), new T.Vector2(.085, 0)]), { depth: .17, bevelEnabled: false }), cloth, 0, -.005, -.085); add(camp, new T.ConeGeometry(.045, .095, 3).scale(1, 1, .08), bark, 0, .042, .087);
    add(camp, new T.CylinderGeometry(.004, .004, .2, 6).rotateX(Math.PI / 2), bark, 0, .125);
    const who = stand(.42, .7, .62); add(who, new T.ConeGeometry(.026, .07, 14), paint("#d8a423", .8), 0, .034); add(who, new T.SphereGeometry(.02, 14, 10), paint("#f0c39c", .8), 0, .08); add(who, new T.SphereGeometry(.0215, 14, 8, 0, 7, 0, 1.5), red, 0, .083); add(who, new T.SphereGeometry(.007, 8, 6), cream, 0, .107);
    const pts = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + Math.PI / 2, k = i % 2 ? .019 : .042; return new T.Vector2(Math.cos(a) * k, Math.sin(a) * k); });
    add(stand(-.12, .72, .7), new T.ExtrudeGeometry(new T.Shape(pts), { depth: .008, bevelSize: .005, bevelThickness: .005 }), gold, 0, .055);
  },

  /* A galaxy held in a dark dish */
  /* The toy's own globe: red lacquer land in milk, with requests frozen by a strobe on their way across the Atlantic */
  "slow-motion-internet"(g, { add, small }) {
    const R = .42, rest = .105, ink = paint("#0d0b0c", .16, { clearcoat: 1, clearcoatRoughness: .05 }), milk = paint("#fbf8f0", .24, { clearcoat: .7, side: T.DoubleSide }), red = paint("#c80f1b", .25, { clearcoat: 1 });
    // The stand: a black foot with a cup the globe sits in.
    add(g, new T.LatheGeometry([[0, 0], [.3, 0], [.315, .012], [.31, .028], [.2, .045], [.13, .07], [.125, .1], [.17, .135], [.215, .152], [.222, .147], [.2, .12], [0, .09]].map(([x, y]) => new T.Vector2(x, y)), 72), paint("#0d0b0c", .2, { clearcoat: 1, side: T.DoubleSide }));
    const w = g.userData.alive = new T.Group; w.position.y = R + rest; w.rotation.x = .62; g.add(w);
    const ball = new T.Group; ball.rotation.y = -.3; w.add(ball);
    const size = small ? 1024 : 2048, coast = (c: CanvasRenderingContext2D, act: () => void) => { for (const l of land) for (const turn of [-3600, 0, 3600]) { c.beginPath(); for (let i = 0; i < l.length; i += 2) c.lineTo((l[i] + turn + 1800) / 3600 * size, (900 - l[i + 1]) / 1800 * size); c.closePath(); act(); } };
    const color = drawn(size, c => { c.fillStyle = "#f8f4eb"; c.fillRect(0, 0, size, size); c.fillStyle = "#c80f1b"; coast(c, () => c.fill()); });
    // The land bulges like thick enamel: a soft glow around it becomes its rounded edge.
    const height = drawn(size, c => { c.fillStyle = "#000"; c.fillRect(0, 0, size, size); c.fillStyle = c.shadowColor = "#fff"; c.shadowBlur = size / 200; coast(c, () => c.fill()); });
    height.colorSpace = T.NoColorSpace;
    add(ball, new T.SphereGeometry(R, 96, 64), paint("#ffffff", .24, { map: color, bumpMap: height, bumpScale: 1.4, clearcoat: .8, clearcoatRoughness: .08 }));
    const at = (lat: number, lon: number) => { const a = (lon + 180) * Math.PI / 180, b = lat * Math.PI / 180; return new T.Vector3(-Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); };
    const between = (a: T.Vector3, b: T.Vector3, t: number) => { const o = a.angleTo(b); return a.clone().multiplyScalar(Math.sin((1 - t) * o) / Math.sin(o)).addScaledVector(b, Math.sin(t * o) / Math.sin(o)); };
    const iowa = at(41.6, -93.6), london = at(51.5, -.1), rio = at(-22.9, -43.2), tonga = at(-21.1, -175.2), tokyo = at(35.7, 139.7), mumbai = at(19.1, 72.9);
    // Cables lie in the milk, coast to coast.
    for (const [a, b] of [[at(40.6, -73.6), at(50.6, -4.5)], [at(25.8, -80), at(38.7, -9.4)], [at(36.8, -76), at(-3.8, -38.4)], [at(-5, -35.4), at(14.6, -17.3)]]) add(ball, new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => between(a, b, i / 24).multiplyScalar(R + .001))), 48, .0055, 8), red);
    // Each flash of the strobe leaves one more drop. They lie on the globe, wider apart where they are faster.
    const flight = (a: T.Vector3, b: T.Vector3, many: number, big: number, mat: T.Material) => { const drops = new T.InstancedMesh(new T.SphereGeometry(1, 24, 16), mat, many), m = new T.Matrix4; for (let i = 0; i < many; i++) { const k = (i + 1) / many, t = k - Math.sin(k * Math.PI * 2) * .09, s = big * (.55 + .45 * k); m.makeScale(s, s, s).setPosition(between(a, b, t).multiplyScalar(R + s * .75)); drops.setMatrixAt(i, m); } drops.castShadow = drops.receiveShadow = true; ball.add(drops); };
    const near = (a: T.Vector3) => between(iowa, a, .16);   // drops stop at the edge of the splash
    flight(near(london), london, 11, .026, ink); flight(rio, near(rio), 9, .032, milk); flight(near(tonga), tonga, 15, .026, ink); flight(tokyo, near(tokyo), 11, .03, milk); flight(between(london, mumbai, .1), mumbai, 8, .024, ink);
    // Where the milk lands: a pool, and the crown it throws up.
    const crown = new T.Group; crown.position.copy(iowa).multiplyScalar(R); crown.quaternion.setFromUnitVectors(UP, iowa); crown.scale.setScalar(1.3); ball.add(crown);
    add(crown, new T.SphereGeometry(.115, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .14, 1), milk, 0, -.006);
    const N = 13, wall = new T.CylinderGeometry(1, 1, 1, N * 12, 14, true), p = wall.attributes.position, tip = (a: number) => .5 + .5 * Math.cos(a * N);
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i) + .5, up = v * (.042 + .03 * tip(a) ** 3), r = .052 + .034 * v * v + .012 * (1 - v) ** 3; p.setXYZ(i, Math.cos(a) * r, up, Math.sin(a) * r); }
    wall.computeVertexNormals(); add(crown, wall, milk);
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; add(crown, new T.SphereGeometry(.0085, 14, 10), milk, Math.cos(a) * .087, .073, Math.sin(a) * .087); }
  },
  /* A desk globe cut open, turning on a shaft you can look through. It goes in at Madrid and comes out in New Zealand, as a straight line really does. */
  async "window-through-the-earth"(g, { add, small }) {
    const photo = new Image; photo.src = earthPhoto.src; await photo.decode();
    const sea = new T.Texture(photo); sea.colorSpace = T.SRGBColorSpace; sea.anisotropy = 8; sea.needsUpdate = true;
    const R = .42, ARC = .495, LEAN = .42, brass = new T.MeshStandardMaterial({ color: "#d9a545", metalness: 1, roughness: .26, side: T.DoubleSide }), walnut = paint("#3a1f12", .35, { clearcoat: .7, clearcoatRoughness: .2 });
    const lathe = (points: number[][]) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 72);
    // The stand: a turned foot, a stem, and an arc that holds both ends of the shaft.
    const high = .135 + Math.cos(LEAN) * ARC;
    add(g, lathe([[0, 0], [.27, 0], [.28, .01], [.28, .024], [.262, .036], [.2, .046], [.12, .064], [.07, .084], [0, .084]]), walnut); add(g, new T.TorusGeometry(.2715, .0075, 12, 96).rotateX(Math.PI / 2), brass, 0, .034);
    add(g, lathe([[.055, .08], [.055, .09], [.03, .1], [.022, .115], [.03, .13], [.03, .142], [0, .15]]), brass);
    const held = new T.Group; held.position.set(0, high, Math.sin(LEAN) * ARC); held.rotation.set(LEAN, 0, .62); g.add(held);
    const gap = .2; add(held, new T.TorusGeometry(ARC, .0165, 16, 128, Math.PI - gap * 2).rotateZ(Math.PI / 2 + gap), brass);
    // The globe, with a wedge taken out down to the shaft. Angles run from the left, through the front, to the right.
    const ball = new T.Group; held.add(ball); const from = .68, to = 2.42, rest = Math.PI * 2 - (to - from);
    const skin = new T.SphereGeometry(R, 128, 80, to, rest), uv = skin.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (to + uv.getX(i) * rest) / (Math.PI * 2)); sea.wrapS = T.RepeatWrapping;
    add(ball, skin, paint("#ffffff", .6, { map: sea, clearcoat: .4, clearcoatRoughness: .3 }));
    // The cut: each layer hotter toward its base, with the toy's own colors and radii.
    const inside = drawn(small ? 512 : 1024, c => {
      const s = c.canvas.width / 2; c.fillStyle = "#86685a"; c.fillRect(0, 0, s * 2, s * 2);
      for (const [r, cool, hot] of [[.965, "#8a2214", "#b8371c"], [.895, "#cf4a12", "#f0701f"], [.546, "#f7a62c", "#ffd05a"], [.192, "#ffeebb", "#fffaf0"]] as const) { const k = c.createRadialGradient(s, s, r * s * .45, s, s, r * s); k.addColorStop(0, hot); k.addColorStop(1, cool); c.fillStyle = k; c.beginPath(); c.arc(s, s, r * s, 0, 7); c.fill(); }
    });
    const cut = new T.MeshStandardMaterial({ map: inside, roughness: .8, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: inside, emissiveIntensity: .35 });
    for (const a of [from, to]) add(ball, new T.CircleGeometry(R, 96, -Math.PI / 2, Math.PI).rotateY(a + Math.PI), cut);
    // The shaft: glass with daylight in it, warm where you look in and sky blue at the far end.
    const light = drawn(64, c => { const k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, "#fff3d6"); k.addColorStop(.55, "#fffdf6"); k.addColorStop(1, "#58b8ff"); c.fillStyle = k; c.fillRect(0, 0, 64, 64); });
    add(ball, new T.CylinderGeometry(.034, .034, R * 2, 32, 1, true), new T.MeshBasicMaterial({ map: light, toneMapped: false })).castShadow = false;
    const glass = add(ball, new T.CylinderGeometry(.05, .05, R * 2, 40, 1, true), new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: .05, clearcoat: 1, transparent: true, opacity: .22, depthWrite: false })); glass.castShadow = false; glass.renderOrder = 2;
    // Where you look in: a brass rim, the layers going down, and a bit of sky at the bottom.
    const rim = lathe([[.1, .395], [.116, .395], [.118, .478], [.13, .486], [.13, .504], [.12, .512], [.108, .512], [.1, .504], [.1, .395]]); add(held, rim, brass);
    const down = drawn(256, c => { const k = c.createLinearGradient(0, 0, 0, 256); for (const [at, tint] of [[0, "#4a2c1c"], [.16, "#6b4a35"], [.2, "#8a2214"], [.4, "#c9400f"], [.44, "#f0701f"], [.68, "#ffb640"], [.94, "#ffe9a8"], [1, "#fffaf0"]] as const) k.addColorStop(at, tint); c.fillStyle = k; c.fillRect(0, 0, 256, 256); });
    add(held, new T.CylinderGeometry(.102, .066, .026, 56, 1, true), new T.MeshBasicMaterial({ map: down, side: T.BackSide, toneMapped: false }), 0, .4925).castShadow = false;
    const sky = drawn(256, c => {
      const k = c.createRadialGradient(128, 128, 10, 128, 128, 128); k.addColorStop(0, "#8fd2ff"); k.addColorStop(1, "#2f93ea"); c.fillStyle = k; c.fillRect(0, 0, 256, 256); c.fillStyle = "#fff"; c.shadowColor = "#fff"; c.shadowBlur = 8;
      for (const [x, y, r] of [[84, 150, 24], [112, 138, 32], [146, 150, 26], [170, 158, 16], [150, 84, 14], [168, 80, 18], [188, 88, 12]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    });
    add(held, new T.CircleGeometry(.067, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, .48).castShadow = false;
    // Where it comes out: the same rim, with the sky bulging through as a lens.
    add(held, rim.clone().rotateX(Math.PI), brass); add(held, new T.SphereGeometry(.102, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, .62, 1), new T.MeshPhysicalMaterial({ map: sky, emissive: "#ffffff", emissiveMap: sky, emissiveIntensity: .75, roughness: .1, clearcoat: 1 }), 0, -.498);
    let turned = 0; g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; ball.rotation.y = Math.sin(v * 1.4) * .26; } } };   // sways on its shaft, so the cut stays in front
  },
  "stir-the-stars"(g, { add, small }) {
    const r = dice(5), line = [[0, .03], [.3, .035], [.45, .075], [.535, .16], [.55, .16], [.545, .13], [.46, .03], [.3, 0], [0, 0]].map(([x, y]) => new T.Vector2(x, y));
    add(g, new T.LatheGeometry(line, 72), paint("#0b0a12", .28, { clearcoat: .7, side: T.DoubleSide }));
    const n = small ? 5000 : 11000, at = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new T.Color, pink = new T.Color("#ff2f7d"), core = new T.Color("#ffb3d2"), cyan = new T.Color("#38c6ec"), ember = new T.Color("#ff8b4a");
    for (let i = 0; i < n; i++) {
      const u = r(), d = Math.pow(u, .8) * .47, arm = i % 2, spread = (r() + r() + r() - 1.5) * (.25 + d * .75), a = arm * Math.PI + d * 9.5 + spread, lift = (r() + r() - 1) * .05 * (1.3 - d * 2);
      at.set([Math.cos(a) * d, .15 + lift, Math.sin(a) * d], i * 3);
      c.copy(d < .1 ? core : r() < .06 ? ember : arm && d > .17 ? cyan : pink); if (d >= .1 && d < .2) c.lerp(core, (.2 - d) * 6); c.multiplyScalar((.55 + r() * .75) * (d > .4 ? (.48 - d) * 10 + .2 : 1)); c.toArray(col, i * 3);
    }
    const geo = new T.BufferGeometry; geo.setAttribute("position", new T.BufferAttribute(at, 3)); geo.setAttribute("color", new T.BufferAttribute(col, 3));
    const dot = drawn(32, x => { const s = x.createRadialGradient(16, 16, 0, 16, 16, 16); s.addColorStop(0, "#fff"); s.addColorStop(.35, "rgba(255,255,255,.55)"); s.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = s; x.fillRect(0, 0, 32, 32); });
    const stars = g.userData.alive = new T.Points(geo, new T.PointsMaterial({ map: dot, size: small ? .034 : .027, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); g.add(stars);
  },

  /* Red quilted cloth in a hoop, dented by a pompom sun, with yarn planets and beads going around it */
  "stitch-the-sky"(g, { add, wood }) {
    const r = dice(11), R = .5, dent = (d: number) => -.17 * Math.exp(-d * d / .03) - .02 * d, o = new T.Group; o.position.set(0, .27, -.02); o.rotation.x = .42; g.add(o);
    const cloth = new T.RingGeometry(.001, R, 72, 28).rotateX(-Math.PI / 2), p = cloth.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, dent(Math.hypot(p.getX(i), p.getZ(i)))); cloth.computeVertexNormals();
    add(o, cloth, new T.MeshPhysicalMaterial({ color: "#b30f2b", roughness: .95, sheen: .5, sheenColor: new T.Color("#ff3b55"), sheenRoughness: .4, side: T.DoubleSide }));
    add(o, new T.TorusGeometry(R + .012, .026, 14, 90).rotateX(Math.PI / 2).scale(1, 1.5, 1), wood(), 0, -.005);
    add(o, new T.CylinderGeometry(.012, .012, .1, 10).rotateZ(Math.PI / 2), paint("#c9a227", .3, { metalness: 1 }), 0, 0, -R - .05);
    add(g, new T.BoxGeometry(.5, .34, .04), wood(), 0, .17, -.3).rotation.x = -.12;
    const thread: number[] = [], stitch = (x0: number, z0: number, x1: number, z1: number) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .02); for (let i = 0; i < n; i++) for (const k of [i / n, (i + .6) / n]) { const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; thread.push(x, dent(Math.hypot(x, z)) + .004, z); } };
    for (let i = -4; i <= 4; i++) { const a = i * .11, b = Math.sqrt(R * R - a * a) * .985; stitch(a, -b, a, b); stitch(-b, a, b, a); }
    const lines = new T.BufferGeometry; lines.setAttribute("position", new T.Float32BufferAttribute(thread, 3)); o.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color: "#f39aa5" })));
    const sun = new T.InstancedMesh(new T.ConeGeometry(.006, .085, 4).translate(0, .042, 0), paint("#f59a1c", .9), 420), m = new T.Matrix4, q = new T.Quaternion, one = new T.Vector3(1, 1, 1), v = new T.Vector3;
    for (let i = 0; i < 420; i++) { const y = 1 - 2 * (i + .5) / 420, a = i * 2.39996, s = Math.sqrt(1 - y * y); sun.setMatrixAt(i, m.compose(v.set(0, 0, 0), q.setFromUnitVectors(UP, new T.Vector3(Math.cos(a) * s, y, Math.sin(a) * s)), one.clone().setScalar(.85 + r() * .3))); }
    sun.position.y = -.085; sun.castShadow = true; o.add(sun);
    const round = g.userData.alive = new T.Group; o.add(round);
    const ball = (d: number, a: number, s: number, c: string, c2: string) => { const b = new T.Group; b.position.set(Math.cos(a) * d, dent(d) + s, Math.sin(a) * d); round.add(b); add(b, new T.SphereGeometry(s * .95, 20, 14), paint(c, .95)); for (let i = 0; i < 12; i++) add(b, new T.TorusGeometry(s * .94, s * .085, 6, 28), paint(i % 3 ? c : c2, .95)).rotation.set(r() * 3, r() * 3, 0); };
    ball(.27, .9, .062, "#3aa99b", "#8adfd0"); ball(.38, 3.6, .078, "#4c6fdc", "#f2a7d0");
    const colors = ["#ffb028", "#ff8fa3", "#6f8cff", "#58d6a4", "#fff0dc", "#d59bf0"], beads = new T.InstancedMesh(new T.TorusGeometry(.0105, .0055, 6, 12), paint("#ffffff", .3), 110), k = new T.Color;
    for (let i = 0; i < 110; i++) { const a = r() * Math.PI * 2, d = .41 + (r() + r() - 1) * .07; q.setFromEuler(new T.Euler(1.2 + r(), r() * 6, 0)); beads.setMatrixAt(i, m.compose(v.set(Math.cos(a) * d, dent(d) + .009, Math.sin(a) * d), q, one)); beads.setColorAt(i, k.set(colors[i % 6])); }
    round.add(beads);
  },

  /* A block castle on a scrap of desk, and the bomb that is about to visit it */
  "rattle-the-desk"(g, { add, wood }) {
    add(g, new RoundedBoxGeometry(1.06, .05, .84, 2, .012), wood(), 0, .025);
    const y = .05, green = paint("#8f9a2b", .5, { clearcoat: .3 }), red = paint("#b8301f", .5, { clearcoat: .3 }), orange = paint("#e08a2c", .5, { clearcoat: .3 }), S = .2, pin = new T.CylinderGeometry(.09, .09, .2, 28);
    const face = (draw: string, ink: string) => new T.MeshStandardMaterial({ roughness: .6, map: drawn(128, x => { x.fillStyle = "#e9c48d"; x.fillRect(0, 0, 128, 128); x.strokeStyle = x.fillStyle = ink; x.lineWidth = 7; x.strokeRect(11, 11, 106, 106); x.font = "700 84px 'Familjen Grotesk',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(draw, 64, 70); }) });
    const block = (t: string, ink: string, x: number, h: number, z: number, turn: number) => { const b = add(g, new T.BoxGeometry(S, S, S), face(t, ink), x, y + S / 2 + h, z); b.rotation.y = turn; };
    block("D", "#c23a22", -.17, 0, -.08, .04); block("K", "#23705a", .17, 0, -.08, -.05);
    const arch = new T.Shape([new T.Vector2(-.27, 0), new T.Vector2(-.27, .2), new T.Vector2(.27, .2), new T.Vector2(.27, 0), new T.Vector2(.11, 0)]); arch.absarc(0, 0, .11, 0, Math.PI, false); arch.lineTo(-.27, 0);
    add(g, new T.ExtrudeGeometry(arch, { depth: .17, bevelSize: .008, bevelThickness: .008, curveSegments: 20 }), green, 0, y + S + .008, -.165);
    block("!", "#1f4f9c", 0, .425, -.08, .3);
    for (const [x, z, m] of [[-.39, -.12, green], [.39, -.12, red]] as [number, number, T.Material][]) { add(g, pin, m, x, y + .1, z); add(g, pin, m === red ? green : red, x, y + .302, z); add(g, new T.ConeGeometry(.1, .15, 28), orange, x, y + .48, z); }
    for (const [x, z, a] of [[-.36, .22, .3], [-.27, .25, .3], [-.18, .28, .3]]) { const d = add(g, new RoundedBoxGeometry(.022, .14, .07, 2, .006), paint("#f3e7cf", .4), x, y + .07, z); d.rotation.y = a; }
    const bomb = new T.Group; bomb.position.set(.24, y + .115, .24); bomb.rotation.set(.1, -.35, -.12); g.add(bomb); const brass = paint("#c99a2e", .3, { metalness: 1 });
    add(bomb, new T.SphereGeometry(.1, 32, 22), paint("#17131a", .18, { clearcoat: 1 })); add(bomb, new T.CylinderGeometry(.034, .038, .03, 20), brass, 0, .1); add(bomb, new T.CylinderGeometry(.007, .007, .06, 8), paint("#eadfc8"), .006, .14).rotation.z = -.3;
    add(bomb, new T.IcosahedronGeometry(.018, 0), new T.MeshBasicMaterial({ color: "#ffb52e" }), .016, .175).castShadow = false;
    for (const k of [-1, 1]) { add(bomb, new T.SphereGeometry(.02, 14, 10), paint("#ffffff", .3), .032 * k, .022, .086); add(bomb, new T.SphereGeometry(.0095, 10, 8), paint("#101014", .2), .031 * k, .02, .103); add(bomb, new T.SphereGeometry(.03, 14, 10).scale(1, .6, 1.35), red, .05 * k, -.1, .03); }
  },

  /* A spiral of xylophone keys around a post. The chrome marble has come down from the top, and the keys it touched have their color */
  "marble-run-music-box"(g, { add, wood }) {
    add(g, new T.CylinderGeometry(.47, .49, .06, 64), wood(), 0, .03);
    const run = g.userData.alive = new T.Group, steel = paint("#8d939c", .25, { metalness: 1 }), ivory = paint("#efe8d8", .22, { clearcoat: 1 }), n = 13, at = 7; g.add(run);
    add(run, new T.CylinderGeometry(.022, .022, .96, 18), steel, 0, .54); add(run, new T.SphereGeometry(.042, 22, 16), steel, 0, 1.03);
    const key = new RoundedBoxGeometry(.18, .05, .29, 3, .018), arm = new T.CylinderGeometry(.007, .007, .3, 8).rotateX(Math.PI / 2), screw = new T.SphereGeometry(.011, 10, 8);
    for (let i = 0; i < n; i++) {
      const k = new T.Group; k.rotation.y = i * .62 + 2.4; k.position.y = .16 + i * .064; run.add(k);
      const tile = add(k, key, i < at ? ivory : paint("#" + new T.Color().setHSL((i - at) / (n - at) * .85 + .38, .85, .55).getHexString(), .22, { clearcoat: 1 }), 0, 0, .33); tile.rotation.z = -.12;
      add(k, arm, steel, 0, -.03, .16); for (const z of [.24, .42]) add(k, screw, steel, 0, .026, z);
      if (i === at) add(k, new T.SphereGeometry(.088, 36, 26), paint("#f2f4f8", .04, { metalness: 1 }), 0, .118, .33);
    }
  },

  /* A shop shelf on a pegboard: made-up games with yellow price labels, and one big tag that has been marked down a little too often */
  "fake-sale-detector"(g, { add }) {
    const navy = paint("#27304a", .85), pegs = drawn(256, x => { x.fillStyle = "#2b3552"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#10162a"; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(16 + i * 32, 16 + k * 32, 4.5, 0, 7); x.fill(); } });
    add(g, new RoundedBoxGeometry(1.1, .05, .62, 2, .012), navy, 0, .025); add(g, new T.BoxGeometry(1.06, .86, .03), [navy, navy, navy, navy, new T.MeshStandardMaterial({ map: pegs, roughness: .9 }), navy] as any, 0, .47, -.24);
    add(g, new T.BoxGeometry(1.06, .022, .2), paint("#76809c", .35, { metalness: .7 }), 0, .4, -.13);
    const art = (sky: string, ink: string, kind: number) => new T.MeshStandardMaterial({ roughness: .35, map: drawn(256, x => {
      x.fillStyle = sky; x.fillRect(0, 0, 256, 256); x.fillStyle = ink; x.beginPath();
      if (!kind) { x.arc(128, 104, 54, 0, 7); x.fill(); x.fillRect(0, 176, 256, 12); } else if (kind === 1) { x.moveTo(20, 196); x.lineTo(104, 50); x.lineTo(152, 130); x.lineTo(180, 92); x.lineTo(238, 196); x.fill(); } else for (let i = 0; i < 5; i++) x.fillRect(26 + i * 44, 180 - [60, 110, 84, 134, 48][i], 30, [60, 110, 84, 134, 48][i]);
      x.fillRect(48, 212, 160, 16);
    }) });
    const price = (big: string, was: string) => new T.MeshStandardMaterial({ roughness: .6, map: drawn(256, x => { x.fillStyle = "#ffd60a"; x.fillRect(0, 0, 256, 256); x.fillStyle = x.strokeStyle = "#141a2c"; x.textAlign = "center"; x.font = "700 104px 'Familjen Grotesk',sans-serif"; x.fillText(big, 128, 128); x.font = "600 54px 'Familjen Grotesk',sans-serif"; x.fillText(was, 128, 212); x.lineWidth = 7; x.beginPath(); x.moveTo(62, 206); x.lineTo(194, 186); x.stroke(); }) });
    ([[-.34, "#e2572c", "#ffe2a8", 0, "$4"], [0, "#17705f", "#c9f2d4", 1, "$18"], [.34, "#5b3fa8", "#ffc4e4", 2, "$35"]] as [number, string, string, number, string][]).forEach(([x, a, b, kind, cost]) => {
      const side = paint(a, .4); add(g, new T.BoxGeometry(.26, .37, .06), [side, side, side, side, art(a, b, kind), side] as any, x, .6, -.12);
      const tag = add(g, new T.PlaneGeometry(.22, .13), price(cost, "$60"), x, .338, -.024);   // just clear of the shelf edge: at the same depth the two flicker
      tag.castShadow = false;
    });
    const tag = g.userData.alive = new T.Group; tag.position.set(.36, .06, .2); tag.scale.setScalar(.72); g.add(tag);
    const shape = new T.Shape([[-.21, 0], [.21, 0], [.21, .27], [.13, .35], [-.13, .35], [-.21, .27]].map(([x, y]) => new T.Vector2(x, y))), hole = new T.Path; hole.absarc(0, .305, .022, 0, 7); shape.holes.push(hole);
    add(tag, new T.ExtrudeGeometry(shape, { depth: .02, bevelSize: .004, bevelThickness: .004 }).translate(0, 0, -.01), paint("#ffd60a", .55)); for (const k of [0, 1]) { const f = add(tag, new T.PlaneGeometry(.38, .25), price("$18", "$60"), 0, .135, k ? -.016 : .016); f.rotation.y = k * Math.PI; f.castShadow = false; }
    add(g, new T.CylinderGeometry(.11, .12, .02, 28), paint("#76809c", .35, { metalness: .7 }), .36, .055, .2);
  },

  /* A silver dollar as a turntable, carrying what it once bought */
  "what-a-dollar-was"(g, { add }) {
    const coin = g.userData.alive = new T.Group; g.add(coin); const silver = "#c9d2d4", R = .56;
    const face = drawn(1024, x => {
      x.fillStyle = "#dfe6e4"; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.strokeStyle = x.fillStyle = "#26423c"; x.lineWidth = 5; for (const r of [500, 398, 180]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
      x.lineWidth = 1.6; x.globalAlpha = .55; for (let i = 0; i < 48; i++) { x.rotate(Math.PI / 24); x.beginPath(); x.ellipse(0, 90, 60, 96, 0, 0, 7); x.stroke(); } x.globalAlpha = 1;
      x.font = "700 74px 'Familjen Grotesk',sans-serif"; x.textAlign = "center"; const t = "ONE DOLLAR \u2605 IN GOODS WE TRUST \u2605 "; for (const c of t) { x.fillText(c, 0, -424); x.rotate(Math.PI * 2 / t.length); }
    });
    const edge = paint(silver, .3, { metalness: .85 }); add(coin, new T.CylinderGeometry(R, R, .075, 96), [edge, new T.MeshStandardMaterial({ map: face, roughness: .5, metalness: .25 }), edge] as any, 0, .04);
    const reeds = new T.InstancedMesh(new T.BoxGeometry(.012, .06, .012), edge, 110), m = new T.Matrix4; for (let i = 0; i < 110; i++) reeds.setMatrixAt(i, m.makeRotationY(i / 110 * Math.PI * 2).setPosition(Math.sin(i / 110 * Math.PI * 2) * R, .04, Math.cos(i / 110 * Math.PI * 2) * R)); coin.add(reeds);
    const rim = add(coin, new T.TorusGeometry(R - .012, .012, 8, 96).rotateX(Math.PI / 2), edge, 0, .078); rim.castShadow = false;
    add(coin, new T.CylinderGeometry(.12, .15, .1, 40), paint("#e4e9e6", .5), 0, .125);
    const at = (deg: number, d = .33) => { const o = new T.Group, a = deg * Math.PI / 180; o.position.set(Math.sin(a) * d, .078, Math.cos(a) * d); o.rotation.y = a; coin.add(o); return o; };
    const crust = paint("#b9722f", .8), milk = paint("#fbf8ef", .25, { clearcoat: .8 }), red = paint("#c5342c", .5), blue = paint("#5b95d6", .6), white = paint("#f6f2e8", .7), shell = paint("#eec9a4", .6), gold = paint("#e8b23a", .28, { metalness: 1 }), tin = paint("#7a2f22", .5);
    const loaf = (o: T.Object3D, x: number, y: number, z: number) => { add(o, new RoundedBoxGeometry(.19, .08, .095, 4, .03), crust, x, y + .04, z); add(o, new T.CapsuleGeometry(.05, .1, 6, 16).rotateZ(Math.PI / 2), crust, x, y + .075, z); };
    let o = at(0); loaf(o, -.03, 0, -.03); loaf(o, .03, 0, .075);
    o = at(62); for (const [x, z] of [[-.08, 0], [0, .03], [.08, 0], [-.04, -.08], [.045, -.08]]) { add(o, new T.CylinderGeometry(.033, .035, .11, 20), milk, x, .055, z); add(o, new T.CylinderGeometry(.016, .032, .045, 20), milk, x, .132, z); add(o, new T.CylinderGeometry(.02, .02, .018, 16), red, x, .162, z); }
    o = at(122); for (let i = 0; i < 6; i++) { const y = .05 + (i > 3 ? .1 : 0), x = i > 3 ? (i - 4.5) * .085 : (i % 2 - .5) * .09, z = i > 3 ? 0 : (i < 2 ? .05 : -.05); add(o, new T.BoxGeometry(.078, .098, .078), blue, x, y, z); add(o, new T.BoxGeometry(.08, .03, .08), white, x, y + .012, z); }
    o = at(180); for (const [x, y, z] of [[-.06, 0, 0], [.06, 0, 0], [0, .11, 0]]) { add(o, new T.CylinderGeometry(.05, .05, .1, 28), tin, x, y + .05, z); add(o, new T.CylinderGeometry(.052, .052, .014, 28), gold, x, y + .1, z); }
    o = at(240); const egg = new T.SphereGeometry(.036, 18, 14).scale(1, 1, 1.25); for (let i = 0; i < 12; i++) add(o, egg, shell, (i % 4 - 1.5) * .068, i < 8 ? .034 : .085, (i < 8 ? (i >> 2) - .5 : 0) * .085);
    o = at(302); for (const x of [-.05, .05]) { add(o, new RoundedBoxGeometry(.085, .17, .06, 3, .012), red, x, .085); add(o, new T.CylinderGeometry(.012, .012, .03, 12), gold, x - .02, .18); }
    const bar = new T.CylinderGeometry(.03, .045, .12, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).rotateZ(0); for (const [x, y, z, t] of [[-.035, .2, 0, 0], [.035, .2, 0, 0], [0, .255, 0, .5]]) add(coin, bar, gold, x, y, z).rotation.y = t;
  },

  /* An open book, torn down the middle. The pages are the site's own: Cary on blue, Longfellow on pink, Dante's words in the gap, which is as wide as the two disagree in that place */
  "two-translations"(g, { add, wood }) {
    const W = 1.22, D = .88, tilt = .8, lip = .07, dark = "#2b1030", gold = "#f4c04d", half = W / 2, all = new T.Group; g.add(all);
    let turned = 0; g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; all.rotation.y = Math.sin(v * 1.2) * .16; } } };   // sways, so the pages stay in front
    // The stand: a wedge under the book and a rail it rests on.
    const deep = D * Math.cos(tilt), rise = D * Math.sin(tilt), side = new T.Shape([[deep / 2, 0], [deep / 2, lip], [-deep / 2, lip + rise], [-deep / 2, 0]].map(([z, y]) => new T.Vector2(-z, y))), oak = wood();
    add(all, new T.ExtrudeGeometry(side, { depth: W - .3, bevelEnabled: false }).translate(0, 0, -(W - .3) / 2).rotateY(Math.PI / 2), oak);
    const p = new T.Group; p.position.y = lip + rise / 2; p.rotation.x = tilt; all.add(p); add(p, new RoundedBoxGeometry(W - .2, .15, .05, 3, .014), oak, 0, .065, D / 2 + .05);
    add(p, new RoundedBoxGeometry(W + .06, .03, D + .05, 3, .012), paint(dark, .45, { clearcoat: .4 }), 0, .016);
    // Both halves rise from the spine and fall to the edge, like pages do.
    const bow = (x: number) => { const a = Math.min(1, Math.abs(x) / half); return .035 + .055 * Math.sin(Math.PI * (.14 + .8 * a)); };
    const block = new T.Shape([[-half, 0], [half, 0], ...Array.from({ length: 49 }, (_, i) => { const x = half - i / 48 * W; return [x, bow(x)]; })].map(([x, y]) => new T.Vector2(x, y)));
    add(p, new T.ExtrudeGeometry(block, { depth: D, bevelEnabled: false }).translate(0, .03, -D / 2), paint("#efe6ea", .9));
    // Francesca's speech, canto 5, lines 97 to 108, with each gap as the site draws it.
    const said = [
      { gap: .423, l: ["The land, that gave me birth,", "Is situate on the coast, where Po descends", "To rest in ocean with his sequent streams."], r: ["Sitteth the city, wherein I was born,", "Upon the sea-shore where the Po descends", "To rest in peace with all his retinue."], it: [] },
      { gap: .813, l: ["Love, that in gentle heart is quickly learnt,", "Entangled him by that fair form, from me", "Ta\u2019en in such cruel sort, as grieves me still:"], r: ["Love, that on gentle heart doth swiftly seize,", "Seized this man for the person beautiful", "That was ta\u2019en from me, and still the mode offends me."], it: ["Amor, ch\u2019al cor", "gentil ratto", "s\u2019apprende"] },
      { gap: .174, l: ["Love, that denial takes from none belov\u2019d,", "Caught me with pleasing him so passing well,", "That, as thou see\u2019st, he yet deserts me not."], r: ["Love, that exempts no one beloved from loving,", "Seized me with pleasure of this man so strongly,", "That, as thou seest, it doth not yet desert me;"], it: [] },
      { gap: .002, l: ["Love brought us to one death: Caina waits", "The soul, who spilt our life. Such were their words;"], r: ["Love has conducted us unto one death;", "Caina waiteth him who quenched our life!", "These words were borne along from them to us."], it: [] }];
    const N = 1024, wide = said.map(s => 26 + s.gap * 150), r = dice(23), rough = Array.from({ length: 200 }, () => [(r() - .5) * 11, (r() - .5) * 11]);
    const at = (y: number) => { const f = Math.max(0, Math.min(3, y / N * 4 - .5)), i = Math.min(2, Math.floor(f)), t = Math.max(0, Math.min(1, (f - i - .28) / .44)); return wide[i] + (wide[i + 1] - wide[i]) * t * t * (3 - 2 * t); };
    const sheet = (grow: number, seed: number, ink: boolean) => drawn(N, c => {
      for (const k of [0, 1]) {
        c.beginPath(); c.moveTo(k * N, 0); for (let i = 0; i <= 128; i++) { const y = i * 8, j = rough[(i + seed) % 200][k]; c.lineTo(N / 2 + (k ? 1 : -1) * (at(y) - grow) + j, y); } c.lineTo(k * N, N); c.closePath();
        c.fillStyle = ink ? (k ? "#f5d9dc" : "#cfe0ea") : "#ffffff"; c.fill();
      }
      if (ink) said.forEach((s, i) => [s.l, s.r].forEach((lines, k) => { c.fillStyle = k ? "#6b1230" : "#0f3346"; c.font = "600 18px Georgia,serif"; c.textAlign = k ? "left" : "right"; lines.forEach((t, n) => c.fillText(t, N / 2 + (k ? 1 : -1) * (wide[i] + 16), i * 256 + 104 + n * 31, N / 2 - wide[i] - 34)); }));
    });
    const under = drawn(N, c => { c.fillStyle = dark; c.fillRect(0, 0, N, N); c.fillStyle = gold; c.textAlign = "center"; c.font = "italic 700 37px Georgia,serif"; said.forEach((s, i) => s.it.forEach((t, n) => c.fillText(t, N / 2, i * 256 + 92 + n * 44, 250))); });
    const leaf = (map: T.Texture, up: number, cut: boolean) => {
      const geo = new T.PlaneGeometry(W - .03, D - .03, 64, 1).rotateX(-Math.PI / 2), v = geo.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, bow(v.getX(i)) + .03 + up); geo.computeVertexNormals(); map.anisotropy = 8;
      add(p, geo, new T.MeshStandardMaterial({ map, alphaTest: cut ? .5 : 0, roughness: .85, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: .12 }));
    };
    leaf(under, .002, false); leaf(sheet(13, 61, false), .008, true); leaf(sheet(7, 17, false), .014, true); leaf(sheet(0, 0, true), .02, true);
  },

  /* Downtown Seattle as a cloisonné plate: the real streets, shore and buildings, each street in the color of who its name honors */
  "street-names"(g, { add, wood }) {
    // The plate leans on a wooden wedge, so the map can be read from the front.
    const W = 1.06, tilt = .5, deep = W * Math.cos(tilt), rise = W * Math.sin(tilt), lip = .05, brass = new T.MeshStandardMaterial({ color: "#d9a545", metalness: 1, roughness: .28 });
    const side = new T.Shape([[deep / 2, 0], [deep / 2, lip], [-deep / 2, lip + rise], [-deep / 2, 0]].map(([x, y]) => new T.Vector2(-x, y)));
    add(g, new T.ExtrudeGeometry(side, { depth: W - .08, bevelEnabled: false }).translate(0, 0, -(W - .08) / 2).rotateY(Math.PI / 2), wood());
    const p = new T.Group; p.position.y = lip + rise / 2; p.rotation.x = tilt; g.add(p);
    add(p, new RoundedBoxGeometry(W + .05, .045, W + .05, 3, .018), brass, 0, .0225); add(p, new T.BoxGeometry(W, .012, W), paint("#4a2c28", .75), 0, .042);
    const k = W / 200, top = .048, bay = new T.Shape; for (let i = 0; i < seattle.bay.length; i += 2) bay[i ? "lineTo" : "moveTo"](seattle.bay[i] * k, -seattle.bay[i + 1] * k);
    add(p, new T.ExtrudeGeometry(bay, { depth: .004, bevelEnabled: false }).rotateX(-Math.PI / 2), paint("#0d5468", .12, { clearcoat: 1 }), 0, top);
    // Every street is a strip of glass between two brass wires: a wide brass strip with a narrower, slightly higher one of color on it, and round ends that close the bends.
    const strips: { x: number, z: number, long: number, turn: number, c: string, up: number }[] = [], ends: typeof strips = [], copper = "#8a4a2a";
    // Bare and numbered streets go lowest, so the named ones stay whole where they cross.
    const low = ["bare", "number"]; Object.entries(seattle.streets).sort(([a], [b]) => low.indexOf(b) - low.indexOf(a)).forEach(([kind, lines], n) => { for (const l of lines) for (let i = 0; i < l.length; i += 2) {
      const c = (seattle.colors as Record<string, string>)[kind] ?? copper, x = l[i] * k, z = l[i + 1] * k, up = n * .0004; ends.push({ x, z, long: 1, turn: 0, c, up }); if (!i) continue;
      const a = l[i - 2] * k, b = l[i - 1] * k; strips.push({ x: (x + a) / 2, z: (z + b) / 2, long: Math.hypot(x - a, z - b), turn: -Math.atan2(z - b, x - a), c, up });
    } });
    const m = new T.Matrix4, q = new T.Quaternion, col = new T.Color, glass = paint("#ffffff", .16, { clearcoat: 1, clearcoatRoughness: .06 });
    const lay = (list: typeof strips, geo: T.BufferGeometry, wide: number, high: number, mat: T.Material, tint: boolean) => {
      const mesh = new T.InstancedMesh(geo, mat, list.length); list.forEach((s, i) => { m.compose(new T.Vector3(s.x, top + (high + s.up) / 2, s.z), q.setFromAxisAngle(UP, s.turn), new T.Vector3(geo.type === "BoxGeometry" ? s.long : wide, high + s.up, wide)); mesh.setMatrixAt(i, m); if (tint) mesh.setColorAt(i, col.set(s.c)); });
      mesh.receiveShadow = true; p.add(mesh);
    };
    const box = new T.BoxGeometry(1, 1, 1), disc = new T.CylinderGeometry(.5, .5, 1, 18);
    for (const [list, geo] of [[strips, box], [ends, disc]] as const) { lay(list, geo, .0235, .008, brass, false); lay(list, geo, .0165, .0115, glass, true); }
    // The buildings stand up from the plate in dull metal.
    const town = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: "#ffffff", metalness: .45, roughness: .5 }), seattle.buildings.length), r = dice(9);
    seattle.buildings.forEach(([x, z, w, d, a, h], i) => { const tall = .012 + h * k * .55; m.compose(new T.Vector3(x * k, top + tall / 2, z * k), q.setFromAxisAngle(UP, -a), new T.Vector3(w * k, tall, d * k)); town.setMatrixAt(i, m); town.setColorAt(i, col.set("#6d6562").multiplyScalar(.5 + r() * .6)); });
    town.castShadow = town.receiveShadow = true; p.add(town);
  },

  /* One room of the museum, painted a single teal with its edges drawn in chalk. Only the pictures, and the next room through the door, have other colors */
  "museum-of-one-color"(g, { add }) {
    const r = dice(9), teal = "#0f7466", wall = paint(teal, .95, { side: T.DoubleSide }), W = 1.12, H = .8, D = .86, t = .035, pts: number[] = [];
    const chalk = (...p: number[]) => { for (let k = 0; k < 2; k++) for (let i = 0; i + 5 < p.length; i += 3) for (let j = 0; j < 6; j++) pts.push(p[i + j] + (r() - .5) * .009); };
    add(g, new T.BoxGeometry(W, .04, D), wall, 0, .02);
    const back = new T.Shape([[-W / 2, 0], [-.13, 0], [-.13, .5], [.13, .5], [.13, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(([x, y]) => new T.Vector2(x, y)));
    add(g, new T.ExtrudeGeometry(back, { depth: t, bevelEnabled: false }), wall, 0, .04, -D / 2); add(g, new T.BoxGeometry(t, H, D), wall, -W / 2 + t / 2, .04 + H / 2, 0);
    add(g, new T.BoxGeometry(.3, .54, .012), new T.MeshBasicMaterial({ color: "#e8604c" }), 0, .29, -D / 2 - .005).castShadow = false;
    const f = -D / 2 + t + .006, l = -W / 2 + t + .006, y = .046; chalk(l, H + .04, f, W / 2, H + .04, f, W / 2, y, f); chalk(l, y, D / 2, l, y, f, -.13, y, f, -.13, .54, f, .13, .54, f, .13, y, f, W / 2, y, f); chalk(l, y, f, l, H + .04, f, l, H + .04, D / 2, l, y, D / 2);
    chalk(l + .1, y, D / 2 - .06, -.13, y, f); chalk(W / 2 - .1, y, D / 2 - .06, .13, y, f);
    const art = (sky: string, dabs: string[], round: boolean) => new T.MeshStandardMaterial({ roughness: .7, map: drawn(256, x => { x.fillStyle = sky; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { x.fillStyle = dabs[Math.floor(r() * dabs.length)]; x.globalAlpha = .55 + r() * .4; const v = r(), u = r(); x.beginPath(); if (round) x.ellipse(u * 256, 40 + v * 216, 5 + v * 15, 2 + v * 5, 0, 0, 7); else x.ellipse(u * 256, v * 256, 4, 15, .5 + Math.sin(u * 6) * .7, 0, 7); x.fill(); } }) });
    const hang = (x: number, y: number, z: number, w: number, h: number, turn: number, m: T.Material) => { const o = new T.Group; o.position.set(x, y, z); o.rotation.y = turn; g.add(o); add(o, new T.BoxGeometry(w + .035, h + .035, .02), paint("#efe9d6", .6)); add(o, new T.BoxGeometry(w, h, .008), m, 0, 0, .012); };
    hang(-.33, .5, f + .008, .25, .2, 0, art("#2f7f94", ["#8fc4b5", "#d6e6c8", "#e79bb4", "#1f5a78", "#5fa88e"], true)); hang(.35, .5, f + .008, .22, .3, 0, art("#c9d6a8", ["#1d6b5c", "#3f9a86", "#f2d27a", "#13433f"], false));
    hang(l + .008, .48, .02, .42, .28, Math.PI / 2, art("#7fb7ae", ["#0e4f55", "#e8f0dc", "#2f8a83", "#f0a36a", "#16706a"], true));
    const lines = new T.BufferGeometry; lines.setAttribute("position", new T.Float32BufferAttribute(pts, 3)); g.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color: "#f2f4e4" })));
    add(g, new T.BoxGeometry(.17, .24, .17), wall, .3, .16, .16);
    const vase = g.userData.alive = new T.Group; vase.position.set(.3, .28, .16); g.add(vase);
    add(vase, new T.LatheGeometry([[0, 0], [.04, 0], [.072, .06], [.07, .11], [.03, .165], [.027, .19], [.046, .21]].map(([x, y]) => new T.Vector2(x, y)), 40), paint("#f2efe2", .6, { side: T.DoubleSide }));
    for (let i = 0; i < 9; i++) add(vase, new T.SphereGeometry(.0125, 10, 8), paint("#e8604c", .7), Math.cos(i * .698) * .067, .085 + (i % 2) * .02, Math.sin(i * .698) * .067);
  },

  /* A chestnut creature on matchstick legs, with its small child behind it, on squared paper with a tape measure */
  "wobbly-creatures"(g, { add }) {
    const sheet = new T.MeshStandardMaterial({ roughness: .95, map: drawn(512, x => { x.fillStyle = "#2f62ad"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "#7fa6dc"; x.lineWidth = 1.5; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 512); x.moveTo(0, i * 32); x.lineTo(512, i * 32); x.stroke(); } }) });
    const tape = new T.MeshStandardMaterial({ roughness: .6, map: drawn(512, x => { x.fillStyle = "#f6c52c"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#2a1b10"; for (let i = 0; i < 40; i++) x.fillRect(i * 12.8, 0, 3, i % 5 ? 190 : 330); }) });
    add(g, new T.BoxGeometry(1.14, .024, .92), [sheet, sheet, sheet, sheet, sheet, sheet] as any, 0, .012); add(g, new T.BoxGeometry(1.14, .012, .1), tape, 0, .03, .36);
    const nut = paint("#7a3413", .22, { clearcoat: .8 }), pale = paint("#d9ad77", .8), match = paint("#ecd09a", .8), tip = paint("#c9251c", .55), white = paint("#ffffff", .25), dark = paint("#120c0a", .2), ball = new T.SphereGeometry(1, 30, 22), stick = new T.CylinderGeometry(.013, .013, 1, 8);
    const rod = (o: T.Object3D, a: T.Vector3, b: T.Vector3) => { const m = add(o, stick, match); m.position.lerpVectors(a, b, .5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); };
    const creature = (o: T.Object3D, wool: string, phase: number) => {
      const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
      for (const [x, y, s] of [[-.2, .4, .125], [.02, .43, .14], [.31, .6, .13]]) { const b = add(o, ball, nut, x, y); b.scale.set(s, s * .88, s); const cap = add(o, ball, pale, x - s * .1, y - s * .42); cap.scale.set(s * .72, s * .52, s * .72); }
      rod(o, V(.08, .47, 0), V(.28, .56, 0));
      [[-.24, 1], [-.24, -1], [.06, 1], [.06, -1]].forEach(([x, k], i) => { const s = Math.sin(phase + i * 2.2) * .12, hip = V(x, .36, .07 * k), knee = V(x + s + .05, .2, .15 * k), foot = V(x + s * 1.7 - .02, .035, .17 * k); rod(o, hip, knee); rod(o, knee, foot); add(o, ball, match, knee.x, knee.y, knee.z).scale.setScalar(.018); add(o, ball, tip, foot.x, foot.y, foot.z).scale.setScalar(.03); });
      for (const k of [-1, 1]) { add(o, ball, white, .385, .655, .055 * k).scale.setScalar(.044); add(o, ball, dark, .42, .66, .06 * k).scale.setScalar(.021); }
      const scarf = paint(wool, .95); for (let i = 0; i < 3; i++) { const t = add(o, new T.TorusGeometry(.045, .016, 8, 22), scarf, .17 + i * .018, .5 + i * .014, 0); t.rotation.y = Math.PI / 2; } add(o, new T.CapsuleGeometry(.014, .09, 4, 8), scarf, .17, .43, .05).rotation.x = .25;
    };
    const big = g.userData.alive = new T.Group; big.position.set(.03, .024, .04); big.rotation.y = -.25; g.add(big); const inner = new T.Group; inner.position.x = -.06; big.add(inner); creature(inner, "#8fd14f", .4);
    const kid = new T.Group; kid.position.set(-.33, .036, .27); kid.scale.setScalar(.42); kid.rotation.y = -.15; g.add(kid); creature(kid, "#ff8fc0", 2.1);
    const cap = new T.Group; cap.position.set(.4, .02, -.3); g.add(cap); add(cap, new T.CylinderGeometry(.03, .045, .2, 18), paint("#f3e8d2", .8), 0, .1); add(cap, new T.SphereGeometry(.14, 30, 14, 0, 7, 0, 1.6), paint("#c8261d", .4, { clearcoat: .5 }), 0, .17).scale.y = .8; for (let i = 0; i < 9; i++) { const a = i * 2.4, e = .35 + (i % 3) * .38; add(cap, new T.SphereGeometry(.015, 8, 6), white, Math.sin(e) * Math.cos(a) * .138, .17 + Math.cos(e) * .111, Math.sin(e) * Math.sin(a) * .138); }
  },

  /* The Princess as a paper theater: the game's own seven sheets, set apart inside a box, with cards and favor tokens in front of it */
  async "love-letter"(g, { add }) {
    const sheet = new Image; sheet.src = loveCards.src; await sheet.decode();
    const map = new T.Texture(sheet); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
    const W = .66, H = W * 1.397, D = .2, navy = paint("#232c6b", .6), gold = paint("#e9a83c", .45, { clearcoat: .4 }), cream = paint("#fff4dc", .85), red = paint("#b9232b", .4, { clearcoat: .5 });
    const ink = new T.MeshStandardMaterial({ map, alphaTest: .4, alphaToCoverage: true, roughness: .85, side: T.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: .12 });
    /** Picture `i` of the sheet, five to a row. */
    const cut = (i: number, w = W) => { const p = new T.PlaneGeometry(w, w * 1.397), uv = p.attributes.uv; for (let n = 0; n < 4; n++) uv.setXY(n, (i % 5 + uv.getX(n)) / 5, 1 - ((i / 5 | 0) + 1 - uv.getY(n)) / 2); return p; };
    const stage = new T.Group; stage.position.set(0, 0, -.17); g.add(stage);
    let turned = 0; g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; stage.rotation.y = Math.sin(v * 1.4) * .55; } } };   // sways, so she never turns her back
    add(stage, new T.CylinderGeometry(.43, .45, .05, 72), gold, 0, .025); add(stage, new T.CylinderGeometry(.405, .405, .012, 72), navy, 0, .056);
    const box = new T.Group; box.position.set(0, .062, 0); stage.add(box);
    for (const k of [-1, 1]) { add(box, new RoundedBoxGeometry(.03, H + .06, D + .04, 3, .008), navy, k * (W / 2 + .015), H / 2 + .03); add(box, new T.BoxGeometry(W + .002, .03, D + .04), navy, 0, k > 0 ? H + .045 : .015); add(box, new RoundedBoxGeometry(.03, H + .06, .016, 3, .006), gold, k * (W / 2 + .015), H / 2 + .03, D / 2 + .022); add(box, new RoundedBoxGeometry(W + .06, .03, .016, 3, .006), gold, 0, k > 0 ? H + .045 : .015, D / 2 + .022); }
    add(box, new T.BoxGeometry(W + .002, H + .002, .02), navy, 0, H / 2 + .03, -D / 2 - .008); add(box, cut(8, W * .94).rotateY(Math.PI), ink, 0, H / 2 + .03, -D / 2 - .0195);
    [0, .045, .165, .085, .102, .118, .195].forEach((z, i) => add(box, cut(i), ink, 0, H / 2 + .03, -D / 2 + .004 + z));
    // Played cards on the table, each lying on the one before
    const flat = (i: number, x: number, z: number, turn: number, y: number) => { const c = new T.Group; c.position.set(x, y, z); c.rotation.y = turn; g.add(c); add(c, new RoundedBoxGeometry(.3, .008, .419, 2, .003), cream, 0, .004); add(c, cut(i, .3).rotateX(-Math.PI / 2), ink, 0, .0086).castShadow = false; };
    flat(8, -.5, .43, .5, 0); flat(9, -.4, .47, .16, .009); flat(7, -.28, .5, -.14, .018);
    // Wax-red tokens with a heart, three stacked and two beside them
    const seal = drawn(256, c => { c.fillStyle = "#b9232b"; c.fillRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = "#f6cf74"; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.beginPath(); c.moveTo(128, 190); c.bezierCurveTo(40, 128, 72, 62, 128, 102); c.bezierCurveTo(184, 62, 216, 128, 128, 190); c.fill(); });
    const coin = new T.LatheGeometry([[0, 0], [.08, 0], [.092, .008], [.095, .022], [.092, .036], [.082, .044], [0, .044]].map(([x, y]) => new T.Vector2(x, y)), 56), face = new T.CircleGeometry(.08, 48).rotateX(-Math.PI / 2), print = new T.MeshPhysicalMaterial({ map: seal, roughness: .4, clearcoat: .5 });
    const token = (x: number, y: number, z: number, turn: number) => { const o = new T.Group; o.position.set(x, y, z); o.rotation.y = turn; g.add(o); add(o, coin, red); add(o, face, print, 0, .0446).castShadow = false; };
    token(.36, 0, .43, .2); token(.367, .044, .425, -.5); token(.358, .088, .432, .1); token(.56, 0, .5, .3); token(.2, 0, .55, -.25);
  },

  /* The world, with cities, the routes between them and cubes of four diseases, and the team of four standing around it */
  "pandemic"(g, { add }) {
    const R = .36, w = g.userData.alive = new T.Group; w.position.y = .56; w.rotation.set(.22, -.5, -.12); g.add(w);
    const land = [[-168, 66, -140, 70, -95, 72, -80, 73, -62, 58, -56, 50, -70, 43, -81, 31, -81, 25, -97, 27, -97, 18, -88, 16, -78, 8, -84, 9, -105, 20, -117, 32, -125, 42, -130, 55, -152, 59], [-78, 9, -62, 10, -50, 0, -35, -7, -40, -22, -55, -35, -66, -45, -69, -54, -75, -48, -71, -18, -81, -5], [-17, 15, -6, 35, 11, 37, 32, 31, 43, 12, 51, 11, 40, -3, 40, -16, 32, -28, 19, -35, 12, -17, 9, 4, -8, 5], [-9, 37, -9, 43, 0, 49, 8, 54, 6, 60, 20, 70, 40, 67, 70, 72, 105, 77, 140, 73, 179, 68, 160, 60, 142, 54, 130, 42, 121, 39, 121, 28, 108, 20, 108, 11, 103, 2, 98, 16, 89, 22, 80, 14, 77, 8, 72, 20, 66, 25, 57, 26, 58, 22, 44, 13, 35, 28, 36, 36, 27, 37, 22, 37, 16, 41, 12, 45, 3, 42], [114, -22, 130, -12, 142, -11, 153, -26, 149, -38, 138, -34, 116, -34], [-52, 60, -20, 70, -20, 82, -60, 82, -70, 77], [-5, 50, 1, 52, -3, 58, -6, 57], [131, 31, 140, 36, 144, 44, 139, 38], [44, -24, 50, -15, 47, -25], [96, 5, 106, -6, 104, -2], [109, 1, 118, 6, 116, -4], [131, -2, 150, -9, 140, -8]];
    const map = drawn(1024, x => { x.fillStyle = "#17344f"; x.fillRect(0, 0, 1024, 1024); x.fillStyle = x.strokeStyle = "#e6dcc0"; x.lineJoin = "round"; x.lineWidth = 7; for (const p of land) { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo((p[i] + 180) / 360 * 1024, (90 - p[i + 1]) / 180 * 1024); x.closePath(); x.fill(); x.stroke(); } });
    add(w, new T.SphereGeometry(R, 64, 44), new T.MeshPhysicalMaterial({ map, roughness: .5, clearcoat: .35 }));
    const at = (lon: number, lat: number, k = 1) => { const a = (lon + 180) * Math.PI / 180, b = (90 - lat) * Math.PI / 180; return new T.Vector3(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(R * k); };
    const hue = ["#2f7fe0", "#f2bd1d", "#d9342b", "#2b2b33"].map(c => paint(c, .3, { clearcoat: .6 }));
    const city: [number, number, number, number][] = [[-122, 38, 0, 1], [-88, 42, 0, 2], [-74, 41, 0, 1], [0, 51, 0, 3], [2, 45, 0, 1], [-99, 19, 1, 2], [-74, 4, 1, 1], [-47, -23, 1, 3], [3, 7, 1, 2], [28, -26, 1, 1], [31, 30, 3, 2], [51, 35, 3, 3], [77, 28, 3, 1], [37, 56, 3, 1], [100, 14, 2, 1], [114, 23, 2, 3], [116, 40, 2, 2], [139, 36, 2, 1], [151, -33, 2, 2]];
    const routes: number[] = [], cube = new T.BoxGeometry(.036, .036, .036), dot = new T.SphereGeometry(.013, 12, 8); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 7], [7, 8], [8, 9], [8, 10], [4, 10], [10, 11], [11, 12], [3, 13], [13, 11], [12, 14], [14, 15], [15, 16], [16, 17], [14, 18]]) { const p = at(city[a][0], city[a][1]), q = at(city[b][0], city[b][1]), n = 14, one = (i: number) => p.clone().lerp(q, i / n).normalize().multiplyScalar(R * (1.008 + .05 * Math.sin(i / n * Math.PI))); for (let i = 0; i < n; i++) routes.push(...one(i).toArray(), ...one(i + 1).toArray()); }
    const net = new T.BufferGeometry; net.setAttribute("position", new T.Float32BufferAttribute(routes, 3)); w.add(new T.LineSegments(net, new T.LineBasicMaterial({ color: "#ff9c7a" })));
    city.forEach(([lon, lat, c, n]) => { const o = new T.Group; o.position.copy(at(lon, lat)); o.quaternion.setFromUnitVectors(UP, o.position.clone().normalize()); w.add(o); add(o, dot, hue[c]); for (let i = 0; i < n; i++) add(o, cube, hue[c], (i - (n - 1) / 2) * .042, .026 + (n === 3 && i === 1 ? .036 : 0), n === 3 && i === 1 ? 0 : .022); });
    const base = paint("#2a2220", .45, { clearcoat: .5 }); add(g, new T.CylinderGeometry(.24, .28, .05, 56), base, 0, .025); add(g, new T.CylinderGeometry(.022, .03, .2, 20), base, 0, .13);
    const pawn = new T.LatheGeometry([[0, 0], [.062, 0], [.062, .02], [.036, .05], [.022, .12], [.034, .135], [.02, .145], [0, .145]].map(([x, y]) => new T.Vector2(x, y)), 32);
    ["#f08a24", "#f4f1e8", "#35a86b", "#d85f9e"].forEach((c, i) => { const m = paint(c, .35, { clearcoat: .5 }), a = .35 + i * .82 - .95, x = Math.sin(a) * .47, z = Math.cos(a) * .47; add(g, pawn, m, x, 0, z); add(g, new T.SphereGeometry(.036, 22, 16), m, x, .17, z); });
  },

  /* The nineteen tiles of the opening, with number tokens and two settlements for each of four players */
  "catan"(g, { add, wood }) {
    const s = .128, dx = s * Math.sqrt(3), hexa = (r: number, h: number) => new T.CylinderGeometry(r, r, h, 6), r = dice(17);
    add(g, hexa(.66, .05).rotateY(Math.PI / 6), wood(), 0, .025); add(g, hexa(.615, .03).rotateY(Math.PI / 6), paint("#2f7ea8", .25, { clearcoat: .8 }), 0, .055);
    const b = g.userData.alive = new T.Group; b.position.y = .07; g.add(b);
    const kinds = ["#2f6b34", "#8cc152", "#e8b53a", "#b5562c", "#7f8791"].map(c => paint(c, .85)), sand = paint("#dcc48c", .95), tree = paint("#1f4f28", .9), rock = paint("#a4abb3", .9), wheat = paint("#f3cf62", .9), clay = paint("#8e3d1d", .9), wool = paint("#f7f4ea", .95);
    const token = (n: number) => new T.MeshStandardMaterial({ roughness: .6, map: drawn(128, x => { x.fillStyle = "#f6ecd2"; x.fillRect(0, 0, 128, 128); x.fillStyle = n === 6 || n === 8 ? "#c0271d" : "#2a1b10"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 76px 'Familjen Grotesk',sans-serif"; x.fillText(String(n), 64, 60); const d = 6 - Math.abs(7 - n); for (let i = 0; i < d; i++) { x.beginPath(); x.arc(64 + (i - (d - 1) / 2) * 13, 102, 4.5, 0, 7); x.fill(); } }) });
    const nums = [5, 2, 6, 3, 8, 10, 9, 12, 11, 4, 8, 10, 9, 4, 5, 6, 3, 11], kind = [0, 1, 2, 3, 1, 4, 2, 0, 4, 1, 0, 2, 3, 4, 1, 2, 0, 3], edge = paint("#f6ecd2", .6); let k = 0;
    for (let q = -2; q <= 2; q++) for (let p = Math.max(-2, -q - 2); p <= Math.min(2, 2 - q); p++) {
      const x = (p + q / 2) * dx, z = q * s * 1.5, desert = !q && !p, c = kind[k]; add(b, hexa(s * .965, .05), desert ? sand : kinds[c], x, .025, z); if (desert) continue;
      add(b, new T.CylinderGeometry(.05, .05, .012, 28).rotateY(Math.PI / 2), [edge, token(nums[k]), edge] as any, x, .056, z); k++;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + r() * .5, d = s * (.6 + r() * .1), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (c === 0) add(b, new T.ConeGeometry(.02, .062, 7), tree, X, .08, Z); else if (c === 4 && i % 2) add(b, new T.ConeGeometry(.034, .07, 5), rock, X, .08, Z); else if (c === 2) add(b, new T.CylinderGeometry(.009, .012, .035, 6), wheat, X, .066, Z); else if (c === 3 && i % 2) add(b, new T.BoxGeometry(.034, .022, .02), clay, X, .06, Z).rotation.y = a; else if (c === 1 && i % 3 === 0) add(b, new T.SphereGeometry(.015, 10, 8), wool, X, .064, Z).scale.x = 1.35; }
    }
    const house = new T.ExtrudeGeometry(new T.Shape([[-.03, 0], [.03, 0], [.03, .035], [0, .064], [-.03, .035]].map(([x, y]) => new T.Vector2(x, y))), { depth: .062, bevelSize: .002, bevelThickness: .002 }).translate(0, 0, -.031);
    ([[0, -1, "#d2322a"], [2, 2, "#d2322a"], [1, -2, "#2f62c9"], [-2, -1, "#2f62c9"], [-1, 2, "#f4f1e8"], [3, 1, "#f4f1e8"], [-3, 1, "#ef8b26"], [1, 1, "#ef8b26"]] as [number, number, string][]).forEach(([i, j, c], n) => {
      const z = j > 0 ? (j - .5) * 1.5 * s + s * .25 * (Math.abs(i + j) % 2 ? 1 : -1) : (j + .5) * 1.5 * s + s * .25 * (Math.abs(i + j) % 2 ? 1 : -1); const o = add(b, house, paint(c, .4, { clearcoat: .4 }), i * dx / 2, .05, z); o.rotation.y = n * .9; o.scale.setScalar(1.25);
    });
  },

  /* Round-robin: one process is on the chip, and the others go around it waiting for their turn */
  "cpu-scheduler"(g, { add }) {
    const board = new T.MeshStandardMaterial({ roughness: .55, map: drawn(512, x => { x.fillStyle = "#124a3a"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "#3f9a72"; x.lineWidth = 4; x.fillStyle = "#e3bd57"; for (let k = 0; k < 4; k++) { x.setTransform(1, 0, 0, 1, 256, 256); x.rotate(k * Math.PI / 2); for (let i = -4; i <= 4; i++) { const o = i * 17, e = i * 48; x.beginPath(); x.moveTo(o, 60); x.lineTo(o, 118 + Math.abs(i) * 7); x.lineTo(e, 118 + Math.abs(i) * 7 + Math.abs(e - o) * .7); x.lineTo(e, 236); x.stroke(); x.beginPath(); x.arc(e, 236, 7, 0, 7); x.fill(); } } }) }), rim = paint("#0d3529", .6);
    add(g, new RoundedBoxGeometry(1.12, .04, 1.12, 2, .012), rim, 0, .02); const top = add(g, new T.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), board, 0, .0412); top.castShadow = false;
    const gold = paint("#d9ae4a", .25, { metalness: 1 }), pins = new T.InstancedMesh(new T.BoxGeometry(.018, .02, .05), gold, 44), m = new T.Matrix4; for (let i = 0; i < 44; i++) { const a = Math.floor(i / 11) * Math.PI / 2, o = (i % 11 - 5) * .032; m.makeRotationY(a).setPosition(Math.cos(a) * o + Math.sin(a) * .21, .052, -Math.sin(a) * o + Math.cos(a) * .21); pins.setMatrixAt(i, m); } g.add(pins);
    add(g, new T.BoxGeometry(.4, .06, .4), paint("#17191c", .5), 0, .075); add(g, new RoundedBoxGeometry(.31, .03, .31, 2, .01), paint("#b9bec6", .3, { metalness: .9 }), 0, .118);
    const block = (o: T.Object3D, n: number, c: string, x: number, y: number, z: number, turn: number, tall: number) => { const label = new T.MeshStandardMaterial({ roughness: .4, map: drawn(128, k => { k.fillStyle = c; k.fillRect(0, 0, 128, 128); k.fillStyle = "#15100c"; k.textAlign = "center"; k.textBaseline = "middle"; k.font = "700 74px 'Familjen Grotesk',sans-serif"; k.fillText("P" + n, 64, 70); }) }), side = paint(c, .4, { clearcoat: .4 }); const b = add(o, new T.BoxGeometry(.155, tall, .155), [side, side, label, side, label, label] as any, x, y + tall / 2, z); b.rotation.y = turn; return b; };
    block(g, 3, "#ffd23f", 0, .133, 0, .2, .2);
    const ring = g.userData.alive = new T.Group; g.add(ring); const hues = ["#ff7a59", "#6cc6ff", "", "#b79bff", "#7ddc8a", "#ff9ecb", "#ffb347"], tall = [.12, .28, 0, .18, .34, .1, .22]; let i = 0;
    hues.forEach((c, n) => { if (!c) return; const a = i++ / 6 * Math.PI * 2 + .5; block(ring, n + 1, c, Math.sin(a) * .42, .042, Math.cos(a) * .42, a, tall[n]); const t = a + .52; const arrow = add(ring, new T.ConeGeometry(.026, .06, 3).rotateX(Math.PI / 2), gold, Math.sin(t) * .42, .056, Math.cos(t) * .42); arrow.rotation.y = t + Math.PI / 2; });
  },

  /* The market game's own desk: Netflix from 2010 to 2012 in relief, the three keys, the speed knob, and the shutter over the company's name */
  "beat-the-market"(g, { add }) {
    const W = 1.16, slate = paint("#2b323d", .5, { clearcoat: .35, clearcoatRoughness: .4 }), metal = paint("#c9ccce", .34, { metalness: .45, clearcoat: .4 }), dark = paint("#12161c", .4), brass = paint("#d9ae5b", .28, { metalness: .5 });
    const side = new T.Shape([[.42, .02], [.42, .08], [-.04, .22], [-.4, .22], [-.4, .02]].map(([z, y]) => new T.Vector2(-z, y)));   // the body from the side, pushed across the width
    add(g, new T.ExtrudeGeometry(side, { depth: W - .04, bevelSize: .018, bevelThickness: .02, bevelSegments: 4 }).translate(0, 0, -(W - .04) / 2).rotateY(Math.PI / 2), slate);
    const slab = (w: number, h: number, r: number, hole?: [number, number, number]) => {
      const box = <P extends T.Path>(s: P, a: number, b: number, c: number) => { s.moveTo(-a / 2 + c, -b / 2); s.lineTo(a / 2 - c, -b / 2); s.absarc(a / 2 - c, -b / 2 + c, c, -Math.PI / 2, 0, false); s.lineTo(a / 2, b / 2 - c); s.absarc(a / 2 - c, b / 2 - c, c, 0, Math.PI / 2, false); s.lineTo(-a / 2 + c, b / 2); s.absarc(-a / 2 + c, b / 2 - c, c, Math.PI / 2, Math.PI, false); s.lineTo(-a / 2, -b / 2 + c); s.absarc(-a / 2 + c, -b / 2 + c, c, Math.PI, Math.PI * 1.5, false); return s; };
      const s = box(new T.Shape, w, h, r); if (hole) s.holes.push(box(new T.Path, ...hole)); return s;
    };
    // The screen stands in the back of the body and leans away a little.
    const H = .8, screen = new T.Group; screen.position.set(0, .2, -.22); screen.rotation.x = -.1; g.add(screen);
    add(screen, new T.ExtrudeGeometry(slab(W, H, .06, [W - .09, H - .09, .035]), { depth: .08, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 12 }), metal, 0, H / 2, -.04);
    add(screen, new T.BoxGeometry(W - .06, H - .06, .05), dark, 0, H / 2, -.02);
    const L = -.49, R = .49, low = .1, tall = .4, at = (i: number) => [L + (R - L) * i / (stock.length - 1), low + stock[i] * tall] as [number, number];
    const face = drawn(1024, k => {   // the printed part: grid, years and the name under the shutter
      k.fillStyle = "#1a1f27"; k.fillRect(0, 0, 1024, 1024); k.strokeStyle = "#39414e"; k.lineWidth = 3; for (let i = 0; i < 5; i++) { k.beginPath(); k.moveTo(40, 390 + i * 125); k.lineTo(984, 390 + i * 125); k.stroke(); }
      k.fillStyle = "#f1efe9"; k.textBaseline = "middle"; k.font = "700 84px 'Familjen Grotesk',sans-serif"; k.save(); k.translate(48, 112); k.scale(.68, 1); k.fillText("Netflix", 0, 0); k.fillStyle = "#a9b1bd"; k.font = "500 50px 'Familjen Grotesk',sans-serif"; k.fillText("2010 to 2012", 300, 6); k.restore();
    });
    add(screen, new T.PlaneGeometry(W - .09, H - .09), new T.MeshStandardMaterial({ map: face, roughness: .45 }), 0, H / 2, .0055).castShadow = false;
    // Owned on the way up (green), sold, then owned again on the way down (red).
    for (const [from, to, color] of [[4, 56, "#2f8a63"], [74, 100, "#b04040"]] as [number, number, string][]) {
      const s = new T.Shape; s.moveTo(at(from)[0], low - .04); for (let i = from; i <= to; i++) s.lineTo(...at(i)); s.lineTo(at(to)[0], low - .04); add(screen, new T.ExtrudeGeometry(s, { depth: .022, bevelEnabled: false }), paint(color, .5, { clearcoat: .3 }), 0, 0, .006);
    }
    const path = new T.CurvePath<T.Vector3>(); for (let i = 1; i < stock.length; i++) path.add(new T.LineCurve3(new T.Vector3(...at(i - 1), .028), new T.Vector3(...at(i), .028)));
    add(screen, new T.TubeGeometry(path as any, stock.length * 2, .0075, 8), paint("#f4f1e8", .35)); add(screen, new T.SphereGeometry(.02, 24, 16), paint("#5b93e6", .2, { clearcoat: 1 }), ...at(stock.length - 1), .028);
    // The shutter slides along its rail and shows whose price this was.
    add(screen, new T.BoxGeometry(W - .1, .01, .02), metal, 0, .612, .016);
    const plate = new T.Group; plate.position.set(-.27, .672, .02); screen.add(plate); add(plate, new RoundedBoxGeometry(.5, .115, .02, 4, .009), metal);
    const mark = drawn(256, k => { k.clearRect(0, 0, 256, 256); k.fillStyle = "#23282f"; k.textAlign = "center"; k.textBaseline = "middle"; k.font = "700 210px 'Familjen Grotesk',sans-serif"; k.fillText("?", 128, 140); });
    add(plate, new T.PlaneGeometry(.095, .095), new T.MeshStandardMaterial({ map: mark, transparent: true, roughness: .6 }), 0, 0, .0108).castShadow = false;
    // Keys and knob lie on the slope.
    const desk = new T.Group; desk.position.set(0, .168, .2); desk.rotation.x = Math.atan2(.14, .46); g.add(desk);
    add(desk, new RoundedBoxGeometry(W - .1, .02, .27, 3, .009), dark, 0, 0, .005);
    const key = (x: number, color: string, ink: string, icon: (k: CanvasRenderingContext2D) => void) => {
      const top = drawn(128, k => { k.clearRect(0, 0, 128, 128); k.strokeStyle = k.fillStyle = ink; k.lineWidth = 15; k.lineCap = k.lineJoin = "round"; icon(k); });
      add(desk, new RoundedBoxGeometry(.235, .06, .2, 5, .02), paint(color, .35, { clearcoat: .7, clearcoatRoughness: .25 }), x, .038, .005); add(desk, new T.PlaneGeometry(.12, .12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: top, transparent: true, roughness: .5 }), x, .0688, .005).castShadow = false;
    };
    const arrow = (k: CanvasRenderingContext2D) => { k.beginPath(); k.moveTo(64, 106); k.lineTo(64, 24); k.moveTo(28, 58); k.lineTo(64, 22); k.lineTo(100, 58); k.stroke(); };
    key(-.39, "#3f78cc", "#ffffff", arrow); key(-.135, "#efeae0", "#23282f", k => { k.fillRect(32, 24, 20, 80); k.fillRect(76, 24, 20, 80); }); key(.12, "#c4682f", "#ffffff", k => { k.translate(128, 128); k.rotate(Math.PI); arrow(k); });
    const knob = new T.Group; knob.position.set(.385, .01, .005); desk.add(knob); add(knob, new T.CylinderGeometry(.092, .098, .02, 48), dark, 0, .01); add(knob, new T.CylinderGeometry(.068, .076, .06, 48), metal, 0, .048); add(knob, new RoundedBoxGeometry(.012, .008, .055, 2, .003), brass, 0, .08, -.034);
    let turned = 0; g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; const open = (1 - Math.cos(v * 1.6)) / 2; plate.position.x = -.27 + open * .53; knob.rotation.y = .7 - open * 1.4; } } };
  },

  /* Layers of rock with letters in the cut face, and the mountain the word THORN has raised so far */
  "word-tectonics"(g, { add }) {
    const ink = "#22303a", W = 1.48, D = .98, rock = (c: string, y: number, tall: number) => add(g, new T.BoxGeometry(W, tall, D), paint(c, .9), 0, y + tall / 2);
    rock("#e59db0", 0, .08); rock("#56bfd6", .08, .17); rock("#93cf68", .25, .17); rock("#f6e58a", .42, .17); rock("#b3d38a", .59, .03);
    const tile = (l: string, c: string, x: number, y: number, z: number) => {
      const face = new T.MeshStandardMaterial({ roughness: .8, map: drawn(128, k => { k.fillStyle = c; k.fillRect(0, 0, 128, 128); k.fillStyle = ink; k.textAlign = "center"; k.textBaseline = "middle"; k.font = "700 100px 'Familjen Grotesk',sans-serif"; k.fillText(l, 64, 70); }) }), side = paint(c, .85);
      add(g, new T.BoxGeometry(.148, .148, .08), [side, side, side, side, face, side] as any, x, y, z);
    };
    const row = (word: string, colors: string[], y: number, slide = 0) => [...word].forEach((l, i) => tile(l, colors[i % colors.length], (i - (word.length - 1) / 2) * .158 + slide, y, D / 2 + .02));
    const loam = "#fdf5cf", lime = "#d3edbf", sand = "#fdd9b8", shale = "#b9e4ee";
    row("THORN", [loam, lime, loam, sand, loam], .505); row("MEGYL", [shale], .165, .316);   // the Y stands under the end of the word, ready to go up
    const snow = drawn(256, k => {   // color by height, bottom to top, with contour lines
      const up = k.createLinearGradient(0, 256, 0, 0); for (const [at, c] of [[0, "#b3d38a"], [.12, "#e6dc8f"], [.4, "#efb878"], [.66, "#c98a5c"], [.7, "#ffffff"], [1, "#ffffff"]] as [number, string][]) up.addColorStop(at, c);
      k.fillStyle = up; k.fillRect(0, 0, 256, 256); k.fillStyle = "#5a4030"; for (let i = 1; i < 13; i++) { k.globalAlpha = i % 4 ? .35 : .7; k.fillRect(0, 256 - i * 20, 256, i % 4 ? 2 : 3); }
    });
    const peak = new T.CylinderGeometry(.001, .44, 1, 96, 40, true), p = peak.attributes.position, uv = peak.attributes.uv, top = .54;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) + .5, a = Math.atan2(p.getX(i), p.getZ(i)), q = 1 - v, ridge = Math.sin(a * 4 + 1 + v * 2) * .6 + Math.sin(a * 7 + v * 6) * .45 + Math.sin(a * 13 - v * 9) * .25, r = .47 * q * (1 + ridge * .09), h = Math.pow(v, 1.55) + ridge * .3 * q * v;
      p.setXYZ(i, Math.sin(a) * r, Math.max(0, h) * top, Math.cos(a) * r); uv.setXY(i, a, Math.min(.995, Math.max(.004, h)));
    }
    peak.computeVertexNormals();
    const land = g.userData.alive = new T.Group; land.position.set(0, .618, -.02); g.add(land); add(land, peak, new T.MeshStandardMaterial({ map: snow, roughness: .9, side: T.DoubleSide }));
    add(land, new T.CylinderGeometry(.007, .007, .2, 8), paint(ink), 0, top + .08); const flag = add(land, new T.PlaneGeometry(.15, .09), new T.MeshStandardMaterial({ color: "#d8352c", side: T.DoubleSide, roughness: .8 }), .08, top + .13); flag.rotation.y = -.15;
  },

  /* The project's own sea floor with the water let halfway out: small wrecks on the shelf, a liner aground on it, and a bell buoy in what is left of the ocean */
  "shipwrecks"(g, { add }) {
    const { cols, rows, zero, drained } = seafloor, W = 1.5, D = 1.02, foot = .1, tall = .34, q = Uint8Array.from(atob(seafloor.heights), c => c.charCodeAt(0));
    const high = (u: number, v: number) => { const x = Math.min(cols - 1.001, Math.max(0, u * (cols - 1))), y = Math.min(rows - 1.001, Math.max(0, v * (rows - 1))), c = x | 0, r = y | 0, a = x - c, b = y - r, i = r * cols + c; return foot + tall / 255 * ((q[i] * (1 - a) + q[i + 1] * a) * (1 - b) + (q[i + cols] * (1 - a) + q[i + cols + 1] * a) * b); };
    const shore = foot + zero * tall, level = foot + drained * tall;
    // Land, shelf and deep floor, colored as on the map.
    const top = new T.PlaneGeometry(W, D, cols - 1, rows - 1).rotateX(-Math.PI / 2), p = top.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color, d = new T.Color;
    for (let i = 0; i < p.count; i++) { const y = foot + q[i] / 255 * tall; p.setY(i, y); if (y > shore + .002) c.set("#c9a45c").lerp(d.set("#8a6a35"), Math.min(1, (y - shore) * 9)); else c.set("#efe3c8").lerp(d.set("#a98a62"), Math.min(1, (shore - y) * 4)); c.toArray(col, i * 3); }
    top.setAttribute("color", new T.BufferAttribute(col, 3)); top.computeVertexNormals(); add(g, top, paint("#ffffff", .92, { vertexColors: true }));
    // The cut sides: bands of rock from the pedestal up to the floor, then the water standing on it.
    const wall = (ends: [number, number, number, number][], low: (y: number) => number, up: (y: number) => number, mat: T.Material) => {
      const pos: number[] = [], index: number[] = [];
      for (const [u0, v0, u1, v1] of ends) { const n = 150, from = pos.length / 3; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n, y = high(u, v), x = (u - .5) * W, z = (v - .5) * D; pos.push(x, low(y), z, x, Math.max(low(y), up(y)), z); if (i < n) { const k = from + i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
      const geo = new T.BufferGeometry; geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setIndex(index); geo.computeVertexNormals(); return add(g, geo, mat);
    };
    const round: [number, number, number, number][] = [[0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1]];
    ["#7c5233", "#a8693a", "#c98a4e"].forEach((c, k) => wall(round, y => y * k / 3, y => y * (k + 1) / 3, paint(c, .9)));
    const water = () => new T.MeshPhysicalMaterial({ color: "#0f5f7d", roughness: .08, clearcoat: 1, transparent: true, opacity: .8, depthWrite: false });
    const sides = wall(round, y => Math.min(y, level), () => level, water()), sea = add(g, new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), water(), 0, level); for (const m of [sides, sea]) { m.castShadow = false; m.renderOrder = 2; }
    // A hull lofted from stern to bow: its deck line, waterline and keel.
    const hull = (L: number, B: number, H: number, skin: string, boot: string) => {
      const n = 40, m = 9, pos: number[] = [], tint: number[] = [], index: number[] = [];
      for (let i = 0; i <= n; i++) { const t = i / n, half = B / 2 * Math.max(.02, (1 - Math.max(0, (t - .6) / .4) ** 2.2) * (1 - .6 * Math.max(0, (.16 - t) / .16) ** 2)), up = H * (1 + .3 * (2 * t - 1) ** 2);
        for (let j = -m; j <= m; j++) { const h = Math.abs(j) / m; pos.push((t - .5) * L + (t > .85 ? (t - .85) * L * .4 * h : 0), up * h ** 1.6, Math.sign(j) * half * Math.min(1, h * 1.9) ** .5); c.set(h ** 1.6 < .36 ? boot : skin).toArray(tint, tint.length); } }
      const w = 2 * m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const k = i * w + j; index.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
      const geo = new T.BufferGeometry; geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); geo.setIndex(index); geo.computeVertexNormals(); return geo;
    };
    const painted = paint("#ffffff", .65, { vertexColors: true, side: T.DoubleSide }), white = paint("#f4f1e6", .7), buff = paint("#d9a94e", .6), wood = paint("#b98a55", .85), dark = paint("#26292c", .7), rust = paint("#a4532c", .9);
    /** Sets a thing down on the floor at a place on the map. */
    const lay = (o: T.Object3D, u: number, v: number, sunk: number) => { o.position.set((u - .5) * W, high(u, v) - sunk, (v - .5) * D); g.add(o); };
    // The named wrecks that this much draining leaves dry.
    const small = hull(.062, .017, .013, "#7a4a30", "#5d3524"); seafloor.wrecks.forEach(([u, v], i) => { if (v > .97 || high(u, v) < level + .004) return; const s = add(g, small, painted); lay(s, u, v, .003); s.rotation.set(.5, i * 2.4, 0); });
    // The liner, heeled over where the shelf is wide, half sunk in the sand.
    const L = .62, ship = new T.Group; const plates = hull(L, .098, .088, "#2b2c2c", "#8f3826"), at = plates.attributes.position, tint = plates.attributes.color; add(ship, plates, painted);
    for (let i = 0; i < at.count; i++) { const n = Math.sin(at.getX(i) * 31 + at.getY(i) * 40) * .5 + Math.sin(at.getX(i) * 83 - at.getY(i) * 70) * .5; c.fromBufferAttribute(tint, i).lerp(d.set("#8a4a2c"), .12 + Math.max(0, n) * .4); tint.setXYZ(i, c.r, c.g, c.b); }
    add(ship, new T.BoxGeometry(L * .9, .004, .07), wood, -.02, .086); add(ship, new RoundedBoxGeometry(.3, .026, .074, 2, .006), white, -.01, .1); add(ship, new RoundedBoxGeometry(.21, .022, .06, 2, .006), white, .005, .123); add(ship, new RoundedBoxGeometry(.05, .02, .066, 2, .005), white, .1, .143);
    const holes = new T.InstancedMesh(new T.CylinderGeometry(.0035, .0035, .0765, 8).rotateX(Math.PI / 2), dark, 22), m = new T.Matrix4; for (let i = 0; i < 22; i++) holes.setMatrixAt(i, m.makeTranslation(-.147 + i * .0131, .101, 0)); ship.add(holes);
    for (const x of [-.055, .03]) { add(ship, new T.CylinderGeometry(.017, .017, .075, 24), buff, x, .168); add(ship, new T.CylinderGeometry(.0175, .0175, .018, 24), dark, x, .2); }
    for (const x of [-.22, .2]) { add(ship, new T.CylinderGeometry(.003, .004, .2, 8), buff, x, .185); add(ship, new T.CylinderGeometry(.002, .002, .06, 6).rotateX(Math.PI / 2), buff, x, .235); }
    add(ship, new T.CylinderGeometry(.004, .004, .02, 8), rust, .26, .1);
    ship.rotation.set(.62, .3, .1, "YXZ"); ship.scale.setScalar(1.25); lay(ship, .36, .66, .018);
    // The bell buoy rides in the deep corner, its foot under water.
    const buoy = new T.Group, pink = paint("#c2186a", .4, { clearcoat: .6 }), bx = .6, bz = .38; buoy.position.set(bx, level - .02, bz); buoy.rotation.z = -.1; buoy.scale.setScalar(1.15); g.add(buoy);
    add(buoy, new T.LatheGeometry([[0, 0], [.055, .004], [.075, .02], [.075, .042], [.062, .052], [0, .054]].map(([x, y]) => new T.Vector2(x, y)), 40), pink); add(buoy, new T.CylinderGeometry(.0755, .0755, .01, 40), white, 0, .032);
    for (let i = 0; i < 4; i++) { const leg = new T.Group; leg.rotation.y = i * Math.PI / 2 + .78; buoy.add(leg); add(leg, new T.CylinderGeometry(.005, .005, .15, 8), pink, .034, .124).rotation.z = .2; }
    add(buoy, new T.CylinderGeometry(.026, .026, .008, 24), pink, 0, .198); add(buoy, new T.CylinderGeometry(.012, .014, .028, 16), white, 0, .216); add(buoy, new T.SphereGeometry(.012, 16, 10), pink, 0, .232);
    add(buoy, new T.LatheGeometry([[.004, .046], [.012, .044], [.017, .03], [.02, .012], [.028, 0]].map(([x, y]) => new T.Vector2(x, y)), 28), new T.MeshStandardMaterial({ color: "#d9a545", metalness: 1, roughness: .28, side: T.DoubleSide }), 0, .11); add(buoy, new T.CylinderGeometry(.004, .004, .045, 8), pink, 0, .176);
  },
  /* One cubicle of the office, a cube for every pixel of the page's own drawing: Pickle from the demo, typing under a lit sign */
  "pixel-office-for-ai-agents"(g, { add }) {
    const U = .0213, ink = "#2f2438", r = dice(31), clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), all = new T.Group; g.add(all);
    type Dye = string | ((x: number, y: number, z: number) => string | null);
    /** A model made of cubes. `fill` paints a block of them, and the last coat wins; `mesh` keeps only the faces that can be seen, a little darker in the corners. */
    const cubes = () => {
      const at = new Map<number, string>(), key = (x: number, y: number, z: number) => (x + 100) * 65536 + (y + 100) * 256 + z + 100;
      const fill = (x: number, y: number, z: number, w: number, h: number, d: number, dye: Dye) => { for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) { const c = typeof dye === "string" ? dye : dye(i, j, k); if (c) at.set(key(i, j, k), c); else at.delete(key(i, j, k)); } };
      const mesh = (to: T.Object3D, x = 0, y = 0, z = 0) => {
        const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], dyes = new Map<string, T.Color>(), full = (p: number[]) => at.has(key(p[0], p[1], p[2]));
        for (const [k, c] of at) {
          const p = [Math.floor(k / 65536) - 100, (Math.floor(k / 256) & 255) - 100, (k & 255) - 100]; let dye = dyes.get(c); if (!dye) dyes.set(c, dye = new T.Color(c));
          for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
            const o = [...p]; o[a] += s; if (full(o)) continue;
            const b = (a + 1) % 3, d = (a + 2) % 3, n = pos.length / 3, dark: number[] = [];
            for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
              const e = [...o], f = [...o], q = [...o]; e[b] += u; f[d] += v; q[b] += u; q[d] += v; const near = full(e) && full(f) ? 3 : +full(e) + +full(f) + +full(q), shade = 1 - near * .13; dark.push(near);
              const m = [...p]; m[a] += s > 0 ? 1 : 0; m[b] += u > 0 ? 1 : 0; m[d] += v > 0 ? 1 : 0; pos.push(m[0] * U, m[1] * U, m[2] * U); nor.push(+(a === 0) * s, +(a === 1) * s, +(a === 2) * s); col.push(dye.r * shade, dye.g * shade, dye.b * shade);
            }
            const t = dark[0] + dark[2] > dark[1] + dark[3] ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]; if (s < 0) t.reverse(); idx.push(...t.map(i => n + i));
          }
        }
        const geo = new T.BufferGeometry; geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
        return add(to, geo, clay, x * U, y * U, z * U);
      };
      return { fill, mesh };
    };
    const W = 54, D = 45, room = new T.Group; room.position.set(-W / 2 * U, 0, -D / 2 * U); all.add(room);
    const c = cubes(), { fill } = c;
    // Floorboards, and three walls of teal cloth with a pale rail on top.
    fill(-1, 0, 0, W + 2, 2, D, (x, _, z) => z % 6 === 5 || (x + 40 + (z / 6 | 0) * 17) % 26 === 0 ? "#6b4a3d" : ["#8d6350", "#956a55", "#855c4a"][((z / 6 | 0) * 5 + ((x + 40 + (z / 6 | 0) * 17) / 26 | 0)) % 3]);
    const cloth: Dye = (_, y) => y > 33 ? "#e9dcc3" : y === 33 || y < 4 ? "#3f626c" : r() < .07 ? "#6f9aa1" : "#5d8790";
    fill(0, 2, 0, W, 34, 2, cloth); fill(0, 2, 2, 2, 34, 31, cloth); fill(W - 2, 2, 2, 2, 34, 23, cloth);
    for (const x of [18, 35]) fill(x, 4, 1, 1, 29, 1, "#4b717b"); fill(0, 2, 33, 2, 34, 1, ink); fill(W - 2, 2, 25, 2, 34, 1, ink);
    // The sign stands on two posts on the back wall, and a speech bubble stands on the sign, as in the office.
    for (const x of [7, 44]) fill(x, 36, 0, 3, 4, 2, ink); fill(0, 40, 0, W, 11, 3, (x, y, z) => z === 2 && x > 0 && x < W - 1 && y > 40 && y < 50 ? "#17131f" : y === 50 ? "#5b4a69" : ink);
    fill(30, 51, 0, 3, 1, 3, "#fffdf8"); fill(30, 52, 0, 5, 1, 3, "#fffdf8");
    fill(27, 53, 0, 18, 8, 3, (x, y, z) => (x === 27 || x === 44) && (y === 53 || y === 60) ? null : z === 2 && (y === 56 || y === 57) && x > 29 && x < 42 && x % 5 < 2 ? ink : "#fffdf8");
    // The desk goes around the corner, with a name plate in front.
    const top: Dye = (x, _, z) => (x * 3 + z * 7) % 23 === 0 ? "#dcab70" : "#eabd82";
    fill(2, 16, 5, 16, 2, 21, top); fill(2, 16, 25, 50, 2, 15, top); fill(2, 16, 39, 50, 1, 1, "#c98f58"); fill(17, 16, 5, 1, 1, 20, "#c98f58"); fill(3, 2, 6, 2, 14, 18, "#9c683d");
    fill(3, 2, 36, 48, 14, 3, (_, y) => y < 3 ? "#8a5a3a" : "#b67e4d"); fill(4, 3, 39, 46, 12, 1, (x, y) => (x === 4 || x === 49) && (y === 3 || y === 14) ? null : x === 4 || x === 49 || y === 3 || y === 14 ? ink : "#5c3a2a");
    // On the desk: keyboard, coffee and a plant.
    fill(26, 18, 27, 16, 1, 6, "#d8cfc4"); fill(27, 19, 28, 14, 1, 4, (x, _, z) => (x + z) % 2 ? "#fbf6ec" : "#b9afbb");
    fill(45, 18, 31, 5, 5, 5, (x, y, z) => { const e = +(x === 45 || x === 49) + +(z === 31 || z === 35); return !e ? "#7a4a2d" : y === 19 ? "#f2b632" : "#fbf6ec"; }); fill(44, 19, 33, 1, 3, 1, "#fbf6ec");
    fill(4, 18, 32, 6, 4, 6, (_, y) => y > 20 ? "#dc9668" : "#c98058"); fill(5, 21, 33, 4, 1, 4, "#5c3a28");
    for (const [x, z, h, a, b] of [[7, 35, 6, 0, 0], [5, 34, 4, -1, 0], [8, 34, 4, 1, 0], [6, 36, 4, 0, 1]]) for (let j = 0; j < h; j++) { const k = j > 2 ? j - 2 : 0; fill(x + a * k - (j === h - 2 ? 1 : 0), 22 + j, z + b * k, j === h - 2 ? 3 : 1, 1, j === h - 2 ? 2 : 1, j > 3 ? "#7fae76" : "#5b8a5c"); }
    // The chair, and whoever sits in it.
    const seat: Dye = (x, y) => x === 22 || x === 45 || y > 32 ? "#4a4058" : "#665876";
    fill(22, 14, 7, 24, 20, 3, seat); for (const x of [22, 45]) fill(x, 33, 7, 1, 1, 3, () => null); fill(24, 9, 8, 20, 2, 14, "#4a4058"); fill(33, 3, 14, 2, 6, 2, ink); fill(28, 2, 14, 12, 1, 2, ink); fill(33, 2, 9, 2, 1, 12, ink);
    fill(28, 11, 11, 5, 4, 14, "#4d6496"); fill(35, 11, 11, 5, 4, 14, "#4d6496"); fill(28, 2, 23, 5, 10, 3, "#4d6496"); fill(35, 2, 23, 5, 10, 3, "#4d6496");
    fill(26, 11, 11, 16, 15, 9, (x, y, z) => { const side = x === 26 || x === 41, end = z === 11 || z === 19; return y === 25 && (side || end) || side && end ? null : z === 19 && (x === 31 || x === 36) && y > 20 && y < 24 ? "#fbf6ec" : z === 19 && x === 33 && y < 24 ? "#b17f2b" : y > 23 ? "#eec26c" : "#d9a13f"; });
    for (const x of [23, 42]) fill(x, 18, 12, 3, 7, 6, (i, y) => y === 24 && (i === 23 || i === 44) ? null : "#d9a13f");
    c.mesh(room);
    // The head looks over at the screen.
    const h = cubes(), hair = (x: number, y: number, z: number) => y > 11 && x > 2 && x < 8 && z > 5 ? "#966548" : (x * 5 + z * 3 + y) % 11 === 0 ? "#5f3c2a" : "#704833";
    h.fill(0, 0, 0, 14, 12, 12, (x, y, z) => +(x === 0 || x === 13) + +(y === 0) + +(z === 0 || z === 11) > 1 ? null : "#ecbb92"); h.fill(4, -2, 3, 6, 2, 6, "#cf9269");
    h.fill(-1, 1, -1, 16, 13, 14, (x, y, z) => {
      const rim = +(x === -1 || x === 14) + +(y === 13) + +(z === -1 || z === 12), inside = x > -1 && x < 14 && y < 12 && z > -1 && z < 12; if (rim > 1) return null;
      if (inside) return +(x === 0 || x === 13) + +(z === 0 || z === 11) > 1 ? z > 5 && y < 8 ? null : "#553424" : "#ecbb92";
      return y > 10 || z < 4 || (z < 8 && y > 4) || (z === 12 ? y > (x < 5 ? 8 : 9) : z < 12 && y > 7) ? hair(x, y, z) : null;
    });
    for (const x of [3, 9]) { h.fill(x, 4, 11, 2, 3, 1, ink); h.fill(x, 6, 11, 1, 1, 1, "#fffdf8"); } h.fill(1, 3, 11, 2, 1, 1, "#e59a86"); h.fill(11, 3, 11, 2, 1, 1, "#e59a86"); h.fill(6, 4, 11, 2, 1, 1, "#d99b74"); h.fill(5, 2, 11, 1, 1, 1, "#8a4a40"); h.fill(6, 1, 11, 2, 1, 1, "#8a4a40"); h.fill(8, 2, 11, 1, 1, 1, "#8a4a40");
    for (const x of [-3, 15]) h.fill(x, 2, 3, 2, 7, 6, (_, y, z) => (y === 2 || y === 8) && (z === 3 || z === 8) ? null : y > 6 ? "#7690bf" : "#4d6496"); h.fill(-2, 9, 5, 1, 5, 2, "#7690bf"); h.fill(15, 9, 5, 1, 5, 2, "#7690bf"); h.fill(-1, 14, 5, 16, 1, 2, "#7690bf");
    const neck = new T.Group; neck.position.set(34 * U, 26 * U, 15 * U); neck.rotation.y = -.3; room.add(neck); h.mesh(neck, -7, 1, -6);
    // Two arms from the elbow, turned in toward the keys.
    const arms = [-1, 1].map(k => { const a = cubes(), o = new T.Group; a.fill(-2, -2, -2, 4, 4, 10, (x, y) => (x === -2 || x === 1) && y === 1 ? null : "#d9a13f"); a.fill(-2, -2, 7, 4, 4, 1, "#b17f2b"); a.fill(-2, -2, 8, 4, 3, 3, "#ecbb92"); o.position.set((34 + k * 9) * U, 22 * U, 20.5 * U); o.rotation.y = -k * .46; room.add(o); a.mesh(o); return o; });
    // The monitor, turned so that both the typist and the visitor can read it.
    const s = cubes(), desk = new T.Group; s.fill(-5, 0, -3, 10, 1, 6, "#aaa1ae"); s.fill(-2, 1, -2, 4, 3, 2, "#8a7f8f"); s.fill(-11, 3, -1, 22, 16, 3, (x, y, z) => (x === -11 || x === 10) && (y === 3 || y === 18) ? null : z === 1 && x > -10 && x < 9 && y > 4 && y < 17 ? ink : "#d8cfc4"); s.fill(-7, 5, -3, 14, 11, 2, "#b9afa6"); s.fill(7, 3, 2, 1, 1, 1, "#94bd8c");
    desk.position.set(10.5 * U, 18 * U, 16 * U); desk.rotation.y = .84; room.add(desk); s.mesh(desk);
    const code = drawn(1, () => 0), pen = (code.image.width = 18, code.image.height = 12, code.image.getContext("2d")!) as CanvasRenderingContext2D; code.magFilter = T.NearestFilter; code.minFilter = T.LinearFilter; code.generateMipmaps = false;
    add(desk, new T.PlaneGeometry(18 * U, 12 * U), new T.MeshStandardMaterial({ map: code, roughness: .35, emissive: "#ffffff", emissiveMap: code, emissiveIntensity: .75 }), 0, 11 * U, 2.15 * U).castShadow = false;
    const lines = Array.from({ length: 12 }, (_, i) => [[0, 2, 4, 2][i % 4], 4 + Math.floor(r() * 8), ["#f3d081", "#94bd8c", "#e498ac", "#a9c4e6"][Math.floor(r() * 4)]] as const);
    // What is written on the plate and on the sign. Every light of the sign is one cube wide.
    const board = (w: number, h: number, size: number) => { const t = drawn(1, () => 0), k = t.image as HTMLCanvasElement; k.width = w * size; k.height = h * size; const p = k.getContext("2d")!; p.scale(size, size); return [t, p] as const; };
    const [plate, words] = board(44, 10, 16); words.fillStyle = "#5c3a2a"; words.fillRect(0, 0, 44, 10); words.fillStyle = "#f3bd4a"; words.fillRect(0, 0, 1.4, 10); words.textBaseline = "alphabetic";
    const write = (text: string, x: number, y: number, size: number, dye: string) => { words.fillStyle = dye; words.font = `700 ${size}px 'Familjen Grotesk',sans-serif`; words.fillText(text, x, y); };
    write("Pickle", 3, 4.8, 5.2, "#fbf6ec"); write("Order form builder", 3, 8.9, 3.7, "#ecd3ae"); words.textAlign = "right"; write("10 min", 42.6, 4.7, 4.2, "#ffd873");
    add(room, new T.PlaneGeometry(44 * U, 10 * U), new T.MeshStandardMaterial({ map: plate, roughness: .7 }), 27 * U, 9 * U, 40.1 * U).castShadow = false;
    const [lit, lamp] = board(52, 9, 8), word = [
      "#   #  ###  ####  #   # ### #   #  ### ",
      "#   # #   # #   # #  #   #  ##  # #   #",
      "#   # #   # #   # # #    #  ##  # #    ",
      "# # # #   # ####  ##     #  # # # # ###",
      "# # # #   # # #   # #    #  #  ## #   #",
      "## ## #   # #  #  #  #   #  #  ## #   #",
      "#   #  ###  #   # #   # ### #   #  ### "];
    const show = (beat: number) => {
      lamp.fillStyle = "#17131f"; lamp.shadowBlur = 0; lamp.fillRect(0, 0, 52, 9); lamp.fillStyle = "#7dffa8"; lamp.shadowColor = "#2fe07a"; lamp.shadowBlur = 7;
      for (let y = 0; y < 7; y++) for (let x = 0; x < 46; x++) if (x < 5 ? x % 2 === 0 && 7 - y <= 2 + Math.abs((beat + x * 3) % 8 - 4) : word[y][x - 7] === "#") lamp.fillRect(x + 3.08, y + 1.08, .84, .84);
      lit.needsUpdate = true;
    };
    add(room, new T.PlaneGeometry(52 * U, 9 * U), new T.MeshStandardMaterial({ map: lit, roughness: .5, emissive: "#ffffff", emissiveMap: lit, emissiveIntensity: .9 }), 27 * U, 45.5 * U, 3.1 * U).castShadow = false;
    const type = (beat: number) => {
      show(beat); arms.forEach((a, k) => { a.rotation.x = .07 - (beat % 2 === k ? .13 : 0); }); neck.rotation.x = .05 + (beat % 8 < 4 ? .035 : 0);
      const row = beat / 10 | 0; pen.fillStyle = "#2b3350"; pen.fillRect(0, 0, 18, 12); for (let i = 0; i < 5; i++) { const [x, w, dye] = lines[(row + i) % 12], n = i < 4 ? w : Math.min(w, 1 + beat % 10); pen.fillStyle = dye; pen.fillRect(1 + x, 1 + i * 2, n, 1); if (i === 4 && beat % 2) { pen.fillStyle = "#ffffff"; pen.fillRect(2 + x + n, 9, 1, 1); } } code.needsUpdate = true;
    };
    let turned = 0, last = 7; type(last); g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; all.rotation.y = Math.sin(v * 1.2) * .1; const beat = 7 + (v * 12 | 0); if (beat !== last) type(last = beat); } } };   // types and sways a little, so the open side stays in front
  },

  /* A glass culture dish with Seattle in it, and the slime mold the project draws: half an hour by bus and train from the pin. Real streets, real reach (scripts/export-reach.mjs). */
  async "how-far-can-i-get"(g, { add, wood }) {
    const photo = new Image; photo.src = dishMap.src; await photo.decode();
    const R = .6, k = R / reach.radius, lean = .36, floor = .022;
    // The dish lies on a wooden wedge, so the map faces the visitor.
    const long = 1.04, rise = Math.tan(lean) * long, wedge = new T.Shape([new T.Vector2(-long / 2, 0), new T.Vector2(long / 2, 0), new T.Vector2(long / 2, rise + .03), new T.Vector2(-long / 2, .03)]);
    add(g, new T.ExtrudeGeometry(wedge, { depth: .8, bevelSize: .008, bevelThickness: .008, bevelSegments: 3 }).translate(0, 0, -.4).rotateY(Math.PI / 2), wood(), 0, .008, .02);
    const slope = new T.Group; slope.position.set(0, .03 + rise / 2 + .008 + .009, .02); slope.rotation.x = lean; g.add(slope);
    const dish = g.userData.alive = new T.Group; slope.add(dish);
    const map = new T.Texture(photo); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
    add(dish, new T.CircleGeometry(R + .012, 96).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, roughness: .75 }), 0, floor);
    add(dish, new T.CylinderGeometry(R + .02, R + .02, floor - .002, 96), paint("#1c2f38", .5), 0, floor / 2);
    // The body: its outline with the lakes and hills left open, rounded at the edge like something wet.
    const flat = (l: number[]) => { const o: T.Vector2[] = []; for (let i = 0; i < l.length; i += 2) o.push(new T.Vector2(l[i] * k, -l[i + 1] * k)); return o; };
    const body = reach.body.map(([edge, ...holes]) => { const s = new T.Shape(flat(edge)); s.holes.push(...holes.map(h => new T.Path(flat(h)))); return new T.ExtrudeGeometry(s, { depth: .016, bevelSize: .007, bevelOffset: -.006, bevelThickness: .013, bevelSegments: 4, curveSegments: 1 }).rotateX(-Math.PI / 2); });
    add(dish, mergeGeometries(body), paint("#f6c400", .5, { clearcoat: .35, clearcoatRoughness: .3 }), 0, floor + .012);
    // The veins carry the most trips, so the thickest are the train lines.
    const top = floor + .012 + .029, veins = reach.veins.map(([w, ...l]) => { const p: T.Vector3[] = []; for (let i = 0; i < l.length; i += 2) p.push(new T.Vector3(l[i] * k, 0, l[i + 1] * k)); return new T.TubeGeometry(new T.CatmullRomCurve3(p, false, "centripetal"), Math.min(90, p.length * 6), Math.min(.017, .0011 * w ** .32), 8).scale(1, .8, 1); });
    add(dish, mergeGeometries(veins), paint("#b85a00", .4, { clearcoat: .5, clearcoatRoughness: .25 }), 0, top);
    // Thin glass, with a rounded lip that catches the light.
    const glass = new T.MeshPhysicalMaterial({ color: "#e6f4ee", roughness: .05, transparent: true, opacity: .2, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
    add(dish, new T.CylinderGeometry(R + .03, R + .024, .135, 96, 1, true), glass, 0, .0675).castShadow = false;
    add(dish, new T.TorusGeometry(R + .03, .0075, 12, 120).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: "#f2fbf7", roughness: .08, transparent: true, opacity: .62, clearcoat: 1 }), 0, .135).castShadow = false;
    // You are here.
    const pin = [[0, 0], [.012, .03], [.035, .095], [.066, .165], [.083, .215], [.088, .25], [.083, .285], [.066, .315], [.036, .334], [0, .34]].map(([x, y]) => new T.Vector2(x, y));
    add(dish, new T.LatheGeometry(new T.SplineCurve(pin).getPoints(48).map(p => new T.Vector2(Math.max(0, p.x), p.y)), 64), paint("#7c35ad", .28, { clearcoat: 1 }), 0, top - .004);
    for (const z of [-1, 1]) add(dish, new T.SphereGeometry(.036, 32, 20).scale(1, 1, .35), paint("#ffffff", .35, { clearcoat: .6 }), 0, top + .248, z * .08);
  },

  /* A corner cafe with its rating in the window: the county's green sign and its widest smile. */
  "kitchens"(g, { add, wood }) {
    const ink = "#12332b", dark = paint(ink, .45, { clearcoat: .4 }), cream = paint("#f3eee0", .8), white = paint("#ffffff", .5, { clearcoat: .3 }), brass = new T.MeshStandardMaterial({ color: "#d9a545", metalness: 1, roughness: .3 }), iron = paint("#1b1f1d", .5, { metalness: .4 }), slate = paint("#8d9692", .9);
    const W = 1.12, H = .98, D = .5, back = -.2, front = back + D / 2;   // the front wall's face
    const face = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      c.fillStyle = "#ffffff"; c.strokeStyle = ink; c.lineWidth = r * .13; c.lineCap = "round"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * r * .38, y - r * .12, r * .19, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
      c.fillStyle = ink; c.beginPath(); c.moveTo(x - r * .56, y + r * .16); c.quadraticCurveTo(x, y + r * .26, x + r * .56, y + r * .16); c.bezierCurveTo(x + r * .5, y + r * .84, x - r * .5, y + r * .84, x - r * .56, y + r * .16); c.fill();
    };
    // Pavement, floor, back and side walls; the front is built around the window and the door, so the room is real.
    add(g, new RoundedBoxGeometry(1.36, .03, 1.02, 3, .01), slate, 0, .015, .02);
    add(g, new T.BoxGeometry(W, .03, D), wood(), 0, .045, back);
    const wall = paint("#e4573a", .85), room = paint("#f6dfae", .9, { emissive: "#ffc56b", emissiveIntensity: .35 });
    add(g, new T.BoxGeometry(W, H, .04), wall, 0, .03 + H / 2, back - D / 2 + .02); for (const k of [-1, 1]) add(g, new T.BoxGeometry(.04, H, D), wall, k * (W / 2 - .02), .03 + H / 2, back);
    add(g, new T.PlaneGeometry(W - .08, H - .06), room, 0, .03 + H / 2, back - D / 2 + .042).castShadow = false;
    add(g, new T.BoxGeometry(W, .3, .04), wall, 0, .03 + H - .15, front - .02);                      // above the glass
    add(g, new T.BoxGeometry(.66, .2, .05), dark, -.19, .13, front - .02); add(g, new RoundedBoxGeometry(.7, .022, .09, 2, .006), cream, -.19, .24, front);   // below the window, and its sill
    for (const [x, w] of [[-.535, .05], [.165, .05], [.535, .05]]) add(g, new T.BoxGeometry(w, .69, .05), dark, x, .375, front - .02);
    add(g, new T.BoxGeometry(W, .03, .05), dark, 0, .715, front - .02);
    const glass = new T.MeshPhysicalMaterial({ color: "#dff0ea", roughness: .05, transparent: true, opacity: .16, clearcoat: 1, depthWrite: false });
    const pane = add(g, new T.PlaneGeometry(.65, .46), glass, -.185, .48, front - .012); pane.castShadow = false;
    // The door stands in its frame: a dark leaf with a tall pane and a brass pull.
    add(g, new T.BoxGeometry(.32, .13, .03), dark, .35, .095, front - .025); for (const x of [.21, .49]) add(g, new T.BoxGeometry(.04, .66, .03), dark, x, .37, front - .025); add(g, new T.BoxGeometry(.32, .04, .03), dark, .35, .68, front - .025);
    const doorGlass = add(g, new T.PlaneGeometry(.24, .5), glass, .35, .41, front - .02); doorGlass.castShadow = false; add(g, new T.CylinderGeometry(.007, .007, .16, 12), brass, .235, .39, front + .012); for (const y of [.325, .455]) add(g, new T.CylinderGeometry(.005, .005, .024, 10).rotateX(Math.PI / 2), brass, .235, y, front);
    add(g, new RoundedBoxGeometry(.36, .03, .1, 2, .008), cream, .35, .045, front + .05);
    // Inside: a counter with stacked bowls.
    add(g, new T.BoxGeometry(.6, .28, .14), wood(), -.17, .2, back - .1); add(g, new T.BoxGeometry(.64, .02, .18), cream, -.17, .35, back - .1);
    const bowl = new T.LatheGeometry([[0, 0], [.028, 0], [.03, .006], [.052, .022], [.062, .044], [.058, .044], [.048, .024], [0, .01]].map(([x, y]) => new T.Vector2(x, y)), 40);
    for (const [x, n] of [[-.4, 4], [.06, 3]]) for (let i = 0; i < n; i++) add(g, bowl, i % 2 ? paint("#8cc152", .3, { clearcoat: .7 }) : white, x, .36 + i * .017, back - .1);
    // The rating, large and against the glass: it stands on the sill.
    const card = drawn(1024, c => { c.fillStyle = "#1f7a4a"; c.fillRect(0, 0, 1024, 1024); face(c, 512, 430, 320); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.font = "700 176px 'Familjen Grotesk',sans-serif"; c.fillText("Excellent", 512, 940); });
    const green = paint("#1f7a4a", .5); add(g, new T.BoxGeometry(.37, .37, .012), [green, green, green, green, new T.MeshStandardMaterial({ map: card, roughness: .5 }), green] as any, -.185, .25 + .185, front + .024);
    // A striped awning with a scalloped edge, held by the wall.
    const n = 12, aw = W + .06, stripe = aw / n, out = .25, drop = .13, slope = Math.hypot(out, drop), lean = Math.atan2(drop, out), cloth = [paint("#1f7a4a", .8, { side: T.DoubleSide }), paint("#fbf7ea", .8, { side: T.DoubleSide })];
    const flap = new T.Shape; flap.moveTo(-stripe / 2, 0); flap.lineTo(stripe / 2, 0); flap.lineTo(stripe / 2, -.035); flap.absarc(0, -.035, stripe / 2, 0, Math.PI, true); const flaps = new T.ExtrudeGeometry(flap, { depth: .006, bevelEnabled: false, curveSegments: 16 });
    for (let i = 0; i < n; i++) { const x = (i + .5) * stripe - aw / 2; add(g, new T.BoxGeometry(stripe, .008, slope), cloth[i % 2], x, .9 - drop / 2, front + out / 2).rotation.x = lean; add(g, flaps, cloth[i % 2], x, .9 - drop + .003, front + out - .006); }
    // The cornice and the flat roof.
    add(g, new RoundedBoxGeometry(W + .08, .05, D + .08, 3, .012), cream, 0, H + .055, back); add(g, new T.BoxGeometry(W - .02, .02, D - .02), slate, 0, H + .088, back);
    add(g, new T.BoxGeometry(.16, .1, .13), paint("#c3cbc9", .4, { metalness: .6 }), .3, H + .148, back - .08); add(g, new T.CylinderGeometry(.03, .03, .1, 24), paint("#c3cbc9", .4, { metalness: .6 }), .3, H + .24, back - .08);
    // The same face hangs over the corner on an iron arm, and turns.
    const ax = W / 2 + .15, ay = .93; add(g, new T.BoxGeometry(.26, .014, .014), iron, W / 2 + .12, ay, front - .05); add(g, new T.BoxGeometry(.014, .12, .05), iron, W / 2 + .003, ay - .02, front - .05);
    const hung = g.userData.alive = new T.Group; hung.position.set(ax, ay - .165, front - .05); hung.rotation.y = .25; g.add(hung);
    const disc = drawn(512, c => { c.fillStyle = "#1f7a4a"; c.fillRect(0, 0, 512, 512); face(c, 256, 256, 188); }), print = new T.MeshStandardMaterial({ map: disc, roughness: .45 });
    add(hung, new T.CylinderGeometry(.115, .115, .018, 56).rotateX(Math.PI / 2), green); add(hung, new T.TorusGeometry(.115, .009, 12, 56), brass); for (const k of [0, 1]) { const f = add(hung, new T.CircleGeometry(.112, 56), print, 0, 0, k ? -.0095 : .0095); f.rotation.y = k * Math.PI; f.castShadow = false; }
    add(hung, new T.CylinderGeometry(.004, .004, .046, 8), iron, 0, .139);
    // A table on the pavement, with a bowl of soup and chopsticks.
    const tx = -.42, tz = .38; add(g, new T.CylinderGeometry(.075, .08, .012, 32), iron, tx, .036, tz); add(g, new T.CylinderGeometry(.01, .01, .19, 12), iron, tx, .135, tz); add(g, new T.CylinderGeometry(.125, .125, .014, 56), white, tx, .236, tz);
    add(g, bowl, paint("#e4573a", .3, { clearcoat: .8 }), tx, .243, tz); add(g, new T.CylinderGeometry(.053, .046, .004, 32), paint("#e6b450", .25, { clearcoat: 1 }), tx, .277, tz);
    for (const k of [0, 1]) add(g, new T.CylinderGeometry(.0028, .002, .15, 8).rotateZ(Math.PI / 2 - .12), wood(), tx + .035, .297, tz - .008 + k * .018).rotation.y = .25 + k * .06;
    for (const [x, z] of [[-.66, .4], [-.2, .42]]) { add(g, new T.CylinderGeometry(.055, .055, .016, 40), wood(), x, .158, z); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; add(g, new T.CylinderGeometry(.005, .005, .122, 8), iron, x + Math.cos(a) * .038, .091, z + Math.sin(a) * .038); } }
  },

  /* The toy's Rainy Sunday Bedroom, cut open on its maple turntable, on a cutting mat with a life-size paint jar and brush. */
  "dollhouse"(g, { add, small }) {
    const U = .178, TAU = Math.PI * 2, r = dice(24), maple = "#e3b878", oak = "#8a4f2a", cream = "#efe0b8", brass = "#d9aa48", plum = "#74304f", red = "#c9402c", yellow = "#e0a526", leaf = "#3f7a45";
    // The mat, printed with a centimeter grid.
    const grid = drawn(1024, c => { c.fillStyle = "#1f6b5c"; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i <= 24; i++) { const p = 32 + i * 40; c.fillStyle = i % 4 ? "#ffd65a3a" : "#ffd65ab0"; const w = i % 4 ? 1.5 : 3; c.fillRect(p - w / 2, 32, w, 960); c.fillRect(32, p - w / 2, 960, w); } });
    add(g, new RoundedBoxGeometry(1.31, .014, 1.19, 3, .006), paint("#1f6b5c", .85), 0, .007); add(g, new T.PlaneGeometry(1.29, 1.17).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: grid, roughness: .85 }), 0, .0145).castShadow = false;
    // Life-size tools: a jar of yellow paint, and a brush lying across the other corner.
    const lathe = (p: number[][], n = 56) => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), n), gloss = (c: string) => paint(c, .35, { clearcoat: .7 });
    add(g, lathe([[0, 0], [.062, 0], [.066, .005], [.066, .085], [.06, .092], [0, .092]]), gloss("#ffd65a"), .555, .014, .49); add(g, lathe([[0, 0], [.066, 0], [.069, .004], [.069, .03], [.065, .035], [0, .035]]), gloss("#f7f3e6"), .555, .106, .49);
    const brush = new T.Group; brush.position.set(-.485, .0265, .455); brush.rotation.y = -.78; g.add(brush); const along = (p: number[][]) => lathe(p, 28).rotateZ(-Math.PI / 2);
    add(brush, along([[0, -.23], [.005, -.226], [.011, -.06], [.0095, .06], [0, .06]]), gloss("#17233c")); add(brush, along([[0, .055], [.0105, .055], [.012, .075], [.0115, .115], [0, .115]]), paint("#c3cbc9", .28, { metalness: .9 })); add(brush, along([[0, .11], [.0105, .11], [.0125, .13], [.007, .16], [0, .182]]), paint("#d8452c", .6));

    // The turntable: a dark foot, a maple disc and the brass pins it clicks into.
    const table = new T.Group; table.rotation.y = -.7; g.add(table); let turned = 0; g.userData.alive = { rotation: { get y() { return turned; }, set y(v: number) { turned = v; table.rotation.y = -.7 - Math.sin(v * 1.1) * .34; } } };   // sways, so the open side stays in front
    const grain = drawn(1024, c => { c.fillStyle = maple; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 420; i++) { const y = r() * 1024, b = 6 + r() * 16; c.strokeStyle = r() < .6 ? `rgba(176,116,58,${.06 + r() * .16})` : `rgba(255,232,190,${.08 + r() * .16})`; c.lineWidth = .8 + r() * 3; c.beginPath(); c.moveTo(-20, y); c.bezierCurveTo(300, y + b, 700, y - b, 1044, y + b * .5); c.stroke(); } });
    const board = new T.MeshPhysicalMaterial({ map: grain, roughness: .5, clearcoat: .25 }), plain = paint(maple, .55, { clearcoat: .2 });
    add(table, new T.CylinderGeometry(.3, .32, .02, 72), paint("#17233c", .5), 0, .024); add(table, lathe([[0, 0], [.565, 0], [.575, .008], [.575, .034], [.567, .042], [0, .042]], 128), plain, 0, .032); add(table, new T.CircleGeometry(.567, 128).rotateX(-Math.PI / 2), board, 0, .0745).castShadow = false;
    add(table, mergeGeometries(Array.from({ length: 24 }, (_, i) => new T.SphereGeometry(.0085, 14, 8, 0, TAU, 0, Math.PI / 2).translate(Math.cos(i / 24 * TAU) * .552, .0745, Math.sin(i / 24 * TAU) * .552))), new T.MeshStandardMaterial({ color: brass, metalness: 1, roughness: .3 }));

    // The room, in meters, at the scale of the disc. Everything of one finish becomes one mesh.
    const room = new T.Group; room.scale.setScalar(U); room.position.y = .0745 + .14 * U; table.add(room);
    const kinds: Record<string, T.BufferGeometry[]> = { matt: [], shiny: [], metal: [], cloth: [] }, place = new T.Matrix4, m = new T.Matrix4, turn = new T.Quaternion, tint = new T.Color;
    const at = (x = 0, z = 0, a = 0, y = 0) => place.makeRotationY(a).setPosition(x, y, z);
    const put = (kind: string, geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const o = geo.index ? geo.toNonIndexed() : geo; m.compose(new T.Vector3(x, y, z), turn.setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)).premultiply(place); o.applyMatrix4(m);
      tint.set(color); o.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: o.attributes.position.count }, () => [tint.r, tint.g, tint.b]).flat(), 3)); kinds[kind].push(o);
    };
    /** A block standing at height `y`. */
    const box = (kind: string, color: string, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, soft = .012) => put(kind, new RoundedBoxGeometry(w, h, d, soft > .03 ? 5 : 1, Math.min(soft, w / 2.1, h / 2.1, d / 2.1)), color, x, y + h / 2, z, rx, ry, rz);
    const rod = (kind: string, color: string, r1: number, r2: number, h: number, x: number, y: number, z: number, rx = 0, rz = 0) => put(kind, new T.CylinderGeometry(r1, r2, h, 24), color, x, y + h / 2, z, rx, 0, rz);
    const sheet = (color: string, nu: number, nv: number, f: (u: number, v: number) => number[]) => { const p = new T.PlaneGeometry(1, 1, nu, nv), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = f(a.getX(i) + .5, .5 - a.getY(i)); a.setXYZ(i, x, y, z); } p.computeVertexNormals(); put("cloth", p, color); };
    const legs = (w: number, d: number, h: number, t = .022) => { for (const x of [-1, 1]) for (const z of [-1, 1]) rod("matt", oak, t, t * .75, h + .02, x * w / 2, 0, z * d / 2); };
    const covers = [red, yellow, "#27489a", "#efe1bd", plum, "#2e6b5c", "#d9763a", "#1d2f55"], books = (from: number, to: number, y: number, z: number, tall: number, deep: number) => { for (let x = from; x < to - .06;) { const t = .032 + r() * .03, h = tall * (.8 + r() * .2); box("matt", covers[r() * 8 | 0], t, h, deep, x + t / 2, y, z, 0, 0, 0, .005); x += t + .003; } };
    const pot = (color: string, w: number, h: number, x: number, y: number, z: number) => { put("shiny", lathe([[0, 0], [w * .72, 0], [w, h], [w * .86, h], [w * .8, h * .86], [0, h * .86]], 32), color, x, y, z); };
    const fronds = (n: number, long: number, x: number, y: number, z: number, rise: number, fall: number, wide = .05) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .4, l = long * (.75 + r() * .35), up = rise * (.7 + r() * .6); sheet(i % 3 ? leaf : "#5f9a52", 2, 10, (u, v) => { const w = (u - .5) * 2 * wide * Math.sin(Math.PI * Math.min(1, .08 + v * .92)) ** .7, q = l * v; return [x + Math.cos(a) * q - Math.sin(a) * w, y + up * Math.sin(v * 2.1) - fall * v * v - Math.abs(u - .5) * .02, z + Math.sin(a) * q + Math.cos(a) * w]; }); } };

    // Floor and the two walls that are up, with a window cut through.
    const W = 4.4, D = 3.6, H = 2.6, wx = .82, wy = .98, ww = 1.2, wh = 1.25, tile = 1.15;
    at(); box("matt", maple, W + .24, .14, D + .24, 0, -.14, 0, 0, 0, 0, .02);
    const planks = drawn(1024, c => { for (let i = 0; i < 16; i++) for (let j = -1; j < 4; j++) { const x = j * 340 + (i * 197) % 340; c.fillStyle = ["#9a5f36", "#8c5430", "#a5683d", "#84502f"][(i * 5 + j * 3 + 8) % 4]; c.fillRect(x, i * 64, 340, 64); c.fillStyle = "#4a2817"; c.fillRect(x, i * 64, 3, 64); c.fillRect(x, i * 64, 340, 3); for (let k = 0; k < 5; k++) { c.fillStyle = `rgba(74,40,23,${.06 + r() * .12})`; c.fillRect(x + 6, i * 64 + 8 + r() * 50, 330, 1.5); } } });
    add(room, new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: planks, roughness: .6 }), 0, .003).castShadow = false;
    const fern = drawn(1024, c => {
      c.fillStyle = "#14402f"; c.fillRect(0, 0, 1024, 1024);
      const sprig = (x: number, y: number, a: number, s: number) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.strokeStyle = "#7fb069"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 130); c.lineTo(0, -120); c.stroke(); for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const l = 78 * Math.sin((i + 1.6) / 8.5 * Math.PI) + 12; c.fillStyle = i % 2 ? "#7bb069" : "#689f5a"; c.beginPath(); c.ellipse(k * l * .5, 80 - i * 33, l * .56, 8, -k * .45, 0, 7); c.fill(); } c.fillStyle = "#f08a3c"; for (const [u, v] of [[30, 130], [46, 112], [18, 146]]) { c.beginPath(); c.arc(u, v, 8, 0, 7); c.fill(); } c.restore(); };
      sprig(260, 250, .25, 1.15); sprig(770, 330, -.35, 1.15); sprig(290, 760, -.3, 1.15); sprig(780, 830, .3, 1.05); c.fillStyle = "#f3e2b8"; for (const [x, y] of [[520, 90], [520, 560], [60, 500], [980, 580], [540, 960], [60, 980], [960, 60]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
    }); fern.wrapS = fern.wrapT = T.RepeatWrapping; fern.repeat.set(1 / tile, 1 / tile);
    const paper = new T.MeshStandardMaterial({ map: fern, roughness: .85 });
    const wall = (long: number, thick: number, hole: boolean) => { const s = new T.Shape([[-long / 2, 0], [long / 2, 0], [long / 2, H], [-long / 2, H]].map(p => new T.Vector2(...p as [number, number]))); if (hole) s.holes.push(new T.Path([[wx - ww / 2, wy], [wx - ww / 2, wy + wh], [wx + ww / 2, wy + wh], [wx + ww / 2, wy]].map(p => new T.Vector2(...p as [number, number])))); return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); };
    add(room, wall(W, .04, true), [paper, plain] as any, 0, 0, -D / 2 + .06); add(room, wall(W, .06, true), plain, 0, 0, -D / 2);
    add(room, wall(D - .1, .04, false).rotateY(Math.PI / 2), [paper, plain] as any, -W / 2 + .06, 0, .05); add(room, wall(D - .06, .06, false).rotateY(Math.PI / 2), plain, -W / 2, 0, .03);
    const north = -D / 2 + .1, west = -W / 2 + .1;   // the papered faces
    for (const [y, h, t] of [[0, .14, .026], [2.36, .05, .036]]) { box("matt", cream, W - .1, h, t, .05, y, north + t / 2); box("matt", cream, t, h, D - .1, west + t / 2, y, .05); }
    // Window: rain outside, a cream frame, yellow curtains on a brass rod.
    const rain = drawn(512, c => { const s = c.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, "#8fb0bf"); s.addColorStop(1, "#c3d3d2"); c.fillStyle = s; c.fillRect(0, 0, 512, 512); c.fillStyle = "#5f8078"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(i * 64, 520, 70 + r() * 30, 0, 7); c.fill(); } c.strokeStyle = "#ffffffb0"; c.lineWidth = 3; for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 10 + r() * 26); c.stroke(); } });
    add(room, new T.PlaneGeometry(ww, wh), new T.MeshPhysicalMaterial({ map: rain, roughness: .15, clearcoat: 1, emissive: "#ffffff", emissiveMap: rain, emissiveIntensity: .25 }), wx, wy + wh / 2, -D / 2 + .03).castShadow = false;
    for (const k of [-1, 1]) { box("matt", cream, .08, wh + .06, .1, wx + k * ww / 2, wy - .03, north - .03); box("matt", cream, ww + .16, .08, .1, wx, wy + (k > 0 ? wh - .02 : -.05), north - .03); } box("matt", cream, ww + .24, .04, .22, wx, wy - .02, north + .09);
    box("matt", cream, .035, wh, .05, wx, wy, north - .05); for (const k of [1, 2]) box("matt", cream, ww, .035, .05, wx, wy + wh * k / 3 - .017, north - .05);
    put("metal", new T.CylinderGeometry(.018, .018, 1.95, 16), brass, wx, 2.31, north + .13, 0, 0, Math.PI / 2); for (const k of [-1, 1]) { put("metal", new T.SphereGeometry(.038, 20, 14), brass, wx + k * .98, 2.31, north + .13); box("metal", brass, .02, .03, .13, wx + k * .9, 2.295, north + .065); sheet(yellow, 60, 6, (u, v) => [wx + k * .74 + (u - .5) * .44, 2.335 - v * 1.72, north + .13 + Math.sin(u * 5 * TAU) * (.024 + .02 * v)]); }
    // Pictures on the left wall, a shelf of books on the back wall.
    const frame = (z: number, y: number, w: number, h: number, edge: string, back: string, art: () => void) => { box("matt", edge, .035, h + .07, w + .07, west + .018, y - .035, z); box("matt", back, .02, h, w, west + .03, y, z); art(); };
    frame(-.55, 1.42, .42, .56, brass, "#f3ead0", () => { for (let i = 0; i < 6; i++) for (const k of [-1, 1]) put("matt", new T.SphereGeometry(1, 12, 8).scale(.004, .02, .07 - i * .006), leaf, west + .042, 1.55 + i * .055, -.55 + k * .05, k * .55); });
    frame(.08, 1.6, .36, .44, plum, "#26305e", () => put("matt", new T.CylinderGeometry(.1, .1, .006, 40), "#f3e2b8", west + .043, 1.83, .08, 0, 0, Math.PI / 2)); frame(.1, 1.16, .26, .28, red, "#27489a", () => put("matt", new T.SphereGeometry(1, 20, 14).scale(.006, .075, .058), yellow, west + .041, 1.29, .1));
    box("matt", "#a86a3a", 1.15, .036, .22, -1.15, 1.72, north + .11); for (const k of [-1, 1]) box("matt", "#a86a3a", .03, .14, .16, -1.15 + k * .46, 1.58, north + .08); books(-1.66, -1.02, 1.756, north + .11, .27, .17); pot(cream, .085, .13, -.78, 1.756, north + .12); fronds(9, .24, -.78, 1.87, north + .13, .1, .42, .035);
    pot(red, .062, .1, .48, wy + .02, north + .11); fronds(9, .13, .48, wy + .1, north + .11, .12, .02, .024);

    // The bed, slept in: headboard, mattress, two pillows, a plum cover thrown back and a green blanket over its foot.
    at(-1.32, -.64); box("matt", oak, 1.42, .18, 2, 0, .14, 0); legs(1.28, 1.86, .15, .04); box("matt", oak, 1.46, .5, .06, 0, .08, 1);
    const head = new T.Shape; head.moveTo(-.73, .1); head.lineTo(.73, .1); head.lineTo(.73, .8); head.quadraticCurveTo(.62, 1.1, 0, 1.1); head.quadraticCurveTo(-.62, 1.1, -.73, .8); put("matt", new T.ExtrudeGeometry(head, { depth: .05, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 20 }), oak, 0, 0, -1.02);
    box("cloth", "#f1e6cf", 1.34, .26, 1.9, 0, .28, 0, 0, 0, 0, .08); box("cloth", "#f8efdc", .6, .19, .42, -.34, .5, -.68, .1, .3, 0, .09); box("cloth", yellow, .56, .18, .4, .33, .5, -.63, -.3, .22, 0, .085);
    const over = (x: number, top: number, w: number, z: number, ripple: number) => { const side = Math.max(0, Math.abs(x) - w); return [side ? Math.sign(x) * (w + .03 + ripple * Math.sin(z * 17) * Math.min(1, side * 5)) : x, top - side * 1.0 + (side ? 0 : ripple * (Math.sin(x * 9 + z * 5) + Math.sin(z * 8 - x * 3))), z]; };
    sheet(plum, 48, 36, (u, v) => { const x = (u - .5) * 1.86, from = -.34 + .5 * Math.max(0, u - .45), z = from + v * (.955 - from), p = over(x, .575, .69, z, .014); p[1] += .06 * Math.exp(-(((v - .04) / .07) ** 2)); return p; }); sheet("#2e6b4a", 40, 14, (u, v) => { const p = over((u - .5) * 1.9, .625, .715, .5 + v * .4, .006); return p; });
    for (const k of [-1, 1]) box("matt", red, .15, .014, .2, .02 + k * .072, .612, .16, 0, 0, -k * .32);
    // The red bookcase by the left wall, with a tiny dollhouse on top.
    at(-1.91, 1.18, Math.PI / 2); const CW = .98, CH = 1.22; for (const k of [-1, 1]) box("shiny", red, .04, CH, .34, k * (CW / 2 - .02), 0, 0); for (const y of [.04, .43, .81, CH - .03]) box("shiny", red, y > 1 ? CW + .04 : CW - .04, .035, y > 1 ? .37 : .33, 0, y, 0); box("matt", "#8f2a1d", CW - .04, CH - .04, .02, 0, .02, -.155); box("shiny", red, CW - .04, .05, .03, 0, 0, .14);
    books(-.44, .3, .075, .02, .3, .22); books(-.44, .02, .465, .02, .3, .22); box("matt", "#d3a24a", .34, .2, .24, .25, .465, .01); books(-.2, .44, .845, .02, .29, .22);
    box("matt", "#f3e2b8", .3, .22, .2, -.16, CH + .005, 0); { const roof = new T.Shape([[-.2, 0], [.2, 0], [0, .17]].map(p => new T.Vector2(...p as [number, number]))); put("matt", new T.ExtrudeGeometry(roof, { depth: .24, bevelEnabled: false }), "#d8452c", -.16, CH + .22, -.12); } box("matt", "#2e6b5c", .06, .12, .012, -.16, CH + .01, .102); for (const k of [-1, 1]) box("matt", "#27489a", .055, .055, .012, -.16 + k * .09, CH + .09, .102);
    for (let i = 0; i < 3; i++) box("matt", covers[i * 2 + 1], .28 - i * .03, .045, .2, .27, CH + .005 + i * .045, 0, i * .25 - .2, 0, 0, .006);
    // Nightstand and the mushroom lamp.
    at(-.3, -1.46); legs(.3, .26, .2); box("matt", "#2e6b5c", .44, .36, .38, 0, .19, 0); box("matt", "#a86a3a", .48, .035, .42, 0, .55, 0); for (const y of [.22, .385]) { box("matt", "#4a9480", .37, .145, .02, 0, y, .19); put("metal", new T.SphereGeometry(.022, 14, 10), brass, 0, y + .07, .212); }
    const lit = (color: string, glow: string, k: number) => paint(color, .5, { emissive: glow, emissiveIntensity: k }), lamp = new T.Group; lamp.position.set(-.3, .585, -1.46); room.add(lamp);
    add(lamp, lathe([[0, 0], [.1, 0], [.105, .02], [.06, .05], [.05, .14], [.055, .24], [0, .24]], 36), lit("#fff1cf", "#ffc56b", .7)); add(lamp, lathe([[0, .2], [.19, .2], [.215, .215], [.215, .24], [.18, .33], [.1, .395], [0, .415]], 48), lit("#e8472c", "#ff4a1c", .45));
    for (const [a, h] of [[.3, .3], [1.2, .27], [2, .33], [2.9, .28], [3.9, .32], [4.8, .27], [5.6, .33], [1.6, .385]]) { const q = h > .35 ? .1 : .215 - (h - .24) * .38; add(lamp, new T.SphereGeometry(.026, 14, 10), lit("#fff6e2", "#ffd9a0", .5), Math.sin(a) * q, h, Math.cos(a) * q); }
    // A cabinet of records with the player on top.
    at(.86, -1.44); legs(.96, .3, .2); const honey = "#b8743c"; box("matt", honey, 1.14, .035, .44, 0, .18, 0); box("matt", honey, 1.18, .035, .46, 0, .6, 0); box("matt", "#6b3d20", 1.1, .4, .02, 0, .2, -.2); for (const x of [-.555, .05, .555]) box("matt", honey, .03, .4, .43, x, .205, 0); books(-.53, .03, .215, .03, .36, .33); for (const y of [.225, .415]) { box("matt", "#2e6b5c", .46, .17, .02, .3, y, .205); put("metal", new T.SphereGeometry(.022, 14, 10), brass, .3, y + .085, .225); }
    box("shiny", red, .5, .1, .38, -.24, .635, .01); put("shiny", new T.CylinderGeometry(.155, .155, .02, 48), "#15131a", -.29, .745, .01); put("matt", new T.CylinderGeometry(.052, .052, .006, 28), yellow, -.29, .757, .01); rod("metal", "#d8d8dc", .02, .02, .04, -.06, .735, -.1); put("metal", new T.CylinderGeometry(.007, .007, .22, 8), "#d8d8dc", -.105, .775, -.005, Math.PI / 2, 0, .45);
    pot("#27489a", .08, .14, .4, .635, 0); fronds(8, .07, .4, .74, 0, .34, 0, .028);
    // The blue armchair, turned to the record player, and a yellow cushion.
    at(1.5, .1, -.95); legs(.56, .54, .14, .03); const blue = "#2f5fa8"; box("cloth", blue, .78, .24, .72, 0, .12, 0, 0, 0, 0, .06); box("cloth", "#3a6dba", .54, .16, .58, 0, .33, .06, 0, 0, 0, .06); box("cloth", blue, .76, .66, .18, 0, .3, -.28, 0, -.16, 0, .08); for (const k of [-1, 1]) box("cloth", blue, .16, .44, .7, k * .36, .18, .02, 0, 0, 0, .07); box("cloth", yellow, .36, .34, .12, .04, .47, -.09, .15, -.35, 0, .055);
    // The fern on its stool, and a red and cream umbrella left open to dry: it rests on its rim and its handle.
    at(1.78, -1.3); legs(.2, .2, .3); rod("matt", "#a86a3a", .17, .17, .03, 0, .3, 0); pot(cream, .15, .2, 0, .33, 0); fronds(small ? 14 : 20, .36, 0, .5, 0, .3, .28, .042);
    const tilt = Math.atan2(.46, .5), dome = (a: number, v: number) => { const q = 1 - .09 * (1 - (Math.abs((a / TAU * 8) % 1 - .5) * 2) ** 2) * v; return [Math.cos(a) * .5 * Math.sin(v * 1.2) / Math.sin(1.2) * q, .27 * (Math.cos(v * 1.35) - Math.cos(1.35)) / (1 - Math.cos(1.35)), Math.sin(a) * .5 * Math.sin(v * 1.2) / Math.sin(1.2) * q]; };
    place.makeRotationFromEuler(new T.Euler(0, 2.5, -tilt)).setPosition(1.2, .46 * Math.cos(tilt) + .012, 1.12); for (let i = 0; i < 8; i++) sheet(i % 2 ? "#d8452c" : "#f3e2b8", 6, 8, (u, v) => dome((i + Math.min(.9999, u)) / 8 * TAU, v)); rod("matt", "#6b3d20", .012, .012, .72, 0, -.45, 0); put("metal", new T.ConeGeometry(.012, .06, 12), brass, 0, .3, 0);
    at(); const rug = drawn(1024, c => {
      c.fillStyle = "#27365f"; c.fillRect(0, 0, 1024, 1024); c.fillStyle = plum; c.fillRect(0, 0, 200, 1024); c.fillRect(824, 0, 200, 1024); for (const x of [200, 806]) { c.fillStyle = yellow; c.fillRect(x, 0, 18, 1024); } for (let i = 0; i < 9; i++) for (const x of [100, 924]) { c.fillStyle = i % 2 ? red : cream; c.save(); c.translate(x, 57 + i * 114); c.rotate(.785); c.fillRect(-30, -30, 60, 60); c.restore(); }
      c.fillStyle = cream; for (let i = 0; i < 7; i++) for (let j = 0; j < 13; j++) { c.beginPath(); c.arc(260 + i * 84, 32 + j * 80, 9, 0, 7); c.fill(); } for (const [s, dye] of [[230, red], [160, yellow], [90, plum]] as const) { c.fillStyle = dye; c.save(); c.translate(512, 512); c.scale(.8, 1.25); c.rotate(.785); c.fillRect(-s * .9, -s * .9, s * 1.8, s * 1.8); c.restore(); } });
    add(room, new T.PlaneGeometry(2.1, 1.5).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rug, roughness: .95 }), .42, .018, .42); for (const k of [-1, 1]) for (let i = 0; i < 25; i++) box("cloth", cream, .08, .01, .022, .42 + k * 1.08, .008, -.3 + i * .06, (r() - .5) * .5, 0, 0, .004);
    const finish: Record<string, T.Material> = { matt: new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), shiny: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, clearcoat: .6 }), metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: .9, roughness: .3 }), cloth: new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }) };
    for (const k in kinds) { const all = kinds[k]; for (const o of all) for (const a of Object.keys(o.attributes)) if (!["position", "normal", "color"].includes(a)) o.deleteAttribute(a); add(room, mergeGeometries(all), finish[k]); }
  }
};
