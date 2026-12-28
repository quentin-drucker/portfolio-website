"""Rebuilds src/data/love-letter.json from How Much of Love Letter Is Luck: python scripts/export-love-letter.py <path to that project>
Stops if its raw results do not give the numbers its results page publishes."""
import json, sys
from pathlib import Path

lab = Path(sys.argv[1]); d = json.loads((lab / "results/data.json").read_text(encoding="utf-8")); page = (lab / "results/README.md").read_text(encoding="utf-8")
def published(row): return [float(x.strip(" %±").split(" ")[0]) for x in next(l for l in page.splitlines() if l.startswith(f"| {row} |")).split("|")[2:-1]]
def same(name, mine, theirs): assert all(abs(a - b) < .06 for a, b in zip(mine, theirs)) and len(mine) == len(theirs), (name, mine, theirs); print(name, mine); return mine

inside = [d["inside"][str(n)] for n in range(2, 7)]; dealt = lambda c: [round(100 * i["start"][c][1] / i["start"][c][0], 1) for i in inside]
princess, baron = same("Princess", dealt(9), published("Rounds won when dealt the Princess")), same("Baron", dealt(3), published("Rounds won when dealt a Baron"))
deck = [round(100 * i["end"]["deck"] / i["rounds"]) for i in inside]; same("end of deck", deck, published("Rounds that reach the end of the deck"))
won = {k: [round(100 * next(r["win"][0] if isinstance(r["win"], list) else r["win"] for r in d["ladder"] if r["a"] == "tuned" and r["b"] == k and r["n"] == n), 1) for n in range(2, 7)] for k in ("casual", "random")}
for i, n in enumerate(range(2, 7)): same(f"strong, {n} players", [won["casual"][i], won["random"][i]], published(str(n))[1:3])
s = next(r for r in d["swap"] if r["a"] == "tuned" and r["b"] == "casual"); swap = [round(100 * s[k] / s["deals"], 1) for k in ("sameChair", "aBoth", "bBoth", "other")]
same("swap", swap[:3], published("strong v casual"))
Path(__file__).parent.parent.joinpath("src/data/love-letter.json").write_text(json.dumps({"fair": [round(100 / n, 1) for n in range(2, 7)], "casual": won["casual"], "random": won["random"], "princess": princess, "baron": baron, "deck": deck, "swap": swap}, separators=(",", ":")), encoding="utf-8")
