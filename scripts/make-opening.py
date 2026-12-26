"""Draws what the opening page needs: the name as Roman inscription capitals, cut with a chisel, with the light on the cuts baked in, and the mist around the edges.
Run: python scripts/make-opening.py   (needs numpy and Pillow). Writes public/textures/name.webp (one line) name-narrow.webp (two lines) and mist.webp.
Red: 1 inside a cut, .5 on the smooth band around it, 0 outside. Green: how much light falls there."""
import numpy as np
from PIL import Image

def blur(a, s):
    k = np.exp(-.5 * (np.arange(-int(3 * s + 1), int(3 * s + 1) + 1) / s) ** 2); k /= k.sum(); r = len(k) // 2; a = a.astype(np.float32)
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in (0, 1)], mode="edge"); a = sum(np.take(p, range(i, i + a.shape[ax]), axis=ax) * np.float32(w) for i, w in enumerate(k))
    return a
def edt(m, far=48):
    """Distance in pixels from inside `m` to its edge, exact up to `far`."""
    d = np.where(m, np.float32(far), 0)
    for i in range(1, d.shape[0]): d[i] = np.minimum(d[i], d[i - 1] + 1)
    for i in range(d.shape[0] - 2, -1, -1): d[i] = np.minimum(d[i], d[i + 1] + 1)
    q = d * d; o = q.copy()
    for k in range(1, far): o[:, k:] = np.minimum(o[:, k:], q[:, :-k] + k * k); o[:, :-k] = np.minimum(o[:, :-k], q[:, k:] + k * k)
    return np.minimum(np.sqrt(o), far)

S = 420   # pixels to the height of a capital
THICK, THIN = .066, .024   # half widths of the strokes

class Sheet:
    """A letter is a union of strokes on a grid where the baseline is y = 0 and a capital reaches y = 1."""
    def __init__(s, w, left=.2, below=.5, above=.2, reach=0):
        s.w, s.left = w, left
        ys, xs = np.mgrid[0:int((1 + below + above) * S), 0:int((w + 2 * left + reach) * S)]
        s.x, s.y = xs / S - left, 1 + above - ys / S; s.m = np.zeros(xs.shape, bool); s.inlay = np.zeros(xs.shape, bool)
    def stroke(s, xb, xt, hw, y0=0, y1=1, foot=(.085, .085), head=(.085, .085), waist=.1):
        """From the bottom to the top, slightly waisted, with bracketed serifs that reach out to the left and right."""
        u = np.clip((s.y - y0) / (y1 - y0), 0, 1); c = xb + (xt - xb) * u; w = hw * (1 - waist * np.sin(np.pi * u)); l, r = w.copy(), w.copy()
        for d, (a, b) in ((s.y - y0, foot), (y1 - s.y, head)):
            f = np.clip(1 - d / .1, 0, 1) ** 2.6; tip = np.clip(d / .012, .75, 1); l += a * f * tip; r += b * f * tip
        s.m |= (s.y >= y0) & (s.y <= y1) & (s.x > c - l) & (s.x < c + r)
    def arm(s, x0, x1, y, hh, up=0, down=0):
        """A thin horizontal that ends on the right in a beak."""
        f = np.clip(1 - (x1 - s.x) / .11, 0, 1) ** 1.8; lean = .03 * np.sign(s.y - y) * f
        s.m |= (s.x >= x0) & (s.x <= x1 + lean) & (s.y > y - hh - down * f) & (s.y < y + hh + up * f)
    def bowl(s, cx, cy, rx, ry, thick, thin, side=0):
        """A round stroke, heavier at the sides. `side`: 1 keeps only the right half."""
        o = ((s.x - cx) / rx) ** 2 + ((s.y - cy) / ry) ** 2 <= 1; t = -.13 if not side else 0; dx, dy = s.x - cx, s.y - cy
        a, b = dx * np.cos(t) - dy * np.sin(t), dx * np.sin(t) + dy * np.cos(t); i = (a / (rx - thick)) ** 2 + (b / (ry - thin)) ** 2 <= 1
        s.m |= o & ~i & ((s.x >= cx) if side else True)
    def ribbon(s, pts, widths):
        """A curved stroke through a Bezier's four points, its half width running through `widths`."""
        p = np.array(pts, float); ks = np.linspace(0, 1, 160); ws = np.interp(ks, np.linspace(0, 1, len(widths)), widths)
        for k, w in zip(ks, ws):
            q = (1 - k) ** 3 * p[0] + 3 * (1 - k) ** 2 * k * p[1] + 3 * (1 - k) * k * k * p[2] + k ** 3 * p[3]
            y0, y1 = [int(np.clip((s.y[0, 0] - v) * S, 0, s.m.shape[0])) for v in (q[1] + w, q[1] - w)]; x0, x1 = [int(np.clip((v - s.x[0, 0]) * S, 0, s.m.shape[1])) for v in (q[0] - w, q[0] + w)]
            y1 += 2; x1 += 2; s.m[y0:y1, x0:x1] |= (s.x[y0:y1, x0:x1] - q[0]) ** 2 + (s.y[y0:y1, x0:x1] - q[1]) ** 2 <= w * w
    def leaf(s, x, y, a, l, w):
        """A laurel leaf with its midrib left standing."""
        dx, dy = s.x - x, s.y - y; u = (dx * np.cos(a) + dy * np.sin(a)) / l; v = (-dx * np.sin(a) + dy * np.cos(a)) / w
        s.m |= (u > 0) & (u < 1) & (np.abs(v) < np.sin(np.pi * np.clip(u, 0, 1) ** .8) ** 1.1)
    def vein(s, x, y0, y1):
        """The inlaid line and lozenge that mark the two initials."""
        d = np.abs(s.x - x); m = (y0 + y1) / 2; s.inlay |= ((d < .0095) & (s.y > y0) & (s.y < y1) & (np.abs(s.y - m) > .085)) | (d * 1.7 + np.abs(s.y - m) < .055)

