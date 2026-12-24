import contextlib
import hashlib
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

source = Path(__file__).with_name("finalize-ckt-bench.py")
spec = importlib.util.spec_from_file_location("finalize_ckt_bench", source)
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)


class ReviewTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.base = self.root / "评测 结果"
        self.base.mkdir()
        self.sources = self.root / "output/benchmark-replays"
        self.sources.mkdir(parents=True)
        for name in ["sbxh.json", "internal.json"]:
            schemes = {s: [[[[0, "a"]], [[0, "b"]]]] for s in bench.SCHEMES
                       if s != "flypy" and (s == "sbxh") == (name == "sbxh.json")}
            (self.sources / name).write_text(json.dumps({"schemes": schemes}), encoding="utf-8")
        self.rows = []
        for scheme in sorted(bench.SCHEMES):
            self.rows.append({"id": scheme, "definition": "真实边界", "sampleSha256": "a" * 64})
            if scheme == "flypy":
                continue
            (self.base / f"{scheme}-paths.jsonl").write_text("{}")
            audit = {"id": scheme, "tested": 1, "failures": []}
            self.write(f"{scheme}-replay-validation.json", dict(audit, sourceSampleSha256="a" * 64))
            name = "sbxh.json" if scheme == "sbxh" else "internal.json"
            digest = hashlib.sha256((self.sources / name).read_bytes()).hexdigest()
            self.write(f"{scheme}-mixed-replay-validation.json", dict(audit, tested=2, sourceSha256=digest))
        self.write("summary.json", {"definition": "真实边界", "results": self.rows})

    def write(self, name, data):
        (self.base / name).write_text(json.dumps(data), encoding="utf-8")

    def invoke(self, *args):
        with patch.object(bench, "ROOT", self.root), patch.object(sys, "argv", [str(source), str(self.base), *args]):
            bench.main()

    def test_verify_only_is_read_only(self):
        before = {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        with patch.object(bench.subprocess, "run") as run:
            self.invoke("--verify-only")
            run.assert_not_called()
        self.assertEqual(before, {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()})

    def test_reject_publish_before_running_any_command(self):
        with patch.object(bench.subprocess, "run") as run, contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit) as error:
                self.invoke("--publish")
            self.assertEqual(error.exception.code, 2)
            run.assert_not_called()

    def test_evidence_stays_in_output_directory(self):
        with patch.object(bench.subprocess, "run") as run:
            self.invoke("--evidence")
        self.assertEqual([call.args[0] for call in run.call_args_list], [
            ["bun" if name.endswith(".ts") else sys.executable, "scripts/experiments/" + name, str(self.base.resolve())]
            for name in ["benchmark-long-inputs.ts", "summarize-long-corpus.ts", "analyze-ckt-long.py",
                         "plot-ckt-long.py", "check-ckt-weight-generality.py", "audit-ckt-corpus-overlap.py",
                         "report-ckt-evidence.py"]
        ])
        self.assertFalse((self.root / "docs").exists())

    def test_duplicate_scheme(self):
        self.rows[-1] = self.rows[0]
        self.write("summary.json", {"definition": "真实边界", "results": self.rows})
        with self.assertRaises(ValueError):
            self.invoke("--verify-only")

    def test_inconsistent_definition(self):
        self.rows[0]["definition"] = "旧口径"
        self.write("summary.json", {"definition": "真实边界", "results": self.rows})
        with self.assertRaisesRegex(ValueError, "评测口径"):
            self.invoke("--verify-only")

    def test_invalid_fingerprints(self):
        for digest in ["", "bad", "b" * 64]:
            with self.subTest(digest=digest), self.assertRaisesRegex(ValueError, "语料摘要"):
                for row in self.rows:
                    row["sampleSha256"] = digest
                if digest == "b" * 64:
                    self.rows[0]["sampleSha256"] = "a" * 64
                self.write("summary.json", {"definition": "真实边界", "results": self.rows})
                self.invoke("--verify-only")

    def test_replay_integrity(self):
        for suffix, changes in [
            ("replay", {"tested": True}), ("mixed-replay", {"tested": 1}),
            ("mixed-replay", {"tested": 2.0}), ("replay", {"tested": 1.0}),
            ("replay", {"tested": 2}), ("replay", {"sourceSampleSha256": "old"}),
            ("mixed-replay", {"id": "sbxh"}), ("mixed-replay", {"failures": ["x"]}),
            ("mixed-replay", {"sourceSha256": "old"}), ("mixed-replay", {"tested": 0}),
        ]:
            with self.subTest(suffix=suffix, changes=changes):
                name = f"sipin-{suffix}-validation.json"
                original = bench.load(self.base / name)
                self.write(name, {**original, **changes})
                with self.assertRaises(ValueError):
                    self.invoke("--verify-only")
                self.write(name, original)


if __name__ == "__main__":
    unittest.main()
