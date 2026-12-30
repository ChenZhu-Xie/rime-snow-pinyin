"""Freeze the requested 23x30 atlas entry without expanding its candidate tables."""
import argparse
import base64
import gzip
import hashlib
import io
import json
import mmap
from pathlib import Path
import re
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("benchmark", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
benchmark = args.benchmark.resolve()
layout_id = "T2330-COL10-M11-D1-RP75"
relative = "research/config/toned-2330-col10-m11-d1-rp75.json"
spec_bytes = (benchmark / relative).read_bytes()
spec = json.loads(spec_bytes)
source = benchmark / "a7_CKT_R11.html"
raw = source.read_bytes()
source_hash = hashlib.sha256(raw).hexdigest()
start = raw.index(b">", raw.index(b'<script id="payload"')) + 1
end = raw.index(b"</script>", start)
compressed = io.BytesIO(base64.b64decode(raw[start:end]))
del raw
payload = root / "output/chandao-import/r11-payload.json"
payload.parent.mkdir(parents=True, exist_ok=True)
with gzip.GzipFile(fileobj=compressed) as stream, payload.open("wb") as out:
    while chunk := stream.read(1024 * 1024):
        out.write(chunk)
tokens = re.compile(rb'"(?:[^"\\]|\\.)*"|[{}\[\]]')
with payload.open("rb") as stream, mmap.mmap(stream.fileno(), 0, access=mmap.ACCESS_READ) as data:
    def pick(key):
        match = re.search(json.dumps(key).encode() + rb"\s*:", data)
        if not match:
            raise ValueError(f"Missing atlas field: {key}")
        start = match.end()
        depth = 0
        for token in tokens.finditer(data, start):
            if token[0] in (b"{", b"["):
                depth += 1
            elif token[0] in (b"}", b"]"):
                depth -= 1
                if depth == 0:
                    return json.loads(data[start:token.end()])
        raise ValueError(key)
    entry, pinyin = pick(layout_id), pick("pinyin")
assert spec["id"] == layout_id
assert entry["contract"]["capacity"] == [23, 30]
assert entry["contract"]["wordAuxiliaryPolicy"] == spec["wordAuxiliaryPolicy"]
publication = entry["publication"]
references = {
    p + str(tone): code.lower()
    for p, codes in zip(pinyin, entry["tonedCodes"], strict=True)
    for tone, code in enumerate(codes, 1) if code
}
assert len(references) == 1407
assert len(set(references.values())) == 626
atoms = ["b", "c", "ch", "d", "f", "g", "h", "j", "k", "l", "m", "n", "p", "q", "r", "s", "sh", "t", "x", "z", "A", "E", "O", "W", "Y", "zh"]
mapping = {
    "id": layout_id,
    "name": "冰雪蝉道",
    "layoutId": spec["layoutId"],
    "layoutHash": spec["layoutHash"],
    "sourceArtifact": f"a7_CKT_R11.html#payload.tonedContractBenchmark.schemes.research.{layout_id}",
    "sourceSha256": source_hash,
    "sourceRepository": {
        "commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=benchmark, text=True).strip(),
        "configuration": relative,
        "configurationSha256": hashlib.sha256(spec_bytes).hexdigest(),
    },
    "sourcePublication": publication,
    "initialMap": dict(zip(atoms, spec["state"]["firstKeys"], strict=True)),
    "initialKeys": "bcdfghjklmnpqrstvwxyz;/",
    "finalKeys": "abcdefghijklmnopqrstuvwxyz;,./",
    "toneRowsByTone": spec["toneRowsByTone"],
    "rhymeGroups": [
        {**group, "keys": [row[i] for row in spec["state"]["groupKeys"]]}
        for i, group in enumerate(publication["rhymeGroups"])
    ],
    "wordAuxiliaryPolicy": spec["wordAuxiliaryPolicy"],
    "shapeKeysByMeaning": spec["shapeKeysByMeaning"],
    "toneKeysByTone": spec["toneKeysByTone"],
    "toneDigitsByShapeMeaning": spec["toneDigitsByShapeMeaning"],
    "referenceTonedCodes": references,
}
(root / "config/snow-chandao-mapping.json").write_text(json.dumps(mapping, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"layout": layout_id, "syllables": len(references), "occupied": len(set(references.values())), "vacant": 690 - len(set(references.values()))}))
