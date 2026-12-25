"""Rebuilds src/data/worlds.json and public/media/worlds from the senior project. Run it with that project's own Python, which has OpenCV:
<project>/.venv/Scripts/python.exe -X utf8 scripts/export-worlds.py <project>
The masks come from the project's own analyzer. Stops if its measurements differ from the ones each world was built with."""
import json, sys
from pathlib import Path
import cv2, numpy as np

sip = Path(sys.argv[1]); sys.path.insert(0, str(sip / "photo_analyzer")); import analyze as A
root = Path(__file__).resolve().parent.parent; out = root / "public/media/worlds"; out.mkdir(parents=True, exist_ok=True)
RUNS = {  # the last run of December 8, 2026 for each photograph, all from the same camera
    "fall": ("A river in fall", "fall_season_forest_and_river_121705_20261208-122631"), "creek": ("A forest creek", "forest_and_creek_950941_20261208-121426"),
    "trail": ("A forest trail", "forest_trail_498610_20261208-120808"), "plains": ("A grassy valley", "mountains_river_and_grassy_plains_1898_20261208-120902"),
    "mountains": ("A mountain meadow", "river_grass_forest_and_mountains_44345_20261208-121011"), "mist": ("A misty field", "tall_grass_with_trees_and_mist_496339_20261208-121141"),
    "boardwalk": ("A jungle boardwalk", "woodplank_path_and_overgrown_forest_793510_20261208-121700") }
BEFORE, AFTER = "mountains_river_and_grassy_plains_1898_20261208-005709", "mountains_river_and_grassy_plains_1898_20261208-005727"

def save(name, image, size, quality=80):
    s = min(1, size / max(image.shape[:2])); image = cv2.resize(image, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    ok, data = cv2.imencode(".webp", image, [cv2.IMWRITE_WEBP_QUALITY, quality]); assert ok; (out / f"{name}.webp").write_bytes(data.tobytes())
trees = lambda run: sum(n for mesh, n in run["pcg"][0]["instances_by_mesh"].items() if "Tree_" in mesh)
load = lambda name: json.loads((sip / f"Saved/PhotographRuns/{name}.json").read_text(encoding="utf-8"))
pct = lambda v: f"{100 * max(v, 0):.0f}%"

def masks(im):
    small = A.resize_for_edge_analysis(im); gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY); green, autumn = A.create_vegetation_mask(im), A.create_autumn_foliage_mask(im)
    sky = np.zeros(gray.shape, bool); top = A.create_sky_mask(im); sky[:top.shape[0]] = top
    g = gray.astype(np.float32); gx, gy = (np.abs(cv2.Sobel(g, cv2.CV_32F, *d, ksize=3)) for d in ((1, 0), (0, 1)))
    upright = (gx > A.VERTICAL_EDGE_DOMINANCE * gy) & (gx > A.VERTICAL_EDGE_MINIMUM_STRENGTH)
    dark = A.create_dark_channel(im).copy(); dark[:dark.shape[0] // 3] = 0
    return {"plants": green | autumn, "upright": upright, "sky": sky, "autumn": autumn, "warm": (gray >= np.median(gray)) & ~green, "haze": np.clip(dark * 2, 0, 1), "detail": A.create_edge_map(im) > 0}

worlds = []
for id, (name, file) in RUNS.items():
    run = load(file); m, x, p = run["metrics"], run["mapped"], run["pcg"][0]; path = sip / "photo_analyzer/sample photographs" / run["source_image"]
    now = A.analyze_image(path); assert all(np.allclose(now[k], v, atol=2e-6) for k, v in m.items()), f"{id}: measurements changed"
    im = A.load_image(path); shown = masks(im)
    assert abs(shown["upright"].mean() - m["vertical_structure"]) < 1e-5 and abs(shown["detail"].mean() - m["edge_density"]) < 1e-5 and abs(shown["autumn"].mean() - m["autumn_foliage_fraction"]) < 1e-5
    assert abs(shown["sky"].sum() / A.create_sky_mask(im).size - m["sky_fraction"]) < 1e-5
    save(f"{id}-photo", im, 900); save(id, cv2.imread(str(sip / f"Saved/PhotographRuns/{file}.png")), 1500, 78)
    for k, mask in shown.items():
        a = (mask * 255).astype(np.uint8); save(f"{id}-{k}", np.dstack([np.zeros_like(a)] * 3 + [a]), 560, 60)
    worlds.append({"id": id, "name": name, "size": [im.shape[1], im.shape[0]], "seed": m["seed"], "trees": trees(run), "values": {
        "plants": [pct(m["vegetation_fraction"] + m["autumn_foliage_fraction"]), pct(p["shrub_density"])], "upright": [pct(m["vertical_structure"]), f"{trees(run)}"],
        "sky": [pct(m["sky_fraction"]), pct(p["clearing_amount"])], "autumn": [pct(m["autumn_foliage_fraction"]), pct(x["autumn"])],
        "bright": [pct(m["luminance"]), f"{x['solar_elevation_degrees']:.0f}°"], "warm": [pct(m["warmth"]), f"{x['light_temperature_kelvin']:,.0f} K"],
        "haze": [pct(m["haze"]), pct((x["fog_density"] - .02) / .28)], "detail": [pct(m["edge_density"]), pct((x["terrain_persistence"] - .3) / .35)] }})
    print(name, worlds[-1]["values"], "mountains", round(x["backdrop_mountain_height_cm"] / 100), "m")
print("grassy valley, before and after the fix:", trees(load(BEFORE)), "to", trees(load(AFTER)), "trees")
for n, f in (("plains-before", BEFORE), ("plains-after", AFTER)): save(n, cv2.imread(str(sip / f"Saved/PhotographRuns/{f}.png")), 1100, 78)
(root / "src/data/worlds.json").write_text(json.dumps(worlds, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
