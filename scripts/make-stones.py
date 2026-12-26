"""Sculpts the garden's stones in fine detail, then bakes that detail into a normal map and a color map on light shapes.
Run: blender -b --factory-startup -P scripts/make-stones.py -- <output folder>
Every stone in a stack is lowered until it touches the one below."""
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

OUT, COLS, ROWS, CELL = sys.argv[-1], 4, 3, 512
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
lin = lambda h: np.array([((c / 255 + .055) / 1.055) ** 2.4 for c in bytes.fromhex(h)])
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def sculpt(seed, size, cuts=11, flat=False, moss=.0, fine=6, tone=0.):
    """One stone, as corners, faces and colors. `size`: half width, depth and height."""
    rnd = random.Random(seed); off = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=fine, radius=1); o = bpy.context.object; m = o.data
    faces = [tuple(p.vertices) for p in m.polygons]; v = np.array([p.co[:] for p in m.vertices]); bpy.data.objects.remove(o)
    fr = lambda q, s, oct=4: noise.fractal(q * s + off, .9, 2.1, oct)
    v *= (1 + .16 * np.array([fr(Vector(p), .9, 3) for p in v]))[:, None]
    planes = [(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.5, .9))).normalized(), rnd.uniform(.62, .86)) for _ in range(cuts)]
    if flat: planes = [(n, rnd.uniform(.8, .93)) for n, _ in planes[:5]] + [(Vector((rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), s)).normalized(), .55) for s in (1, -1)]
    for n, at in planes:   # broken faces, with worn edges
        n = np.array(n); d = v @ n - at; over = .5 * (d + np.sqrt(d * d + .0022)); v -= n * (over * .94)[:, None]
    unit = v / np.linalg.norm(v, axis=1)[:, None]
    crack = np.array([1 - abs(fr(Vector(p), 1.7, 3)) * 2.6 for p in v]); crack = np.clip(crack, 0, 1) ** 9
    rough = np.array([fr(Vector(p), 5.5, 5) for p in v]); pits = np.array([noise.noise(Vector(p) * 21 + off) for p in v])
    layer = np.array([fr(Vector((p[0] * .7, p[1] * .7, p[2] * 6.)), 1.1, 3) for p in v])
    v += unit * (rough * .030 + layer * .018 - crack * .035 + pits * .007)[:, None] * (.6 if flat else 1)
    v *= np.array(size)
    n = normals(v, faces); big = np.array([fr(Vector(p), 1.2 / max(size), 3) for p in v])
    c = lin("6f6a62") + (lin("a19a8c") - lin("6f6a62")) * smooth(big + layer * .5 + tone, -.45, .5)[:, None]
    c *= (1 + .32 * np.clip(rough, -.7, .7) + .12 * pits - .5 * crack)[:, None]
    lichen = smooth(np.array([fr(Vector(p), 3.4 / max(size), 4) for p in v]), .34, .42) * smooth(n[:, 2], -.2, .4); c += (lin("b9b79c") - c) * (lichen * .55)[:, None]
    if moss:
        k = smooth(n[:, 2] + .55 * big + .30 * rough + .10 * pits, 1.12 - moss * .62, 1.24 - moss * .62)
        green = lin("3f4a1c") + (lin("7d8536") - lin("3f4a1c")) * smooth(pits + rough, -.5, .6)[:, None]; c += (green - c) * k[:, None]; v += n * (k * (.016 + .012 * pits))[:, None]
    return v, faces, np.clip(c, 0, 1)


def normals(v, faces):
    f = np.array(faces); a = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n = np.zeros_like(v)
    for i in range(3): np.add.at(n, f[:, i], a)
    return n / np.linalg.norm(n, axis=1)[:, None]


def turned(s, a, x=0., y=0., z=0.):
    v, f, c = s; k = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); return v @ k.T + np.array([x, y, z]), f, c


def join(parts):
    v, f, c, n = [], [], [], 0
    for a, b, d in parts: v.append(a); f += [tuple(i + n for i in t) for t in b]; c.append(d); n += len(a)
    return np.vstack(v), f, np.vstack(c)


def stack(stones):
    """Lower each stone onto the ones below until it rests on them."""
    placed = [stones[0]]
    for v, f, c in stones[1:]:
        lv, lf, _ = join(placed); tree = BVHTree.FromPolygons([Vector(p) for p in lv], lf); lift = lv[:, 2].max() + 1 - v[:, 2].min(); v = v + np.array([0, 0, lift]); gap = []
        under = v[:, 2] < np.median(v[:, 2])
        for p in v[under][::5]:
            hit = tree.ray_cast(Vector(p), Vector((0, 0, -1)))
            if hit[0]: gap.append(p[2] - hit[0].z)
        gap = np.sort(gap); drop = np.percentile(gap, 4)   # a little into it, as heavy stones settle
        print("rests: touching share %.0f%%" % (100 * np.mean(gap < drop + .02))); placed.append((v - np.array([0, 0, drop]), f, c))
    return join(placed)


def ground(s, bury):
    v, f, c = s; return v - np.array([0, 0, v[:, 2].min() + bury]), f, c


