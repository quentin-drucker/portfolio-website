// What marks the areas of the gallery: a sign and a fence of its own for each, a small plate on every pedestal, and a brass plaque for each multi-year project.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { AREAS, type Area } from "../areas";

const FONT = '"Familjen Grotesk",sans-serif', rnd = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
type Bit = [T.BufferGeometry, string];
/** Several shapes as one, each in its own color, a little darker toward the ground. */
function weld(bits: Bit[], ground = true) {
  const c = new T.Color; return mergeGeometries(bits.map(([geo, color], k) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, tone = new Float32Array(p.count * 3), shade = .92 + rnd(k + 1) * .16;
    for (let i = 0; i < p.count; i++) { c.set(color).multiplyScalar(shade * (ground ? .55 + .45 * T.MathUtils.smoothstep(p.getY(i), -.02, .16) : 1)); tone.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new T.BufferAttribute(tone, 3)); return g;
  }));
}
const pole = (r0: number, r1: number, h: number, x = 0, y = 0, z = 0, n = 12) => new T.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z);
const bar = (r: number, w: number, x = 0, y = 0, z = 0, n = 10) => new T.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2).translate(x, y, z);
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, r = .008) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h * .3, d * .3)).translate(x, y, z);
const ball = (r: number, x = 0, y = 0, z = 0) => new T.SphereGeometry(r, 18, 12).translate(x, y, z);
/** Something hanging between two points. */
class Sag extends T.Curve<T.Vector3> { constructor(public a: T.Vector3, public b: T.Vector3, public drop: number) { super(); } getPoint(t: number, v = new T.Vector3) { return v.lerpVectors(this.a, this.b, t).setY(this.a.y + (this.b.y - this.a.y) * t - this.drop * 4 * t * (1 - t)); } }
/** A brass post on a round foot, turned like the ones in a museum. */
const post = (x: number, z: number, h = .74) => new T.LatheGeometry([[0, 0], [.125, 0], [.13, .012], [.122, .026], [.07, .038], [.03, .055], [.021, .08], [.019, h - .13], [.03, h - .12], [.03, h - .1], [.019, h - .09], [.02, h - .05], [.034, h - .042], [.034, h - .03], [.016, h - .022], [.032, h], [.036, h + .018], [.028, h + .04], [0, h + .052]].map(([a, b]) => new T.Vector2(a, b)), 28).translate(x, 0, z);

