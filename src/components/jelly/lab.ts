import * as THREE from "three";
import { SHAPES, buildSurface, buildLattice, bind } from "./shapes.js";
import { SoftBody, SUBSTEP } from "./physics.js";

const CALM = new THREE.Color("#8c0a1e"), TENSE = new THREE.Color("#ffffff");
const ease = (t: number) => t * t * (3 - 2 * t);

/** Runs the jelly inside a <jelly-lab>. Returns a function that shuts it down. */
export function start(root: HTMLElement) {
  const q = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!, box = q(".stage");
  let gl: THREE.WebGLRenderer;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return () => {}; } // the picture stays
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, canvas = gl.domElement;
  canvas.setAttribute("aria-hidden", "true");

  // A coarser skin than the toy's, over exactly the same solid.
  const surface = buildSurface(SHAPES.blob, undefined, undefined, 0.07), lattice = buildLattice(SHAPES.blob);
  const skin = bind(surface.position, lattice.position, lattice.h);
  const body = new SoftBody({ ...lattice, owner: new Uint8Array(lattice.position.length / 3) });
  const top = () => { let m = 0; for (let i = 1; i < body.x.length; i += 3) m = Math.max(m, body.x[i]); return m; };
  const tall = top(), full = body.volume();

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 40), turn = new THREE.Group();
  camera.position.set(0, 2.5, 7.6); camera.lookAt(0, 0.86, 0); scene.add(turn);
  gl.shadowMap.enabled = true;
  const sun = new THREE.DirectionalLight("#fff4ea", 2.6);
  sun.position.set(-3, 6, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  scene.add(sun, new THREE.HemisphereLight("#ffffff", "#d98a80", 1.7));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: "#5a0c14", opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const gel = new THREE.MeshPhongMaterial({ color: "#d4142f", specular: "#ffffff", shininess: 90, transparent: true });
  const jelly = new THREE.Mesh(new THREE.BufferGeometry(), gel), at = new THREE.BufferAttribute(surface.position.slice(), 3);
  jelly.geometry.setAttribute("position", at); jelly.geometry.setIndex(new THREE.BufferAttribute(surface.index, 1));
  jelly.castShadow = true; jelly.frustumCulled = false; turn.add(jelly);

  const ends = body.edges, rest = new Float32Array(ends.length / 2);
  const wires = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false }));
  const line = new THREE.BufferAttribute(new Float32Array(ends.length * 3), 3), tint = new THREE.BufferAttribute(new Float32Array(ends.length * 3), 3);
  wires.geometry.setAttribute("position", line); wires.geometry.setAttribute("color", tint); wires.frustumCulled = false; turn.add(wires);
  const length = (p: ArrayLike<number>, e: number) => { const a = ends[e * 2] * 3, b = ends[e * 2 + 1] * 3; return Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]); };
  for (let e = 0; e < rest.length; e++) rest[e] = length(body.rest, e);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.07, 64), new THREE.MeshPhongMaterial({ color: "#fff", transparent: true, opacity: 0.4, depthWrite: false }));
  plate.visible = false; turn.add(plate);

  function redraw() {
    const { x } = body, p = at.array, l = line.array, c = tint.array;
    for (let v = 0; v < p.length / 3; v++) {
      let a = 0, b = 0, d = 0;
      for (let j = skin.start[v]; j < skin.start[v + 1]; j++) { const w = skin.weights[j], i = skin.ids[j] * 3; a += w * x[i]; b += w * x[i + 1]; d += w * x[i + 2]; }
      p[v * 3] = a; p[v * 3 + 1] = Math.max(b, 0); p[v * 3 + 2] = d;
    }
    for (let e = 0; e < rest.length; e++) {
      const s = Math.min(Math.abs(length(x, e) / rest[e] - 1) * 4, 1);
      for (let k = 0; k < 2; k++) {
        const i = ends[e * 2 + k] * 3, o = (e * 2 + k) * 3;
        for (let n = 0; n < 3; n++) l[o + n] = x[i + n];
        c[o] = CALM.r + (TENSE.r - CALM.r) * s; c[o + 1] = CALM.g + (TENSE.g - CALM.g) * s; c[o + 2] = CALM.b + (TENSE.b - CALM.b) * s;
      }
    }
    at.needsUpdate = line.needsUpdate = tint.needsUpdate = true;
    jelly.geometry.computeVertexNormals();
  }

  // Controls. The two sliders use the toy's own ranges.
  const firm = q<HTMLInputElement>("[data-firm]"), thick = q<HTMLInputElement>("[data-thick]");
  const tune = () => { body.stiffness = 45 * 20 ** +firm.value; body.viscosity = +thick.value; body.wake(); };
  firm.oninput = thick.oninput = tune;
  let press = -1, poke = -1, dirty = true;
  const show = (view: string) => {
    root.querySelectorAll<HTMLElement>("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    gel.opacity = view === "skin" ? 1 : 0.5; gel.colorWrite = gel.depthWrite = view === "skin"; if (view === "both") gel.colorWrite = true;
    wires.visible = view !== "skin"; dirty = true;
  };
  root.querySelectorAll<HTMLElement>("[data-view]").forEach(b => b.onclick = () => show(b.dataset.view!));
  const letGo = () => { body.grab = null; hold = null; poke = -1; };
  const acts: Record<string, () => void> = {
    drop() { letGo(); press = -1; body.plate = Infinity; plate.visible = false; body.reset(1.1); },
    squash() { letGo(); press = 0; body.wake(); },
    poke() { letGo(); if (press >= 0) return; body.startGrab(0.15, tall, 0.1); poke = 0; },
  };
  root.querySelectorAll<HTMLElement>("[data-do]").forEach(b => b.onclick = acts[b.dataset.do!]);

  // Press or pull the jelly itself; drag beside it to turn it.
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let hold: { base: THREE.Vector3; from: THREE.Vector3; push: THREE.Vector3; pull: THREE.Vector3; age: number } | null = null, spin: number | null = null;
  const aim = (x: number, y: number) => { const r = canvas.getBoundingClientRect(); mouse.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(mouse, camera); };
  const hits = (x: number, y: number) => { aim(x, y); jelly.geometry.computeBoundingSphere(); return ray.intersectObject(jelly)[0]; };
  canvas.addEventListener("touchstart", e => { const t = e.touches[0]; if (e.touches.length === 1 && hits(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button) return;
    const hit = hits(e.clientX, e.clientY);
    if (!hit) { spin = e.clientX; if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId); return; }
    if (press >= 0) return;
    letGo(); canvas.setPointerCapture(e.pointerId);
    const v = hit.face!.a * 3, r = surface.position;
    const base = new THREE.Vector3(...body.startGrab(r[v], r[v + 1], r[v + 2]) as [number, number, number]);
    const local = (d: THREE.Vector3) => d.applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn.rotation.y);
    hold = { base, from: hit.point.clone(), push: local(ray.ray.direction.clone()).addScaledVector(hit.face!.normal, -1).normalize(), pull: new THREE.Vector3(), age: 0 };
  };
  canvas.onpointermove = e => {
    if (spin !== null) { turn.rotation.y += (e.clientX - spin) * 0.008; spin = e.clientX; dirty = true; }
    if (!hold) return;
    aim(e.clientX, e.clientY);
    const face = camera.getWorldDirection(new THREE.Vector3()), { origin, direction } = ray.ray;
    hold.pull.copy(origin).addScaledVector(direction, hold.from.clone().sub(origin).dot(face) / direction.dot(face)).sub(hold.from).applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn.rotation.y);
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { spin = null; if (hold) letGo(); };

  const goal = new THREE.Vector3();
  function act(dt: number) {
    if (hold) {
      hold.age += dt;
      const depth = 0.52 * (1 - Math.exp(-hold.age * 22)) * (1 - Math.min(hold.pull.length() / 0.45, 1));
      goal.copy(hold.base).add(hold.pull).addScaledVector(hold.push, depth);
      const out = Math.hypot(goal.x, goal.z); if (out > 1.8) { goal.x *= 1.8 / out; goal.z *= 1.8 / out; }
      goal.y = Math.min(Math.max(goal.y, 0.1), 2.4);
      const t = body.grab!.target, k = 1 - Math.exp(-dt * 26);
      t[0] += (goal.x - t[0]) * k; t[1] += (goal.y - t[1]) * k; t[2] += (goal.z - t[2]) * k;
    }
    if (poke >= 0) { poke += dt; body.grab!.target[1] -= dt * 3.4 * Number(poke < 0.16); if (poke > 0.3) letGo(); }
    if (press >= 0) {
      press += dt;
      const from = tall + 0.25, to = tall * 0.42;
      body.plate = press < 0.6 ? from + (to - from) * ease(press / 0.6) : press < 1.4 ? to : to + (from + 0.7 - to) * ease((press - 1.4) / 0.55);
      plate.visible = true; plate.position.y = body.plate + 0.035;
      if (press > 1.95) { press = -1; body.plate = Infinity; plate.visible = false; dirty = true; }
    }
  }

  const fit = new ResizeObserver(() => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 1.3 ? 27 : 22; camera.updateProjectionMatrix(); dirty = true;
  });
  const high = q("[data-height]"), volume = q("[data-volume]");
  let over = false, frame = 0, last = 0, owed = 0, count = 0;
  function tick(now: number) {
    if (over) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    if (body.asleep && !hold && press < 0 && poke < 0) { if (dirty) { dirty = false; gl.render(scene, camera); } return; }
    act(dt);
    for (owed += dt; owed >= SUBSTEP; owed -= SUBSTEP) body.step();
    redraw(); gl.render(scene, camera); dirty = false;
    if (!(count++ % 6)) { high.textContent = `${Math.round(top() / tall * 100)}%`; volume.textContent = `${Math.round(body.volume() / full * 100)}%`; }
  }
  const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (!over && e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); } });

  tune(); show("both"); if (!calm) body.reset(1.1);
  redraw(); gl.render(scene, camera); box.append(canvas); const still = q("img"); still.style.visibility = "hidden"; q(".panel").hidden = false; fit.observe(box); seen.observe(box);
  const stop = () => { over = true; cancelAnimationFrame(frame); seen.disconnect(); fit.disconnect(); gl.dispose(); };
  canvas.addEventListener("webglcontextlost", () => { if (over) return; stop(); canvas.remove(); still.style.visibility = ""; q(".panel").hidden = true; });   // back to the picture
  return () => { if (!over) { stop(); gl.forceContextLoss(); } };
}
