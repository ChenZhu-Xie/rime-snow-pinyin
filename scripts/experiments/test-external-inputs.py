"""Exercise path resolution without loading librime or accessing a real atlas."""
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent


class ExternalInputs(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="评测 [临时] ")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def test_multidomain_paths(self):
        for folder in ["output/bench-transfer/engine", "另一个 引擎"]:
            engine = self.root / folder
            (engine / "data").mkdir(parents=True)
            (engine / "rime.dll").touch()
            (engine / "data/essay.txt").touch()
        # Only load the resolver functions. Never execute the scheduler.
        command = r"""
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$ast = (Get-Command -Name $env:RUNNER).ScriptBlock.Ast
foreach ($node in $ast.FindAll({param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -like 'Resolve-Rime*'}, $false)) {
    . ([scriptblock]::Create($node.Extent.Text))
}
$env:RIME_DLL = $env:RIME_SHARED_DATA = $null
$dll = Resolve-RimeDll
if ($dll -ne (Join-Path $root 'output/bench-transfer/engine/rime.dll')) { throw 'transfer' }
if ((Resolve-RimeSharedData $dll) -ne (Join-Path $root 'output/bench-transfer/engine/data')) { throw 'default data' }
$env:RIME_DLL = '另一个 引擎/rime.dll'
$env:RIME_SHARED_DATA = '另一个 引擎/data'
if ((Resolve-RimeSharedData $dll) -ne (Join-Path $root $env:RIME_SHARED_DATA)) { throw 'override data' }
if ((Resolve-RimeDll) -ne (Join-Path $root $env:RIME_DLL)) { throw 'override engine' }
$env:RIME_DLL = $env:RIME_SHARED_DATA = '另一个 引擎'
try { Resolve-RimeDll; throw 'accepted directory' } catch { if ($_ -notmatch 'Missing RIME_DLL') { throw } }
try { Resolve-RimeSharedData $dll; throw 'accepted missing essay' } catch { if ($_ -notmatch 'Missing RIME_SHARED_DATA') { throw } }
Write-Output "Path checks passed"
"""
        subprocess.run(["pwsh", "-NoProfile", "-Command", command], cwd=self.root, check=True,
                       env={**os.environ, "RUNNER": str(HERE / "run-multidomain.ps1")})

    def test_atlas(self):
        def extract(*args, directory=""):
            return subprocess.run(
                [sys.executable, HERE / "extract-huandao-r11.py", *args], cwd=self.root,
                env={**os.environ, "CKT_BENCHMARK_ROOT": directory, "PYTHONUTF8": "1"},
                capture_output=True, encoding="utf-8",
            )

        self.assertIn("CKT_BENCHMARK_ROOT", extract().stderr)
        self.assertIn("a7_CKT_R11.html", extract("缺失").stderr)
        self.assertFalse((self.root / "output").exists())
        key = "T2126-QAZ7-M15-RP34-ER"
        data = {"pinyin": [], "tonedFilterRowPool": [], "completionBV3": {"S005": []},
                "completionBV4": {"S005": [], "cognitiveDefaults": {}},
                "cktV52": {"references": [], "definition": "test"},
                "records": [{key: {"publication": {}, "tonedCodes": []}}, {key: {"v52": {}}}, {key: {"q": []}}]}
        payload = base64.b64encode(gzip.compress(json.dumps(data).encode()))
        atlas = self.root / "图集 仓库"
        atlas.mkdir()
        html = b'<script id="payload">' + payload + b'</script>'
        (atlas / "a7_CKT_R11.html").write_bytes(html)
        for result in [extract(directory=atlas.name), extract(atlas.name, directory="缺失")]:
            self.assertEqual(result.returncode, 0, result.stderr)
        selected = json.loads((self.root / "output/r11-huandao-selected.json").read_text("utf-8"))
        self.assertEqual(selected["sourceSha256"], hashlib.sha256(html).hexdigest())
        self.assertEqual(selected["id"], key)


if __name__ == "__main__":
    unittest.main()
