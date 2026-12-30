import json
import tempfile
import unittest
from pathlib import Path
from single_plot_common import plot_schemas, coverage_note


class PlotSchemasTest(unittest.TestCase):
    def test_manifest_preserves_new_schemes_and_requires_every_report(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            schemas = ["snow_zhudao", "snow_zhupin", "snow_liudao", "snow_chandao", "snow_liandao"]
            (base / "schemas.json").write_text(json.dumps(schemas), encoding="utf-8")
            for schema in schemas[:-1]:
                (base / schema).mkdir()
                (base / schema / "bench.json").write_text("{}")
            with self.assertRaises(AssertionError):
                plot_schemas(base)
            (base / schemas[-1]).mkdir()
            (base / schemas[-1] / "bench.json").write_text("{}")
            self.assertEqual(plot_schemas(base), schemas)
            for invalid in [[], [schemas[0], schemas[0]], ["../escape"]]:
                (base / "schemas.json").write_text(json.dumps(invalid), encoding="utf-8")
                with self.assertRaises(AssertionError):
                    plot_schemas(base)

    def test_coverage_comes_from_actual_reports(self):
        self.assertEqual(coverage_note([]), "各方案均覆盖规范 8105 字。")
        self.assertIn("冰雪蝉道预算内未覆盖 1 字", coverage_note([{
            "name": "冰雪蝉道", "rows": [{"best": {"encoding": None, "stream": None}}]
        }]))


if __name__ == "__main__":
    unittest.main()
