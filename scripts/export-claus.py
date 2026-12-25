"""Rebuilds src/data/claus.json from the recorded bot matches of Claus for Alarm: python -X utf8 scripts/export-claus.py <path to the game>
Stops if a match does not add up, or if its result is not the one in the game's own balance record."""
import json, re, sys
from pathlib import Path

logs = Path(sys.argv[1]) / "docs/logs/evidence"
IDS = {"Rookie-only": "rookie", "Mixed roster": "mixed", "Hero + mixed": "hero", "Booth economy": "booth", "Solo Cannon": "cannon", "Solo Ranger": "ranger", "Solo Sorcerer": "sorcerer", "Solo Wax": "wax"}
record = json.loads((logs / "observations_balance_comparison.json").read_text(encoding="utf-8"))["after"]
bots = {}
for part in re.split(r"^== ", (logs / "observations_test_full_run.txt").read_text(encoding="utf-8"), flags=re.M)[1:]:
    id = next((v for k, v in IDS.items() if part.startswith(k)), None)
    if not id: continue
    rounds = [list(map(float, l.split())) for l in part.splitlines() if re.match(r"\s*\d+\s+\d+\.\d\s", l)]   # round, seconds, layers, leaked, pops, tickets, cash, lives, defenders
    lives = [int(r[7]) for r in rounds]
    for before, r in zip([150] + lives, rounds): assert max(0, before - r[3]) == r[7], (id, r)
    result = re.search(r"^result .*$", part, re.M)[0].strip()
    assert result == record[list(IDS.values()).index(id)].strip(), (id, result)
    bots[id] = {"lives": lives, "defenders": int(rounds[-1][8]), "won": "WON" in result}
    print(f"{id:9} {lives[-1]:3} lives, {bots[id]['defenders']} defenders, {result[:28]}")
assert len(bots) == 8
Path(__file__).parent.parent.joinpath("src/data/claus.json").write_text(json.dumps(bots, separators=(",", ":")), encoding="utf-8")