R = lambda *a, **k: sculpt(*a, **k)
flats = lambda seed, sizes: stack([ground(R(seed, (sizes[0], sizes[0] * .84, sizes[0] * .5), flat=True, fine=6), .06)] + [turned(R(seed + 1 + i, (w, w * .82, w * h), flat=True, fine=5 if w < .2 else 6, tone=(-.25, .2, 0)[i % 3]), i * 1.9, (.05, -.04, .02)[i % 3] * w, (-.03, .04, 0)[i % 3] * w) for i, (w, h) in enumerate(sizes[1:])])
PIECES = {
    "boulder-a": lambda: ground(R(1, (1.1, .86, .78), moss=.9, tone=.1), .42),
    "boulder-b": lambda: ground(R(2, (.85, .74, 1.12), 13, moss=.55), .45),
    "boulder-c": lambda: ground(R(3, (1.3, .8, .56), moss=1.0, tone=-.1), .28),
    "boulder-d": lambda: ground(R(4, (.62, .56, 1.3), 14, moss=.3, tone=.15), .5),
    "boulder-e": lambda: ground(R(5, (1.2, .95, .5), 9, moss=.35, tone=.2), .22),
    "boulder-f": lambda: ground(R(6, (.95, .9, .88), 15, moss=.75), .4),
    "pair": lambda: join([ground(R(7, (.9, .72, .74), 12, moss=.6), .36), turned(ground(R(8, (.42, .36, .34), 9, moss=.2, fine=5), .14), .7, 1.12, .34)]),
    "pebbles": lambda: join([turned(ground(R(20 + i, (w, w * .8, w * .55), 6, fine=5, tone=(i % 3 - 1) * .25), w * .3), i * 2.1, x, y) for i, (w, x, y) in enumerate([(.34, 0, 0), (.22, .52, .12), (.16, .28, .42), (.12, -.38, .3), (.09, .74, -.12)])]),
    "stack-a": lambda: flats(31, [.44, (.34, .36), (.25, .4), (.17, .42)]),
    "stack-b": lambda: flats(41, [.5, (.4, .3), (.31, .34), (.22, .36), (.13, .5)]),
    "stack-c": lambda: flats(51, [.38, (.3, .5), (.18, .45)]),
    "slab": lambda: ground(R(9, (.8, .66, .26), 7, flat=True, moss=.5), .1),
}


def mesh(name, v, f, c=None):
    m = bpy.data.meshes.new(name); m.from_pydata(v.tolist(), [], f); m.update()
    if c is not None: a = m.color_attributes.new("tone", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.hstack([c, np.ones((len(c), 1))]).astype(np.float32).ravel())
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons)); o = bpy.data.objects.new(name, m); scene.collection.objects.link(o); return o


def only(*objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[-1]


scene.render.engine = "CYCLES"; scene.cycles.samples = 24; scene.cycles.use_denoising = False
world = bpy.data.worlds.new("w"); scene.world = world
imgs = {n: bpy.data.images.new(n, COLS * CELL, ROWS * CELL, float_buffer=True, is_data=n != "tone") for n in ("normal", "tone", "ao")}
hi_mat = bpy.data.materials.new("hi"); hi_mat.use_nodes = True; nt = hi_mat.node_tree; out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"); at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tone"; em = nt.nodes.new("ShaderNodeEmission"); nt.links.new(at.outputs["Color"], em.inputs["Color"]); nt.links.new(em.outputs[0], out.inputs["Surface"])
lo_mat = bpy.data.materials.new("stone"); lo_mat.use_nodes = True; slot = lo_mat.node_tree.nodes.new("ShaderNodeTexImage"); lo_mat.node_tree.nodes.active = slot
bpy.ops.mesh.primitive_plane_add(size=30); floor = bpy.context.object
lows = []
for i, (name, build) in enumerate(PIECES.items()):
    v, f, c = build(); hi = mesh(name + "-hi", v, f, c); hi.data.materials.append(hi_mat); lo = mesh(name, v, f); lo.data.materials.append(lo_mat); only(lo)
    d = lo.modifiers.new("d", "DECIMATE"); d.ratio = (1500 if "stack" in name or name in ("pair", "pebbles") else 1100) / len(f); bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=.012, correct_aspect=False); bpy.ops.object.mode_set(mode="OBJECT")
    uv = lo.data.uv_layers.active.data
    for l in uv: l.uv = ((i % COLS + .01 + l.uv[0] * .98) / COLS, (i // COLS + .01 + l.uv[1] * .98) / ROWS)
    for other in lows + [h for h in bpy.data.objects if h.name.endswith("-hi")]: other.hide_render = other is not hi and other is not lo
    for n, kind in (("normal", "NORMAL"), ("tone", "EMIT"), ("ao", "AO")):
        slot.image = imgs[n]; only(hi, lo); floor.hide_render = n != "ao"
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.035 if "stack" in name else .06, max_ray_distance=.16, margin=6, use_clear=False)
    lows.append(lo); print("baked", name, len(lo.data.polygons), "faces")
px = {n: np.array(im.pixels[:], dtype=np.float32).reshape(ROWS * CELL, COLS * CELL, 4) for n, im in imgs.items()}
tone = px["tone"][..., :3] * (.18 + .82 * np.clip(px["ao"][..., :1], 0, 1) ** 1.15)
srgb = np.where(tone <= .0031308, tone * 12.92, 1.055 * np.clip(tone, 1e-6, None) ** (1 / 2.4) - .055)
np.save(OUT + "/tone.npy", (np.clip(srgb, 0, 1) * 255).astype(np.uint8)[::-1]); np.save(OUT + "/normal.npy", (np.clip(px["normal"][..., :3], 0, 1) * 255).astype(np.uint8)[::-1])
only(*lows); bpy.ops.export_scene.gltf(filepath=OUT + "/stones.glb", use_selection=True, export_materials="NONE", export_texcoords=True, export_normals=True, export_yup=True)