export function signs(wood: (color: string) => T.MeshPhysicalMaterial) {
  const grain = wood("#ffffff").map!, metal = (color: string, roughness: number) => new T.MeshStandardMaterial({ color, metalness: 1, roughness });
  const brass = metal("#c9974a", .27), iron = new T.MeshStandardMaterial({ color: "#33353a", metalness: .75, roughness: .5 }), velvet = new T.MeshPhysicalMaterial({ color: "#6b0c1d", roughness: .9, sheen: 1, sheenColor: new T.Color("#ff5a70"), sheenRoughness: .45 });
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, bumpMap: grain, bumpScale: 1.4 }), walnut = wood("#6d4a35"), oak = wood("#a98262"), stone = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  const mesh = (g: T.BufferGeometry, m: T.Material | T.Material[]) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }, group = (...o: T.Object3D[]) => { const g = new T.Group; g.add(...o); return g; };

  /** A lettered face: a picture for the color and one for how deep it is cut. */
  function face(w: number, h: number, back: string, ink: string, lines: [string, number, number?][], o: { metal?: number; rough?: number; border?: number; deep?: number; chalk?: boolean } = {}) {
    const W = 768, H = Math.round(W * h / w), pic = document.createElement("canvas"), cut = document.createElement("canvas"); pic.width = cut.width = W; pic.height = cut.height = H;
    const p = pic.getContext("2d")!, q = cut.getContext("2d")!; p.fillStyle = back; p.fillRect(0, 0, W, H); q.fillStyle = "#fff"; q.fillRect(0, 0, W, H);
    if (o.chalk) for (let i = 0; i < 90; i++) { p.strokeStyle = `rgba(220,228,222,${.012 + rnd(i) * .03})`; p.lineWidth = 8 + rnd(i + .5) * 40; p.beginPath(); p.moveTo(rnd(i * 3) * W, rnd(i * 5) * H); p.lineTo(rnd(i * 7) * W, rnd(i * 5) * H + (rnd(i * 2) - .5) * 90); p.stroke(); }
    for (const [c, color] of [[p, ink], [q, "#000"]] as const) {
      c.fillStyle = c.strokeStyle = color; c.textAlign = "center"; c.textBaseline = "alphabetic";
      if (o.border) { const b = o.border * W; c.lineWidth = W * .007; c.beginPath(); c.roundRect(b, b, W - b * 2, H - b * 2, W * .012); c.stroke(); c.lineWidth = W * .0028; c.beginPath(); c.roundRect(b * 1.5, b * 1.5, W - b * 3, H - b * 3, W * .008); c.stroke(); }
      for (const [text, size, y = .5] of lines) { let s = size * H; do { c.font = `700 ${s}px ${FONT}`; c.letterSpacing = -.012 * s + "px"; s *= .96; } while (c.measureText(text).width > W * .84); const m = c.measureText(text); c.fillText(text, W / 2, y * H + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    }
    if (o.chalk) { p.globalCompositeOperation = "destination-out"; for (let i = 0; i < 2600; i++) { p.fillStyle = `rgba(0,0,0,${rnd(i) * .5})`; p.fillRect(rnd(i * 1.3) * W, rnd(i * 2.9) * H, 2, 1.5); } p.globalCompositeOperation = "destination-over"; p.fillStyle = back; p.fillRect(0, 0, W, H); }
    const map = new T.CanvasTexture(pic), bumpMap = new T.CanvasTexture(cut); map.colorSpace = T.SRGBColorSpace; map.anisotropy = bumpMap.anisotropy = 8;
    return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: (o.deep ?? 0) * .5, metalness: o.metal ?? 0, roughness: o.rough ?? .7 });
  }
  /** A board with letters on its front. */
  const board = (w: number, h: number, d: number, side: T.Material, front: T.Material) => mesh(new T.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
  const at = <O extends T.Object3D>(o: O, x: number, y: number, z = 0, rz = 0, rx = 0) => { o.position.set(x, y, z); o.rotation.z = rz; o.rotation.x = rx; return o; };

  const kit = {
    senior() {
      const plate = board(1.2, .56, .03, brass, face(1.2, .56, "#e9c074", "#2a1604", [["Multi-year", .25, .36], ["research", .25, .66]], { metal: .45, rough: .36, border: .035, deep: 1 })), screws = mergeGeometries([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ball(.014, x * .632, 1.12 + y * .31, .034).toNonIndexed()));
      return group(mesh(mergeGeometries([post(-.55, -.05, 1.62), post(.55, -.05, 1.62)]), brass), mesh(box(1.4, .76, .06, 0, 1.12, 0, .02), walnut), at(plate, 0, 1.12, .035), mesh(screws, brass));
    },
    games() {   // a carved board on chains
      const links: T.BufferGeometry[] = []; for (const x of [-.42, .42]) for (let i = 0; i < 4; i++) links.push(new T.TorusGeometry(.021, .006, 6, 12).scale(.75, 1.15, 1).rotateY(i % 2 * Math.PI / 2).translate(x, 1.335 - i * .036, 0));
      const posts = mergeGeometries([box(.11, 1.62, .11, -.66, .72, 0, .014), box(.11, 1.62, .11, .66, .72, 0, .014), box(1.66, .1, .13, 0, 1.4, 0, .014)]);
      return group(mesh(posts, walnut), mesh(mergeGeometries(links), iron), at(board(1.08, .46, .06, oak, face(1.08, .46, "#8a5f3e", "#f6e7c8", [[AREAS.games, .52]], { border: .04, deep: 1.4, rough: .8 })), 0, .98));
    },
    art() {   // a gilded frame on an easel
      const legs = [new T.BoxGeometry(.05, 1.75, .035).rotateZ(-.16).rotateX(-.12).translate(-.24, .83, 0), new T.BoxGeometry(.05, 1.75, .035).rotateZ(.16).rotateX(-.12).translate(.24, .83, 0), new T.BoxGeometry(.05, 1.72, .035).rotateX(.3).translate(0, .8, -.32), new T.BoxGeometry(.94, .05, .1).translate(0, .5, .12)];
      const s = new T.Shape([[-.6, -.4], [.6, -.4], [.6, .4], [-.6, .4]].map(([x, y]) => new T.Vector2(x, y))); s.holes.push(new T.Path([[-.5, -.3], [-.5, .3], [.5, .3], [.5, -.3]].map(([x, y]) => new T.Vector2(x, y))));
      const frame = mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .028, bevelSize: .026, bevelSegments: 5 }), metal("#c79a45", .38));
      const picture = at(group(frame, board(1.04, .64, .02, walnut, face(1.04, .64, "#f3ecdd", "#2c211a", [["Art and", .24, .37], ["pictures", .24, .63]]))), 0, .96, .09, 0, -.12); return group(mesh(mergeGeometries(legs), oak), picture);
    },
    toys(more = false) {   // planks in bright paint, all pointing on
      const arrow = (w: number, h: number, color: string, text: string) => {
        const s = new T.Shape([[-w / 2, -h / 2], [w / 2 - h * .42, -h / 2], [w / 2, 0], [w / 2 - h * .42, h / 2], [-w / 2, h / 2], [-w / 2 + h * .2, 0]].map(([x, y]) => new T.Vector2(x, y))), g = new T.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 }), q = g.attributes.position, uv = g.attributes.uv;
        for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / w + .5, q.getY(i) / h + .5); return mesh(g, [face(w, h, color, "#fff8e8", [[text, .62]], { deep: .5, rough: .6 }), new T.MeshStandardMaterial({ color, roughness: .7 })]);
      }, stick = mesh(weld([[pole(.05, .042, more ? 1.3 : 1.72), "#f4ead6"], [ball(.066, 0, more ? 1.34 : 1.76), "#e2574c"]]), paint);
      if (!more) return group(stick, at(arrow(.86, .3, "#d9503f", "Just"), .1, 1.46, .05, .05), at(arrow(.66, .28, "#e0a02c", "for"), .06, 1.12, .05, -.06), at(arrow(.82, .3, "#2f8f86", "fun"), .12, .77, .05, .03));
      const sails: Bit[] = []; for (let i = 0; i < 8; i++) { const s = new T.Shape([[0, 0], [.1, .1], [.03, .34]].map(([x, y]) => new T.Vector2(x, y))); sails.push([new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false }).rotateY(.35).rotateZ(i * Math.PI / 4).translate(0, 1.34, .08), ["#d9503f", "#f4ead6", "#e0a02c", "#2f8f86"][i % 4]]); }
      return group(stick, mesh(weld([...sails, [ball(.035, 0, 1.34, .1), "#f4ead6"]], false), paint), at(arrow(.98, .3, "#4a6fb5", "More fun"), .1, .78, .05, .04));
    },
    tools() {   // enamel on an iron post
      const front = face(1.1, .5, "#f6f3e6", "#17463a", [[AREAS.tools, .34]], { border: .035, rough: .22 }), edge = new T.MeshStandardMaterial({ color: "#17463a", roughness: .25 }), bolts = mergeGeometries([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ball(.013, x * .51, 1.24 + y * .21, .034)));
      return group(mesh(mergeGeometries([pole(.032, .032, 1.62, -.4, 0, -.03), pole(.032, .032, 1.62, .4, 0, -.03), ball(.044, -.4, 1.64, -.03), ball(.044, .4, 1.64, -.03), pole(.09, .08, .03, -.4, 0, -.03), pole(.09, .08, .03, .4, 0, -.03)]), iron), at(board(1.1, .5, .03, edge, front), 0, 1.24, .018), mesh(bolts, iron));
    },
    studies() {   // a chalkboard that folds
      const frame = [box(.07, 1.24, .05, -.53, .6), box(.07, 1.24, .05, .53, .6), box(1.13, .07, .05, 0, 1.19), box(1.13, .07, .05, 0, .3)], slate = at(board(1, .84, .02, iron, face(1, .84, "#26332f", "#eef0e6", [["Board game", .2, .4], ["research", .2, .62]], { chalk: true, rough: .95 })), 0, .745, 0);
      const back = mesh(mergeGeometries(frame.slice(0, 3).map(g => g.clone())), oak); back.rotation.x = .2; back.position.set(0, 0, -.42); const lead = group(mesh(mergeGeometries(frame), oak), slate, mesh(weld([[bar(.012, .09, .2, .345, .035, 8), "#f4f1e6"], [bar(.012, .07, .34, .345, .04, 8), "#e8b9a8"]], false), stone)); lead.rotation.x = -.14; return group(lead, back);
    }
  };

  /** One length of an area's fence, `w` wide. It stands still while the projects come forward in front of it. */
  function fence(area: Area, w: number, k: number) {
    const bits: Bit[] = [], r = (i: number) => rnd(k * 13.7 + i);
    if (area === "senior") return group(mesh(post(-w / 2, 0), brass), mesh(new T.TubeGeometry(new Sag(new T.Vector3(-w / 2, .645, 0), new T.Vector3(w / 2, .645, 0), .17), 26, .026, 10), velvet));
    if (area === "games") {   // split rails
      bits.push([box(.1, .74 + r(1) * .06, .09, -w / 2, .3, 0, .02), "#7d6450"]); for (const [i, y] of [.24, .5].entries()) bits.push([new T.CylinderGeometry(.032 + r(i + 3) * .008, .036, w + .1, 7, 5).rotateZ(Math.PI / 2 + (r(i + 5) - .5) * .05).translate(0, y, .03 - i * .05), i ? "#94785f" : "#866b55"]); return group(mesh(weld(bits), paint));
    }
    if (area === "toys") {   // pickets, no two neighbors the same color
      const n = Math.max(3, Math.round(w / .17)), colors = ["#e0d3b6", "#e0d3b6", "#c97a66", "#e0d3b6", "#e0d3b6", "#d6ab5c", "#e0d3b6", "#e0d3b6", "#6fa39a"];
      for (let i = 0; i < n; i++) { const h = .44 + r(i) * .05, s = new T.Shape([[-.05, -.1], [.05, -.1], [.05, h - .05], [0, h], [-.05, h - .05]].map(([x, y]) => new T.Vector2(x, y))); bits.push([new T.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }).translate(((i + .5) / n - .5) * w, 0, 0), colors[(i + k * n) % 9]]); }
      for (const y of [.13, .32]) bits.push([box(w, .04, .02, 0, y, -.018), "#d8ccb2"]); return group(mesh(weld(bits), paint));
    }
    if (area === "studies") {   // tied bamboo
      const cane = (g: T.BufferGeometry) => bits.push([g, r(bits.length) > .5 ? "#b49a58" : "#a48c4c"]), knots = (x: number, y: number, along: boolean) => bits.push([new T.TorusGeometry(.0225, .005, 5, 10).rotateX(along ? 0 : Math.PI / 2).rotateY(along ? Math.PI / 2 : 0).translate(x, y, 0), "#7a6634"]);
      const n = Math.max(2, Math.round(w / .3)); cane(pole(.034, .032, .74, -w / 2, -.06)); for (let i = 1; i < n; i++) { const x = (i / n - .5) * w, h = i % 2 ? .64 : .56; cane(pole(.021, .019, h, x, -.05, i % 2 ? .02 : -.02, 9)); for (const y of [.12, .33]) knots(x, y, false); }
      for (const y of [.14, .32, .5]) { cane(bar(.019, w, 0, y, 0, 9)); knots(-w * .2, y, true); knots(w * .27, y, true); } for (let i = 0; i < n; i++) for (const y of [.14, .5]) bits.push([new T.TorusGeometry(.03, .008, 5, 9).rotateX(.8).translate((i / n - .5) * w, y, 0), "#2e2219"]); return group(mesh(weld(bits), paint));
    }
    if (area === "tools") {   // stone posts and a chain
      const p = weld([[new T.LatheGeometry([[.105, -.1], [.105, .06], [.085, .08], [.075, .42], [.095, .44], [.095, .48], [.06, .53], [0, .55]].map(([a, b]) => new T.Vector2(a, b)), 20).translate(-w / 2, 0, 0), "#a8a294"]]), line = new Sag(new T.Vector3(-w / 2 + .09, .4, 0), new T.Vector3(w / 2 - .09, .4, 0), .15), n = Math.round(line.getLength() / .052), links = Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, q = line.getPoint(t), d = line.getTangent(t); return new T.TorusGeometry(.024, .0065, 5, 10).scale(1.35, .8, 1).rotateX(i % 2 * Math.PI / 2).rotateZ(Math.atan2(d.y, d.x)).translate(q.x, q.y, 0); }); return group(mesh(p, stone), mesh(mergeGeometries(links), iron));
    }
    return null;   // art has a hedge, which the garden grows
  }

  const plates = new Map<string, T.MeshStandardMaterial>;
  /** The small plate on a pedestal that says which area it belongs to. `d` = 0 for a round one. With `years`, a larger one in brass. */
  function plate(area: Area, w: number, d: number, h: number, years = "") {
    const m = Math.min(1, h / .62), low = .226 * m, tall = Math.min(years ? .25 : .17, (h - .401 * m) * (years ? 1 : .72)), wide = tall * 4.4, look = { senior: ["#c9974a", "#3a2208"], games: ["#7a5236", "#f6e7c8"], art: ["#f3ecdd", "#2c211a"], toys: ["#f1e6cf", "#b2402f"], tools: ["#17463a", "#f6f3e6"], studies: ["#26332f", "#eef0e6"] }[area], id = area + years;
    if (!plates.has(id)) plates.set(id, years ? face(4.4, 1, "#e9c074", "#2a1604", [[AREAS[area], .36, .36], [years, .25, .7]], { metal: .45, rough: .36, border: .016, deep: .8 }) : face(4.4, 1, look[0], look[1], [[AREAS[area], .5]], { border: .016, deep: .5, rough: .5 }));
    const g = new T.BoxGeometry(wide, tall, .022, d ? 1 : 16, 1, 1), p = g.attributes.position, edge = plates.get(id)!; if (!d) { const R = w / 2 - .066; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R, q = R + p.getZ(i); p.setX(i, Math.sin(a) * q); p.setZ(i, Math.cos(a) * q - R); } g.computeVertexNormals(); }
    const side = new T.MeshStandardMaterial({ color: look[0], roughness: .5 }), o = mesh(g, [side, side, side, side, edge, side]); o.position.set(years && w > 2 ? .42 : 0, low + (h - .401 * m) / 2, (d || w) / 2 - .066); return o;
  }
  /** The velvet rope at one end of the multi-year projects, from the fence behind them toward the visitor. It ends behind the sign. */
  const ropeEnd = () => { const y = .645, z = 1.5; return group(mesh(mergeGeometries([post(0, 0), post(0, z)]), brass), mesh(new T.TubeGeometry(new Sag(new T.Vector3(0, y, 0), new T.Vector3(0, y, z), .17), 26, .026, 10), velvet)); };
  /** The brass plaque in front of a multi-year project. It comes forward with the project, so it stays within the project's own width. */
  function plaque(name: string, wide: number, deep: number) {
    const two = name.length < 20 ? name.split(/ (?=to )/) : name.split(" ").reduce<string[]>((l, w) => { const last = l.at(-1); if (last && last.length + w.length < 16) l[l.length - 1] = `${last} ${w}`; else l.push(w); return l; }, []);   // "Photograph" over "to World"; a long name wraps into short lines
    const lead = [[.7, .36]].map(([w, h]) => at(group(mesh(box(w + .07, h + .07, .03, 0, 0, 0, .012), walnut), at(board(w, h, .012, brass, face(w, h, "#e9c074", "#2a1604", two.length > 1 ? two.map((t, i) => [t, two.length > 2 ? .225 : .3, .51 + (i - (two.length - 1) / 2) * (two.length > 2 ? .24 : .34)] as [string, number, number]) : [[name, .3]], { metal: .45, rough: .36, border: .035, deep: .8 })), 0, 0, .02)), 0, .62, 0, 0, -.62))[0];
    return at(group(mesh(post(0, 0, .56), brass), lead), -Math.min(wide / 2 - .12, .95), 0, deep / 2 + .32);
  }
  /** A first-place rosette on a brass stand, for a project that won something: pleated ribbon around a gold button, with two tails. */
  const silk = (color: string, sheen: string) => new T.MeshPhysicalMaterial({ color, roughness: .62, sheen: .8, sheenColor: new T.Color(sheen), sheenRoughness: .4, side: T.DoubleSide });
  function pleats(r0: number, r1: number, n: number, deep: number) {
    const g = new T.RingGeometry(r0, r1, n * 2, 1).toNonIndexed(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), far = Math.hypot(x, y) > (r0 + r1) / 2; if (Math.round(Math.atan2(y, x) / Math.PI * n + n * 2) % 2) { p.setZ(i, -deep * (far ? 1 : .45)); if (far) p.setXY(i, x * .955, y * .955); } }
    g.computeVertexNormals(); return g;
  }
  function rosette(wide: number, deep: number) {
    const blue = silk("#1746a8", "#7fa8ff"), cream = silk("#f3e6c4", "#ffffff"), gold = face(1, 1, "#eec46a", "#2a1604", [["1st", .5, .49]], { metal: .5, rough: .33, deep: 1 });
    const tail = (rz: number, z: number, m: T.Material) => { const s = new T.Shape([[-.062, 0], [.062, 0], [.07, -.36], [0, -.3], [-.07, -.36]].map(([x, y]) => new T.Vector2(x, y))); return at(mesh(new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false }), m), 0, -.08, z, rz); };
    const head = group(tail(.3, -.03, blue), tail(-.3, -.03, blue), tail(0, -.024, cream), mesh(pleats(.1, .235, 22, .03), blue), at(mesh(pleats(.08, .165, 18, .02), cream), 0, 0, .018), at(mesh(new T.CylinderGeometry(.112, .118, .02, 40).rotateX(Math.PI / 2), brass), 0, 0, .026), at(mesh(new T.CircleGeometry(.102, 40), gold), 0, 0, .0372));
    return at(group(mesh(post(0, -.05, .5), brass), at(head, 0, .66, 0, 0, -.14)), -(wide / 2 - .16), 0, deep / 2 + .34);
  }
  return { sign: (area: Area, more = false) => area === "toys" ? kit.toys(more) : kit[area](), fence, ropeEnd, plate, plaque, rosette };
}
