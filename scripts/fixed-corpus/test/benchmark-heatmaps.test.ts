import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	benchmarkHeatmapPath,
	benchmarkHeatmapReport,
	productionHeatmapReport,
	renderProductionHeatmapReport,
	readHeatmapReport,
	readProductionHeatmaps,
	renderBenchmarkHeatmap,
	renderBenchmarkHeatmapGallery,
	updateBenchmarkHeatmapReadme,
	validateHeatmapReport,
	type HeatmapScheme,
} from "../../lib/benchmark-heatmaps";
import { countBenchmarkKeys } from "../../lib/benchmark-key-counts";
import { rootPath } from "../../lib/paths";

const report = readHeatmapReport();
const read = (path: string) =>
	readFileSync(rootPath(path), "utf8").replaceAll("\r\n", "\n");
const svgCounts = (svg: string) =>
	Object.fromEntries(
		[...svg.matchAll(/<g data-mxkey="([^"]+)"><title>[^<]+：(\d+) 次/gu)].map(
			(match) => [match[1], Number(match[2])],
		),
	);

test("十二张紫色图逐键等于 5500 字报告及十一场景之和", () => {
	validateHeatmapReport(report);
	assert.equal(Object.keys(report.schemes).length, 12);
	for (const [id, scheme] of Object.entries(report.schemes)) {
		const svg = read(benchmarkHeatmapPath(id));
		assert.equal(svg, renderBenchmarkHeatmap(scheme), id);
		assert.deepEqual(svgCounts(svg), scheme.total.frequencies, id);
		assert.ok(svg.includes('fill="#f8f7ff"'), id);
		for (const [key, count] of Object.entries(scheme.total.frequencies))
			assert.ok(
				svg.includes(`${((count / scheme.total.keys) * 100).toFixed(3)}%`),
				`${id}/${key}`,
			);
	}
	const stale = structuredClone(report);
	stale.schemes["rc26-shape"].total.frequencies[","]--;
	assert.throws(() => validateHeatmapReport(stale), /逐场景键频/u);
});

test("词长直选计入 Shift 与标点键，逻辑选重不冒充数字键", () => {
	const total = countBenchmarkKeys(["abcd<", "efgh>", "a'[2]", "xh[候选2]"]);
	const scheme: HeatmapScheme = { name: "示例", total, scenes: [] };
	const svg = renderBenchmarkHeatmap(scheme);
	const counts = svgCounts(svg);
	assert.equal(counts.Shift, 2);
	assert.equal(counts[","], 1);
	assert.equal(counts["."], 1);
	assert.equal(counts["2"], 1);
	assert.equal(counts.Candidate2, 1);
	assert.equal(counts["'"], 1);
	assert.ok(svg.includes("候选 2（逻辑）"));
	assert.equal(counts["1"], undefined);
	assert.throws(
		() =>
			renderBenchmarkHeatmap({
				...scheme,
				total: { ...total, frequencies: { Enter: 1 } },
			}),
		/缺少按键/u,
	);
});

test("两份 README 三语分别展示各现行成员，十二方案报告图集与生成器一致", () => {
	for (const path of ["README.md", "README_CN.md"]) {
		const markdown = read(path);
		assert.equal(updateBenchmarkHeatmapReadme(markdown), markdown, path);
		for (const id of [
			"rc26-shape",
			"rc26-tone",
			"oc21-shape",
			"oc21-tone",
			"liandao",
			"huandao",
			"zhudao",
			"zhupin",
			"liudao",
			"chandao",
		])
			assert.equal(
				markdown.split(`](${benchmarkHeatmapPath("production-" + id)})`)
					.length - 1,
				3,
				`${path}/${id}`,
			);
		for (const anchor of [
			"shenyun-final-m2-d2-cgx",
			"shenyun-10aaf1dda23f",
			"liandao",
			"huandao",
			"zhu",
			"liudao",
			"chandao",
		]) {
			const blocks = [
				...markdown.matchAll(
					new RegExp(`<!-- benchmark-heatmaps:${anchor} -->`, "gu"),
				),
			];
			assert.equal(blocks.length, 3, `${path}/${anchor}`);
			for (const block of blocks) {
				const before = markdown.slice(0, block.index);
				assert.match(
					before,
					new RegExp(
						`!\\[[^\\n]*\\]\\(docs/${anchor}-keyboard-heat\\.svg\\)\\n\\n[^\\n]+\\n\\n$`,
						"u",
					),
				);
			}
		}
	}
	const gallery = renderBenchmarkHeatmapGallery(report);
	assert.ok(read(benchmarkHeatmapReport).includes(gallery));
	for (const id of Object.keys(report.schemes))
		assert.equal(
			gallery.split(`](../${benchmarkHeatmapPath(id)})`).length - 1,
			1,
			id,
		);
});

test("上下翻页各绘制实际次数，与选重键分开", () => {
	const total = countBenchmarkKeys(["ab{PageDown}{PageDown}{PageUp}[2]"]);
	const counts = svgCounts(renderBenchmarkHeatmap({ name: "翻页示例", total }));
	assert.equal(counts.PageDown, 2);
	assert.equal(counts.PageUp, 1);
	assert.equal(counts["2"], 1);
});

test("总榜按总键数升序，十四套方案各有全按键图，十二套双拼另有主码图", () => {
	const report = read(productionHeatmapReport);
	assert.equal(report, renderProductionHeatmapReport());
	const rows = report.split("\n").filter((line) => line.startsWith("| 冰雪"));
	assert.equal(rows.length, 14);
	const keys = rows.map((row) => Number(row.split("|")[2]));
	assert.deepEqual(
		keys,
		[...keys].sort((a, b) => a - b),
	);
	for (const row of rows) {
		assert.match(row, /\[全按键\]/u);
		assert.equal(row.includes("[主码]"), !/冰雪四拼|冰雪清韵/u.test(row));
	}
});

test("生产键频图按方案取已核验的全按键记录，逐键和总数均一致", () => {
	const schemes = readProductionHeatmaps();
	assert.equal(Object.keys(schemes).length, 14);
	for (const [id, scheme] of Object.entries(schemes)) {
		const path = benchmarkHeatmapPath("production-" + id);
		const actual = svgCounts(read(path));
		assert.deepEqual(actual, scheme.total.frequencies, id);
		assert.equal(
			Object.values(actual).reduce((a, b) => a + b, 0),
			scheme.total.keys,
		);
		assert.ok(read("README.md").includes(path), id);
	}
});
import { plainDailyHeat } from "../../lib/plain-daily-heat";

test("四份无调布局日常键频逐键符合当前标准主码，含逗号与句号", () => {
	for (const [id, filename] of [
		["OC21", "shenyun-10aaf1dda23f"],
		["RC26", "shenyun-final-m2-d2-cgx"],
		["Zhu", "zhu"],
		["S005", "classic"],
	] as const) {
		const expected = plainDailyHeat(id);
		assert.equal(expected.hits, 2149);
		const path = "docs/" + filename + "-keyboard-heat.svg";
		const actual = svgCounts(read(path));
		for (const [key, count] of Object.entries(expected.heat_map))
			assert.equal(actual[key.toUpperCase()], count, id + "/" + key);
		assert.equal(
			Object.values(actual).reduce((a, b) => a + b, 0),
			2149,
		);
		for (const file of ["README.md", "README_CN.md"])
			assert.equal(read(file).split(path).length - 1, id === "S005" ? 1 : 3);
	}
});
