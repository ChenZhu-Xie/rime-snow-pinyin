"""单字图表共用本批次方案清单；旧批次保留原十二方案默认值。"""
import json

LEGACY_SCHEMAS = ["snow_landao", "snow_lanpin", "snow_hedao", "snow_hepin", "snow_liandao", "snow_huandao", "snow_jiandao", "snow_sanpin", "snow_sipin", "snow_qingyun", "flypy", "sbxh"]


def plot_schemas(base):
    manifest = base / "schemas.json"
    schemas = json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else LEGACY_SCHEMAS
    assert isinstance(schemas, list) and schemas, "方案清单必须为非空数组"
    assert all(isinstance(s, str) and s and "/" not in s and "\\" not in s and s not in [".", ".."] for s in schemas), "非法方案名"
    assert len(schemas) == len(set(schemas)), "方案清单重复"
    for schema in schemas:
        assert (base / schema / "bench.json").is_file(), f"批次缺少 {schema} 的逐字报告"
    return schemas


def plot_colors(plt, count):
    return [plt.get_cmap("tab20")(i % 20) for i in range(count)]


def coverage_note(reports):
    missing = []
    for report in reports:
        count = sum(not (r["best"]["encoding"] and r["best"]["stream"]) for r in report["rows"])
        if count:
            missing.append(f"{report['name']}预算内未覆盖 {count} 字")
    return "；".join(missing) + "，按已覆盖字计算。" if missing else "各方案均覆盖规范 8105 字。"
