"""Rebuilds src/data/carcassonne.json from the Carcassonne Research Lab: python -X utf8 scripts/export-carcassonne.py <path to that project>
Stops if the raw games are not the published ones, or if they do not give the published win shares."""
import hashlib, json, sys
from pathlib import Path

lab = Path(sys.argv[1]); read = lambda p: json.loads((lab / p).read_text(encoding="utf-8"))
first, tables = read("data/site/first-results.json"), read("data/site/table-results.json")
share = lambda a, b: next(p["share"] if p["a"] == a else 1 - p["share"] for p in tables["duels"]["pairs"] if {p["a"], p["b"]} == {a, b})

duels = {}
for run in ("tournament-2", "master-2"):
    manifest, raw = read(f"results/{run}.json"), (lab / f"results/raw/{run}.jsonl").read_bytes()
    assert hashlib.sha256(raw).hexdigest() == manifest["files"][0]["sha256"], f"{run}: not the published games"
    names = [a["name"] for a in manifest["agents"]]; me = names.index("expert")
    for line in raw.decode().splitlines():
        g = json.loads(line)
        if me not in g["seats"]: continue
        i = g["seats"].index(me); duels.setdefault(names[g["seats"][1 - i]], []).append([g["scores"][i], g["scores"][1 - i], 1 - i])   # expert, other, expert moved first
for name, games in duels.items():
    won = sum((a > b) + (a == b) / 2 for a, b, _ in games) / len(games)
    assert abs(won - share("expert", name)) < 1e-4, (name, won)
    print(f"{name:9} {len(games)} games, expert wins {won:.3f}, average {sum(g[0] for g in games) / len(games):.1f} to {sum(g[1] for g in games) / len(games):.1f}")
print("scores", min(min(g[:2]) for d in duels.values() for g in d), "to", max(max(g[:2]) for d in duels.values() for g in d))

total = first["tournament"]["games"] + sum(s["games"] for s in first["seats"]) + tables["duels"]["games"] + sum(t["games"] for t in tables["experts"] + tables["simple"])
seats = [{"players": s["players"], "seats": [{"share": x["share"], "turns": 71 // s["players"] + (i < 71 % s["players"])} for i, x in enumerate(s["seats"])]} for s in first["seats"] if s["agent"] == "balanced"]
simple = {n: [t["shares"][n]["share"] for t in tables["simple"]] for n in tables["simple"][0]["shares"]}
print("total games", total, seats[-1])
Path(__file__).parent.parent.joinpath("src/data/carcassonne.json").write_text(json.dumps({"total": total, "duels": duels, "seats": seats, "simple": simple}, separators=(",", ":")), encoding="utf-8")
