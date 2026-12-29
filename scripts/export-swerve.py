"""Turn the CARLA project's held-out evaluation logs into the data behind the Reinforcement Learning for Hazard Avoidance page.

Usage: python scripts/export-swerve.py "C:/path/to/Carla Project"
Writes src/data/swerve.json (every outcome) and public/data/swerve/<n>.json (motion, one file per encounter).
Stops if the outcomes do not reproduce the paper's table.
"""
import csv, json, math, re, sys
import numpy as np
from pathlib import Path

root = Path(sys.argv[1]) / "artifacts/runs/circuit"
site = Path(__file__).resolve().parent.parent
SCALE, REACH = 12.0, 1.082 + float(sys.argv[2] if len(sys.argv) > 2 else 0.3)   # policy inputs: lateral scale, car half width + side margin
SETS = {"short": ("w12_heldout", ["brake", "rule", *[f"s{i}" for i in range(1, 8)]], 5.0),
        "long": ("w13_longer_warning", ["brake", "rule", "s1", "s2", "s3"], 7.0)}
PAPER = {"short": {"brake": (6, 87), "rule": (33, 87), "s1": (35, 87), "s2": (28, 87), "s3": (30, 87), "s4": (27, 87), "s5": (21, 87), "s6": (26, 87), "s7": (23, 86)},
         "long": {"brake": (86, 87), "rule": (79, 87), "s1": (86, 87), "s2": (86, 87), "s3": (85, 87)}}
rows = lambda p: list(csv.DictReader(open(p, newline="", encoding="utf-8")))
key = lambda r: (r["town"], int(r["plan"]), int(r["hazard"]))


def run_dir(folder, town, plan, driver):
    """The log's run; a rerun replaces it when it reached more encounters (same rule as the paper's analysis)."""
    best = None
    for suffix in ("", "_rerun"):
        log = root / folder / f"real_{town}_p{plan}_{driver}{suffix}.log"
        if not log.exists(): continue
        text = log.read_text(errors="replace")
        found, done = re.findall(r"evidence: .*[\\/](\S+)", text), re.findall(r"SUMMARY: (\d+)/", text)
        if found and done and (best is None or int(done[-1]) > best[0]): best = (int(done[-1]), root / found[-1])
    return best[1]


def motion(folder, k, driver, seconds):
    hz = run_dir(folder, k[0], k[1], driver) / f"hz_{k[2]:02d}"
    m, t0 = json.loads((hz / "metrics.json").read_text()), None
    t0 = m["onset_time_s"]
    track = [r for r in rows(hz / "trace.csv") if -0.011 <= float(r["sim_time_s"]) - t0 <= seconds + 0.011]
    a = track[0]; x0, y0, yaw0 = float(a["pos_x_m"]), float(a["pos_y_m"]), math.radians(float(a["yaw_deg"]))
    lat0, c, s = float(a["route_lateral_m"]), math.cos(yaw0), math.sin(yaw0)
    local = lambda x, y: ((x - x0) * c + (y - y0) * s, -(x - x0) * s + (y - y0) * c + lat0)   # forward, right
    frames, bend = [], []
    for r in track[::5]:                                   # 50 Hz to 10 Hz
        f, l = local(float(r["pos_x_m"]), float(r["pos_y_m"])); pf, pl = local(float(r["pedestrian_x_m"]), float(r["pedestrian_y_m"]))
        yaw = (float(r["yaw_deg"]) - math.degrees(yaw0) + 180) % 360 - 180
        if f > pf + 14: break                              # well past: the straight local frame stops being meaningful on curves
        if r["route_lateral_m"]: bend.append((f, l - float(r["route_lateral_m"])))
        frames.append([f, l, yaw, pf, pl])
    ticks = [t for t in rows(hz / "policy_ticks.csv") if 0 <= float(t["sim_time_s"]) - t0 <= 6 and t["passage_left_edge_norm"]]
    edges = [min(float(t["passage_left_edge_norm"]) for t in ticks) * SCALE - REACH, max(float(t["passage_right_edge_norm"]) for t in ticks) * SCALE + REACH] if ticks else None
    return {"frames": frames, "hit": m["first_contact_time_s"], "off": m.get("first_drivable_violation_time_s")}, edges, bend


out, matrix, keys, worst = {}, {}, None, []
for name, (folder, drivers, seconds) in SETS.items():
    table = {}
    for r in rows(root / folder / "final_encounters.csv"):
        if r["car"] == "real": table[(key(r), r["driver"])] = r
    if keys is None: keys = sorted({k for k, d in table}, key=lambda k: (float(table[(k, "brake")]["ttc_s"]), k))
    assert len(keys) == 87
    for d in drivers:
        got = [table[(k, d)]["ego_safe_success"] == "True" for k in keys if (k, d) in table]
        assert (sum(got), len(got)) == PAPER[name][d], (name, d, sum(got), len(got))
    # per cell: 1 safe, 0 touched the pedestrian, 2 left the road without touching them, null not reached
    code = lambda r: None if r is None else 1 if r["ego_safe_success"] == "True" else 0 if r["contact_speed_mps"] else 2
    matrix[name] = {"warning": [float(table[(k, "brake")]["ttc_s"]) for k in keys], "drivers": {d: [code(table.get((k, d))) for k in keys] for d in drivers}}
    for i, k in enumerate(keys):
        e = out.setdefault(i, {}); e[name] = {"drivers": {}}; edges, bends = [], []
        for d in drivers:
            r = table.get((k, d))
            if r is None: continue
            mv, ed, bend = motion(folder, k, d, seconds); bends += bend; mv["t"] = [mv.pop("hit"), mv.pop("off")]
            mv["mph"] = round(float(r["contact_speed_mps"]) * 2.23694) if r["contact_speed_mps"] else None
            mv["clear"] = round(float(r["min_clearance_m"]), 1)
            e[name]["drivers"][d] = mv
            if ed: edges.append(ed)
        # Straighten the road: fit how the route bends away from the onset heading, and take that out of everything.
        f, off = np.array(bends).T; A = np.stack([f, f ** 2, f ** 3], 1); a, b, c = np.linalg.lstsq(A, off, rcond=None)[0]
        worst.append((round(float(np.abs(A @ (a, b, c) - off).max()), 2), name, i + 1, k))
        at, slope = lambda x: a * x + b * x * x + c * x ** 3, lambda x: math.degrees(math.atan(a + 2 * b * x + 3 * c * x * x))
        for mv in e[name]["drivers"].values(): mv["frames"] = [[round(x * 100), round((l - at(x)) * 100), round(y - slope(x)), round(px * 100), round((pl - at(px)) * 100)] for x, l, y, px, pl in mv["frames"]]
        e[name]["road"] = [round(min(x[0] for x in edges), 1), round(max(x[1] for x in edges), 1)]
walker = {(k): r["walker"] for (k, d), r in table.items()}
(site / "src/data/swerve.json").write_text(json.dumps({"encounters": [{"town": k[0], "walker": walker[k]} for k in keys], **matrix}, separators=(",", ":")))
for i, e in out.items(): (site / f"public/data/swerve/{i + 1}.json").write_text(json.dumps(e, separators=(",", ":")))
print("Matches the paper. Largest leftover error against the recorded route offset (m):", sorted(worst)[-4:], "median", sorted(w[0] for w in worst)[len(worst) // 2])
big = [w for w in worst if w[0] > .5]; print(len(big), "of", len(worst), "are off by more than half a meter")
print("roads", sorted({tuple(e["short"]["road"]) for e in out.values()})[:12])
