"""Offline synthetic fixture only. Print the projection for review before replacing it."""
import hashlib
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[2]
folder = root / "experiments/topics/engine"
sys.path.insert(0, str(folder))
from engine import batch

raw = (folder / "example.json").read_bytes()
report = batch(json.loads(raw))[0]
fields = ("id", "fixed", "dynamic", "fixed_similarity", "scope", "stance_hold")
rows = [{**{k: r[k] for k in fields}, "stance": r["scores"]["stance"]}
        for r in report["items"]]
print(json.dumps(dict(version=report["version"], backend=report["backend"],
                      discovery=report["discovery"], issue=report["issue"],
                      revision=hashlib.sha256(raw.replace(b"\r\n", b"\n")).hexdigest(),
                      candidates=report["candidates"], rows=rows), indent=2))