def Q(n):
    s = Sheet(1.0, .24, .62, reach=1.2); s.bowl(.5, .5, .5, .52, .135, .042)
    s.ribbon([(.44, .03), (.74, -.02), (1.02, -.4), (1.95, -.17)], [.03, .07, .072, .05, .026, .006]); s.vein(.066, .33, .67); s.vein(.934, .33, .67); return s
def U(n):
    s = Sheet(.8); s.stroke(.13, .13, THICK, .3, 1, (0, 0)); s.stroke(.69, .69, THIN + .008, .3, 1, (0, 0)); o = ((s.x - .393) / .329) ** 2 + ((s.y - .32) / .34) ** 2 <= 1; i = ((s.x - .427) / .231) ** 2 + ((s.y - .33) / .285) ** 2 <= 1; s.m |= o & ~i & (s.y < .32); return s
def E(n):
    s = Sheet(.56); s.stroke(.11, .11, THICK, 0, 1, (.085, .02), (.085, .02)); s.arm(.1, .55, .024, .024, .12, 0); s.arm(.1, .46, .52, .021, .06, .06); s.arm(.1, .52, .976, .024, 0, .11); return s
def N(n):
    s = Sheet(.88); s.stroke(.11, .11, THIN + .004); s.stroke(.77, .77, THIN + .004, 0, 1, (0, 0)); s.stroke(.76, .1, THICK * 1.08, -.02, 1, (0, 0), (.06, 0), 0); return s
def Tee(n):
    s = Sheet(.8); s.stroke(.4, .4, THICK, 0, 1, head=(.02, .02)); s.arm(.38, .79, .974, .026, 0, .12); x = s.x; s.x = .8 - x; s.arm(.38, .79, .974, .026, 0, .12); s.x = x; return s
def I(n): s = Sheet(.3); s.stroke(.15, .15, THICK); return s
def D(n):
    s = Sheet(.9); s.stroke(.12, .12, THICK, 0, 1, (.085, .02), (.085, .02)); s.bowl(.36, .5, .54, .5, .14, .04, 1); s.m |= (s.x > .12) & (s.x < .37) & (((s.y > 0) & (s.y < .042)) | ((s.y > .958) & (s.y < 1))); s.vein(.12, .2, .8); return s
def R(n):
    s = Sheet(.78); s.stroke(.12, .12, THICK, 0, 1, (.085, .085), (.085, .02)); s.bowl(.32, .74, .31, .26, .125, .036, 1); s.m |= (s.x > .12) & (s.x < .33) & (((s.y > .48) & (s.y < .517)) | ((s.y > .963) & (s.y < 1)))
    s.ribbon([(.3, .5), (.47, .3), (.57, .02), (.86, -.02)], [.045, .066, .066, .05, .012]); return s
