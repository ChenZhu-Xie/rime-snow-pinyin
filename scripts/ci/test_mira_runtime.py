import copy
import importlib.util
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("runtime", Path(__file__).with_name("mira-runtime.py"))
runtime = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runtime)


class RuntimeIdentityTest(unittest.TestCase):
    def setUp(self):
        self.lock = runtime.lock()
        self.info = {"rime_version": "1.13.1", "lua_module": True, "lua_version": "Lua 5.4",
                     "mira_commit": self.lock["miraCommit"], "rime_commit": self.lock["runtimes"]["1.13.1"],
                     "rime_library": str(Path("runtime/lib/librime.so").resolve())}

    def test_actual_process_identity(self):
        runtime.validate_identity(self.info, "1.13.1", self.info["rime_library"], self.lock)
        for field, wrong in [("rime_version", "1.17.0"), ("lua_module", False), ("lua_version", "Lua 5.3"),
                             ("mira_commit", "0" * 40), ("rime_commit", "1" * 40),
                             ("rime_library", str(Path("system/librime.so").resolve()))]:
            with self.subTest(field=field), self.assertRaises(AssertionError):
                runtime.validate_identity({**self.info, field: wrong}, "1.13.1", self.info["rime_library"], self.lock)

    def test_pair_rejects_duplicate_core_and_missing_version(self):
        manifests = []
        for i, (version, commit) in enumerate(self.lock["runtimes"].items()):
            manifests.append({"version": version, "miraCommit": self.lock["miraCommit"],
                              "rimeCommit": commit, "luaCommit": self.lock["luaCommit"], "librarySha256": str(i) * 64,
                              "identity": {**self.info, "rime_version": version, "rime_commit": commit}})
        runtime.validate_pair(manifests)
        with self.assertRaises(AssertionError):
            runtime.validate_pair(manifests[:1])
        duplicate = copy.deepcopy(manifests)
        duplicate[1]["librarySha256"] = duplicate[0]["librarySha256"]
        with self.assertRaisesRegex(AssertionError, "Identical cores"):
            runtime.validate_pair(duplicate)

    def test_instrumentation_only_limits_collection_when_explicitly_requested(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            (path / "src").mkdir()
            main = '#include "rime.h"\nint main(int argc, char *argv[]) {\n    argparse::ArgumentParser program(PROJECT_NAME, PROJECT_VERSION);\n}\n'
            (path / "src/main.cpp").write_text(main)
            (path / "src/meson.build").write_text("executable('mira', install: true, link_args: '-no-pie')")
            collector = '''#include <string>
#include <iostream>
struct API { bool candidate_list_next(int*) { return true; } };
int main() {
    API storage;
    API* api = &storage;
    int it = 0, emitted = 0;
        for (int cnt = 0; cnt < 100 && api->candidate_list_next(&it); ++cnt) {
            ++emitted;
        }
    std::cout << emitted;
}
'''
            (path / "src/rime.cpp").write_text(collector)
            runtime.instrument_mira(path, "1.13.1", self.lock)
            patched = (path / "src/main.cpp").read_text()
            self.assertIn('std::quoted(api->get_version())', patched)
            self.assertIn('lua_getglobal(state, "_VERSION")', patched)
            self.assertIn('std::quoted(lua_version)', patched)
            self.assertNotIn('std::quoted(LUA_VERSION)', patched)
            self.assertIn('api->find_module("lua")', patched)
            self.assertIn('dlsym(RTLD_DEFAULT, "rime_get_api")', patched)
            self.assertIn('dladdr(entry, &loaded)', patched)
            self.assertIn('"{\\"rime_version\\":"', patched)
            instrumented = (path / "src/rime.cpp").read_text()
            self.assertIn('std::getenv("MIRA_FIRST_CHOICE_ONLY")', instrumented)
            self.assertIn('std::string(first_only) == "1" ? 1 : sample_limit', instrumented)
            self.assertIn('std::getenv("MIRA_CANDIDATE_LIMIT")', instrumented)
            # Compile an iterator stub, never Mira or librime, on any local host.
            compiler = shutil.which("c++") or shutil.which("g++") or shutil.which("clang++")
            if compiler:
                binary = path / ("collector.exe" if os.name == "nt" else "collector")
                subprocess.run([compiler, "-std=c++17", str(path / "src/rime.cpp"), "-o", str(binary)], check=True, capture_output=True)
                for option, limit, expected in [(None, None, "100"), ("1", None, "1"), ("0", None, "100"),
                                                ("true", None, "100"), (None, "2048", "2048"),
                                                ("1", "2048", "1"), (None, "0", "100"),
                                                (None, "10001", "100"), (None, "invalid", "100")]:
                    environment = {k: v for k, v in os.environ.items() if k not in ("MIRA_FIRST_CHOICE_ONLY", "MIRA_CANDIDATE_LIMIT")}
                    if option is not None:
                        environment["MIRA_FIRST_CHOICE_ONLY"] = option
                    if limit is not None:
                        environment["MIRA_CANDIDATE_LIMIT"] = limit
                    with self.subTest(collector_option=option, limit=limit):
                        actual = subprocess.run([str(binary)], env=environment, check=True, capture_output=True, text=True)
                        self.assertEqual(actual.stdout, expected)
            self.assertIn("'$ORIGIN/lib'", (path / "src/meson.build").read_text())
            with self.assertRaises(AssertionError):
                runtime.instrument_mira(path, "1.13.1", self.lock)

    def test_build_and_execution_refused_outside_linux_actions(self):
        with patch.object(runtime, "run") as execute:
            for environment, system in [({}, "Linux"), ({"GITHUB_ACTIONS": "true"}, "Windows")]:
                with patch.dict(os.environ, environment, clear=True), patch.object(runtime.platform, "system", return_value=system):
                    for action in (runtime.build, runtime.verify):
                        with self.subTest(action=action.__name__, system=system), self.assertRaisesRegex(RuntimeError, "Linux GitHub Actions"):
                            action("1.13.1", Path("this-path-must-not-be-touched"))
            execute.assert_not_called()


if __name__ == "__main__":
    unittest.main()
