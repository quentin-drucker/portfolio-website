"""Redraws the toy's satellite map (NASA Blue Marble) with Madrid and its antipode in New Zealand as the poles, because the gallery globe turns on the shaft between them.

  python scripts/turn-globe.py <path to window-through-the-earth>      needs numpy and Pillow
"""
import sys

import numpy as np
from PIL import Image

src = np.asarray(Image.open(sys.argv[1] + "/public/earth/day.webp").convert("RGB")) / 255
h, w = src.shape[:2]
W, H, S, rad = 1024, 512, 2, np.pi / 180
vec = lambda lat, lon: np.array([np.cos(lat) * np.cos(lon), np.sin(lat), -np.cos(lat) * np.sin(lon)])
lat, lon = 40.4 * rad, -3.7 * rad
top, south, east = vec(lat, lon), vec(lat - np.pi / 2, lon), vec(0, lon + np.pi / 2)
toward = lambda a: np.cos(a + 25 * rad) * south + np.sin(a + 25 * rad) * east   # 25 degrees brings Africa beside the cut
x, z = toward(0), -toward(np.pi / 2)
assert np.allclose(np.cross(x, top), z), "the map would come out mirrored"
a, b = ((np.arange(W * S) + .5) / (W * S) - .5) * 2 * np.pi, (.5 - (np.arange(H * S)[:, None] + .5) / (H * S)) * np.pi
p = x * (np.cos(b) * np.cos(a))[..., None] + top * (np.sin(b) * np.ones_like(a))[..., None] - z * (np.cos(b) * np.sin(a))[..., None]
u, v = np.arctan2(-p[..., 2], p[..., 0]) / (2 * np.pi) + .5, .5 - np.arcsin(np.clip(p[..., 1], -1, 1)) / np.pi
out = src[np.clip((v * h).astype(int), 0, h - 1), (u * w).astype(int) % w].reshape(H, S, W, S, 3).mean((1, 3))
Image.fromarray((np.clip(out ** .82 * 1.3, 0, 1) * 255).astype("uint8")).save("src/assets/toys/earth-through-spain.webp", quality=74, method=6)