def C(n):
    s = Sheet(.84); k = s.m.copy(); s.bowl(.5, .5, .5, .52, .132, .042); a = np.arctan2(s.y - .5, s.x - .5); s.m &= ~((s.x > .62) & (np.abs(a) < .74))
    for q in (1, -1): s.m |= (np.abs(s.x - .845 - .012 * q) < .016 + .02 * np.clip(1 - np.abs(s.y - .5 - q * .35) / .1, 0, 1)) & ((s.y - .5) * q > .235) & ((s.y - .5) * q < .4)
    return s
def K(n):
    s = Sheet(.8); s.stroke(.12, .12, THICK); s.stroke(.13, .64, THIN + .002, .42, 1, (0, 0), (.08, .06), 0); s.ribbon([(.27, .55), (.46, .3), (.58, .02), (.88, -.02)], [.03, .066, .066, .05, .012]); return s
def laurel(flip):
    s = Sheet(1.5, .1); p = [(.05, .32), (.5, .1), (1., .3), (1.42, .72)]; s.ribbon(p, [.007, .013, .016]); p = np.array(p)
    for i, k in enumerate(np.linspace(.04, .93, 9)):
        q = (1 - k) ** 3 * p[0] + 3 * (1 - k) ** 2 * k * p[1] + 3 * (1 - k) * k * k * p[2] + k ** 3 * p[3]; d = 3 * (1 - k) ** 2 * (p[1] - p[0]) + 6 * (1 - k) * k * (p[2] - p[1]) + 3 * k * k * (p[3] - p[2]); a = np.arctan2(d[1], d[0]); l = .3 - .1 * abs(k - .45)
        for z in (.62, -.62): s.leaf(q[0], q[1], a + np.pi + z * -1, l * .92, .048)
        if i % 3 == 1: s.ribbon([q, q + [0, .05], q + [.02, .1], q + [.02, .13]], [.005, .005]); s.ribbon([q + [.02, .15]] * 4, [.03, .03])
    if flip: s.m = s.m[:, ::-1]
    return s

GLYPHS = dict(Q=Q, U=U, E=E, N=N, T=Tee, I=I, D=D, R=R, C=C, K=K)
KERN = {"QU": -.02, "RU": -.05, "KE": -.05, "RK": 0, "CK": .0, "DR": .0, "TI": -.03, "NT": -.03}

def line(word, laurels=False):
    """Places letters with an even gap, the initials larger, and returns the union as one picture."""
    parts, x = [], 0
    if laurels: x = 1.62
    for w, one in enumerate(word.split()):
        if w: x += .42
        for i, ch in enumerate(one): g = GLYPHS[ch](0); k = 1.24 if i == 0 else 1; parts.append((g, x, k)); x += g.w * k + .085 + KERN.get(one[i:i + 2], 0)
    if laurels: x += 1.62
    pad = .3; W, H = int((x + 2 * pad) * S), int(2.1 * S); m, v = np.zeros((H, W), bool), np.zeros((H, W), bool); base = int(1.5 * S)
    for g, gx, k in parts:
        for src, dst in ((g.m, m), (g.inlay, v)):
            a = src if k == 1 else np.asarray(Image.fromarray(src).resize((int(src.shape[1] * k), int(src.shape[0] * k)))); left = int((gx + pad - g.left * k) * S); top = base - int((1 + .2) * k * S)
            y0, x0 = max(0, top), max(0, left); a = a[y0 - top:, x0 - left:][:H - y0, :W - x0]; dst[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] |= a
    if laurels:   # one sprig on each side, the same distance from the letters
        a = laurel(True).m; a = a[:, np.where(a.any(0))[0][0]:np.where(a.any(0))[0][-1] + 1]; w = a.shape[1]; c = np.where(m.any(0))[0]; top, gap = base - int(1.2 * S), int(.1 * S)
        for left, one in ((c[0] - gap - w, a), (c[-1] + 1 + gap, a[:, ::-1])): m[top:top + a.shape[0], left:left + w] |= one[:H - top]
    return m, v

