"""Blurs the visitors behind the elephant in elephant-trunk the way a wide aperture would. Needs opencv-python and numpy.
python scripts/blur-elephant-crowd.py <the edited IMG_3581.jpg>"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageCms, ImageOps
import io

W, H, S = 1333, 2000, 2          # traced at the site's size, worked at twice that
image = ImageOps.exif_transpose(Image.open(sys.argv[1]))
if image.info.get("icc_profile"):
    image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(io.BytesIO(image.info["icc_profile"])), ImageCms.createProfile("sRGB"), outputMode="RGB")
rgb = np.asarray(image.convert("RGB").resize((W * S, H * S), Image.Resampling.LANCZOS))

# Rough outline by hand; GrabCut finds the exact edge near it.
c = lambda *p: [(400 + x / 2, 440 + y / 2) for x, y in p]
body = c((600, 930), (505, 880), (500, 780), (498, 650), (520, 480), (560, 350), (640, 250), (700, 187), (750, 146), (810, 105), (880, 78), (950, 60), (1010, 51), (1120, 60), (1250, 100), (1370, 180), (1470, 290), (1545, 400), (1600, 530), (1660, 660), (1710, 780), (1780, 890), (1880, 945),
         (1880, 1058), (1780, 1040), (1680, 985), (1600, 900), (1530, 790), (1480, 680), (1430, 560), (1370, 450), (1290, 370), (1200, 310), (1110, 290), (1020, 295), (940, 330), (885, 380), (860, 450), (855, 540), (905, 620), (960, 670), (1080, 710), (1200, 760), (1330, 820), (1440, 890), (1520, 960), (1590, 1015), (1700, 1050), (1800, 1090), (1880, 1150)) \
     + [(1340, 2000), (0, 2000), (0, 1640), (200, 1570), (600, 1640), (850, 1600), (920, 1560), (910, 1490), (880, 1440), (760, 1410), (700, 1370), (650, 1310), (620, 1260), (560, 1235), (520, 1195), (520, 1180), (580, 1170), (610, 1130), (640, 1122), (690, 1135), (750, 1135), (775, 1110), (780, 1080), (745, 1030), (700, 990), (688, 958)]
tusks = [c((620, 930), (592, 1037), (520, 1008), (440, 963), (340, 896), (230, 806), (140, 708), (85, 640), (54, 588), (60, 562), (95, 562), (150, 606), (215, 678), (300, 750), (400, 823), (520, 885)),
         c((165, 550), (195, 530), (235, 545), (320, 650), (430, 745), (515, 805), (515, 880), (485, 865), (380, 790), (280, 700), (200, 610))]
rough = np.zeros((H * S, W * S), np.uint8)
for shape in [body, *tusks]: cv2.fillPoly(rough, [np.round(np.array(shape) * S).astype(np.int32)], 1)
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
inner, outer = cv2.erode(rough, disc(4 * S), borderValue=1), cv2.dilate(rough, disc(8 * S))
thin = np.zeros_like(rough); [cv2.fillPoly(thin, [np.round(np.array(t) * S).astype(np.int32)], 1) for t in tusks]; inner |= cv2.erode(thin, disc(3 * S))
label = np.where(inner, cv2.GC_FGD, np.where(outer == 0, cv2.GC_BGD, np.where(rough, cv2.GC_PR_FGD, cv2.GC_PR_BGD))).astype(np.uint8)
top = slice(420 * S, 1320 * S); part = label[top].copy()
cv2.grabCut(cv2.cvtColor(rgb[top], cv2.COLOR_RGB2BGR), part, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
cut = rough.copy(); cut[top] = (part == cv2.GC_FGD) | (part == cv2.GC_PR_FGD)
cut = cv2.morphologyEx(cut, cv2.MORPH_OPEN, disc(2 * S)); cut = cv2.morphologyEx(cut, cv2.MORPH_CLOSE, disc(3 * S))
n, lab, stat, _ = cv2.connectedComponentsWithStats(cut); cut = (lab == 1 + stat[1:, 4].argmax()).astype(np.uint8)
matte = cv2.GaussianBlur(cv2.GaussianBlur(cut.astype(np.float32), (0, 0), 3) .__gt__(.5).astype(np.float32), (0, 0), 1.6)

# Work in linear light, so bright spots spread as they do in a lens. The elephant's own color never leaks into the background.
light = (rgb / 255.).astype(np.float32); light = np.where(light <= .04045, light / 12.92, ((light + .055) / 1.055) ** 2.4).astype(np.float32)
clear = 1 - cv2.dilate(cut, disc(3 * S)).astype(np.float32)
R = 19 * S
y = np.arange(H * S) / S
amount = np.interp(y, [0, 640, 800, 980, 1130, 1290], [1, 1, .72, .55, .22, 0])   # far crowd, reeds, then ground up to the elephant
steps = [0, .08, .17, .28, .42, .58, .78, 1]
def lens(r):
    if r < 1: return light
    a = np.arange(-int(r) - 1, int(r) + 2); d = np.hypot(*np.meshgrid(a, a)); k = np.clip(r + .5 - d, 0, 1) * (1 + .25 * (d / r) ** 2); k = (k / k.sum()).astype(np.float32)
    w = cv2.filter2D(clear, -1, k, borderType=cv2.BORDER_REFLECT); v = cv2.filter2D(light * clear[..., None], -1, k, borderType=cv2.BORDER_REFLECT)
    return np.where(w[..., None] > .004, v / np.maximum(w, .004)[..., None], cv2.GaussianBlur(light, (0, 0), 3))
layers = [lens(s * R) for s in steps]; back = np.zeros_like(light)
for i in range(len(steps)):
    share = np.interp(amount, steps, np.eye(len(steps))[i])
    back += layers[i] * share[:, None, None].astype(np.float32)
out = back * (1 - matte[..., None]) + light * matte[..., None]
out = np.where(out <= .0031308, out * 12.92, 1.055 * np.maximum(out, 0) ** (1 / 2.4) - .055)
out = np.clip(out * 255 + np.random.default_rng(1).normal(0, 1.1, out.shape[:2])[..., None] * (1 - matte[..., None]), 0, 255).round().astype(np.uint8)   # a little grain, so the blur does not look plastic
to = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "src/assets/photographs/elephant-trunk.webp"
Image.fromarray(out).resize((W, H), Image.Resampling.LANCZOS).save(to, quality=82, method=5)
if len(sys.argv) > 3: Image.fromarray((matte * 255).astype(np.uint8)).resize((W, H)).save(sys.argv[3])
