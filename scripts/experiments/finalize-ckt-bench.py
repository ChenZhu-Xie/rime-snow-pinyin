"""核验长文与混合文本回放，仅在指定评测目录内生成图表和证据。"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHEMES = {
    "sipin", "oc21-shape", "oc21-tone", "qingyun", "rc26-shape", "rc26-tone",
    "liandao", "huandao", "classic-shape", "classic-tone", "sbxh", "flypy",
}


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def verify(base, replay_dir):
    summary = load(base / "summary.json")
    results = summary["results"]
    if len(results) != len(SCHEMES) or {r["id"] for r in results} != SCHEMES:
        raise ValueError("十二套评测方案必须各出现一次")
    definition = summary["definition"]
    if not isinstance(definition, str) or "真实边界" not in definition:
        raise ValueError("缺少真实边界验证")
    samples = {r["sampleSha256"] for r in results}
    if len(samples) != 1 or not all(isinstance(s, str) and re.fullmatch(r"[0-9a-f]{64}", s) for s in samples):
        raise ValueError("各方案的语料摘要不一致或格式错误")
    sources = {}
    for result in results:
        scheme = result["id"]
        if result.get("definition") != definition:
            raise ValueError(f"{scheme} 与汇总的评测口径不一致")
        if scheme == "flypy":  # 官方静态码表没有 Rime 回放。
            continue
        replay = load(base / f"{scheme}-replay-validation.json")
        with (base / f"{scheme}-paths.jsonl").open(encoding="utf-8") as paths:
            count = sum(1 for line in paths if line.strip())
        if (replay["id"] != scheme or not count or type(replay["tested"]) is not int
                or replay["tested"] != count
                or replay["failures"] != [] or replay["sourceSampleSha256"] != result["sampleSha256"]):
            raise ValueError(f"{scheme} 长文回放与样本不符")
        mixed = load(base / f"{scheme}-mixed-replay-validation.json")
        source = replay_dir / ("sbxh.json" if scheme == "sbxh" else "internal.json")
        if source not in sources:
            raw = source.read_bytes()
            sources[source] = hashlib.sha256(raw).hexdigest(), json.loads(raw)["schemes"]
        digest, schemes = sources[source]
        articles = schemes.get(scheme)
        if not isinstance(articles, list) or not all(isinstance(article, list) for article in articles):
            raise ValueError(f"{scheme} 缺少有效的混合文本来源")
        lines = sum(map(len, articles))
        if (mixed["id"] != scheme or not lines or type(mixed["tested"]) is not int
                or mixed["tested"] != lines or mixed["failures"] != []
                or mixed["sourceSha256"] != digest):
            raise ValueError(f"{scheme} 混合文本回放与来源不符")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("directory", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--verify-only", action="store_true", help="只核对已有汇总和回放文件")
    mode.add_argument("--evidence", action="store_true", help="另生成跨语料检验与证据报告")
    args = parser.parse_args()
    base = args.directory.resolve()

    def run(script):
        executable = "bun" if script.endswith(".ts") else sys.executable
        subprocess.run([executable, f"scripts/experiments/{script}", str(base)], cwd=ROOT, check=True)

    if not args.verify_only:
        run("benchmark-long-inputs.ts")
        run("summarize-long-corpus.ts")
    verify(base, ROOT / "output/benchmark-replays")
    if args.verify_only:
        return
    run("analyze-ckt-long.py")
    run("plot-ckt-long.py")
    if args.evidence:
        run("check-ckt-weight-generality.py")
        run("audit-ckt-corpus-overlap.py")
        run("report-ckt-evidence.py")


if __name__ == "__main__":
    main()