def bake(m, v, width, name, sprigs=False):
    m = blur(m.astype(np.float32), 2.2) > .5; cut = m & ~v; d = edt(cut) / S; out = edt(~m) / S
    rng = np.random.default_rng(4); noise = lambda s: (lambda n: n / n.std())(blur(rng.standard_normal(m.shape).astype(np.float32), s))
    depth = blur(-np.minimum(d, .062) * 1.0, 1.3) + noise(5) * .00035 + noise(16) * .0008      # the two sides of a cut meet in a sharp line; a hand never cuts quite evenly
    lip = .017 * np.exp(-((out - .03) / .014) ** 2) * (out > 0)                                    # a soft raised lip follows every letter
    h = np.where(cut, depth, blur(lip, 1.5) + noise(3) * .00022); gy, gx = np.gradient(blur(h, .8), 1 / S)
    l = np.array([-.52, -.55, .66]); l /= np.linalg.norm(l); n = 1 / np.sqrt(1 + (gx * 1.15) ** 2 + (gy * 1.15) ** 2); lit = (-gx * 1.15 * l[0] - gy * 1.15 * l[1] + l[2]) * n   # light from the upper left, as on the sand
    shade = cut & ~np.roll(np.roll(cut, 15, 0), 14, 1); soft = blur(shade.astype(np.float32), 7) * cut       # the upper edge shades the cut
    g = np.where(cut, np.clip(lit, 0, 1) * .8 * (1 - .55 * soft) * (1 - 2.2 * np.minimum(d, .06)), .5 + (lit - l[2]) * .9)
    g = np.where(v & m, .92, g); band = np.clip(1 - (out - .04) / .04, 0, 1); r = np.where(m, np.where(cut, 1, .5), .5 * band * band * (3 - 2 * band))
    if sprigs:   # the light too is mirrored, so the two match exactly
        c = np.where(m.any(0))[0]; n = int(1.45 * S)
        for z in (r, g): z[:, c[-1] + 41 - n:c[-1] + 41] = z[:, c[0] - 40:c[0] - 40 + n][:, ::-1]
    rows, cols = np.where(r.max(1) > .02)[0], np.where(r.max(0) > .02)[0]; box = np.s_[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    rgb = (np.dstack([r, np.clip(g, 0, 1), np.clip(g, 0, 1)])[box] * 255).astype(np.uint8); im = Image.fromarray(rgb); im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS); im.save(f"public/textures/{name}.webp", quality=82, method=6); print(name, im.size)

bake(*line("QUENTIN DRUCKER", True), 2048, "name", True)
a, b = line("QUENTIN"), line("DRUCKER"); W = max(a[0].shape[1], b[0].shape[1]); drop = int(1.62 * S)
def stack(p, q): o = np.zeros((p.shape[0] + drop, W), bool); o[:p.shape[0], (W - p.shape[1]) // 2:][:, :p.shape[1]] |= p; o[drop:, (W - q.shape[1]) // 2:][:, :q.shape[1]] |= q; return o
bake(stack(a[0], b[0]), stack(a[1], b[1]), 1280, "name-narrow")

def mist(W=768, H=432):
    """Banks of mist along the top and down the sides, thinning toward the middle and gone at the bottom, where the text is."""
    rng = np.random.default_rng(11); octave = lambda s: (lambda n: n / np.abs(n).max())(blur(rng.standard_normal((H + 200, W + 200)), s)[100:-100, 100:-100])
    n = octave(46) * .55 + octave(22) * .3 + octave(10) * .14 + octave(4) * .05; y, x = np.mgrid[0:H, 0:W]; y = y / H; side = np.abs(x / W * 2 - 1)
    edge = np.maximum(1.06 - y / .3, (side - .72) / .24 * np.clip((.8 - y) / .3, 0, 1)); a = np.clip((edge + n * 1.1) / 1.05, 0, 1) * np.clip((.8 - y) / .25, 0, 1); a = a * a * (3 - 2 * a)
    lit = np.clip(.62 + n * .9 - np.gradient(blur(n, 5), axis=0) * 26, 0, 1)[..., None]; rgb = np.array([196, 138, 66]) * (1 - lit) + np.array([252, 233, 190]) * lit
    Image.fromarray(np.dstack([rgb, a * 235]).astype(np.uint8), "RGBA").save("public/textures/mist.webp", quality=70, method=6)
mist()
