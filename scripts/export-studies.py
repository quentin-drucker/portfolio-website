"""Data for the Catan and Pandemic figures, taken from the two projects themselves. Stops if it disagrees with their published numbers.
python scripts/export-studies.py <catan-settlement-strategy folder> <strategic-cooperation-in-pandemic folder>"""
import csv, json, math, sys
from pathlib import Path

catan, pandemic = map(Path, sys.argv[1:3])
out = Path(__file__).resolve().parent.parent / "src/data"

sys.path.insert(0, str(catan))
from src.game import new_game  # noqa: E402  (the project's own engine)

games, board = [], None
for seed in range(12):
    order = {}
    for draft in ("snake", "standard"):
        g = new_game(seed, "separated", draft); g.play(); board = g.board
        owners = [(p, v) for p, pl in g.players.items() for v in pl.settlements]
        order[draft] = {v: p for p, v in owners}
        assert max(pl.payoff(board) for pl in g.players.values()) == g.players["A"].payoff(board) or draft == "snake"
    assert set(order["snake"]) == set(order["standard"])   # both drafts take the same eight spots
    firsts = [pl.settlements[0] for pl in g.players.values()]; seconds = [pl.settlements[1] for pl in g.players.values()]
    spots = firsts + seconds   # the standard order is A B C D A B C D, so this is the order they were taken in
    assert [order["snake"][v] for v in spots] == list("ABCDDCBA") and [order["standard"][v] for v in spots] == list("ABCDABCD")
    games.append({"numbers": [h.number or 0 for h in board.hexes], "spots": spots, "values": [board.vertex_value(v) for v in spots]})

seats = {}
for draft in ("snake", "standard"):
    first, second, wins, n = dict.fromkeys("ABCD", 0), dict.fromkeys("ABCD", 0), dict.fromkeys("ABCD", 0), 0
    with open(catan / f"results/raw/separated_{draft}.csv", newline="") as f:
        for r in csv.DictReader(f):
            p = r["player"]; first[p] += int(r["value_1"]); second[p] += int(r["value_2"]); wins[p] += float(r["win_share"]); n += p == "A"
    assert n == 100_000
    seats[draft] = [{"seat": p, "first": round(first[p] / n, 2), "second": round(second[p] / n, 2), "total": round((first[p] + second[p]) / n, 2), "wins": round(100 * wins[p] / n, 1)} for p in "ABCD"]
gap = lambda d: round(max(s["total"] for s in seats[d]) - min(s["total"] for s in seats[d]), 2)
assert (gap("snake"), gap("standard")) == (.19, 3.64) and seats["snake"][0]["wins"] == 33.9
(out / "catan.json").write_text(json.dumps({"hexes": [[2 * h.q + h.r, 3 * h.r] for h in board.hexes], "vertices": [[v.x, v.y] for v in board.vertices], "games": games, "seats": seats}, separators=(",", ":")) + "\n", encoding="utf-8")

rows = list(csv.DictReader(open(pandemic / "experiments/results/results.csv", newline="")))
assert len(rows) == 1800 and not any(int(r["violations"]) or r["error"] for r in rows)
won = {(r["team"], r["players"], int(r["seed"])): int(r["won"]) for r in rows}
teams, sizes = ("independent", "paindemic", "centralized"), {}
for n in "234":
    deals = sorted(([won[t, n, s] for t in teams] for s in range(1, 201)), key=lambda d: (-sum(d), -d[2], -d[1], -d[0]))
    rate = []
    for i in range(3):   # win rate with its 95% Wilson interval, as on the project's own site
        k, m, z = sum(d[i] for d in deals), 200, 1.96; c, h = k / m + z * z / 2 / m, z * math.sqrt(k / m * (1 - k / m) / m + z * z / 4 / m / m); q = 1 + z * z / m
        rate.append([k / 2, round(100 * (c - h) / q, 1), round(100 * (c + h) / q, 1)])
    sizes[n] = {"rates": rate, "deals": ["".join(str(d[i]) for d in deals) for i in range(3)]}
assert [r[0] for r in sizes["4"]["rates"]] == [6, 14, 17.5]
(out / "pandemic.json").write_text(json.dumps(sizes, separators=(",", ":")) + "\n", encoding="utf-8")
print("catan", gap("snake"), gap("standard"), "| pandemic", {n: [r[0] for r in v["rates"]] for n, v in sizes.items()})
