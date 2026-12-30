import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import {
	benchmarkFunctionKeys,
	type BenchmarkKeyCounts,
} from "./benchmark-key-counts";
import { rootPath } from "./paths";

export const benchmarkHeatmapTitle = "十一场景 5500 字最优路径全按键键频图";
export const benchmarkHeatmapReport =
	"reports/十一场景_5500字_当前十二方案对比评测.md";
export const benchmarkHeatmapData =
	"reports/5500字_当前十二方案最优切分实测结果.json";

export interface HeatmapScheme {
	name: string;
	total: BenchmarkKeyCounts;
	scenes: BenchmarkKeyCounts[];
}

export interface HeatmapReport {
	corpus: {
		scenes: number;
		hanCharacters: number;
		punctuationCharacters: number;
	};
	schemes: Record<string, HeatmapScheme>;
}

export function readHeatmapReport(): HeatmapReport {
	return JSON.parse(readFileSync(rootPath(benchmarkHeatmapData), "utf8"));
}

export function benchmarkHeatmapPath(id: string): string {
	assert.match(id, /^[a-z0-9-]+$/u);
	return `docs/benchmark-${id}-5500-keyboard-heat.svg`;
}

export function validateHeatmapReport(report: HeatmapReport): void {
	assert.deepEqual(report.corpus, {
		...report.corpus,
		scenes: 11,
		hanCharacters: 5500,
		punctuationCharacters: 392,
	});
	for (const [id, scheme] of Object.entries(report.schemes)) {
		assert.equal(scheme.scenes.length, 11, `${id}/场景数`);
		const frequencies: Record<string, number> = {};
		for (const scene of scheme.scenes) {
			for (const [key, count] of Object.entries(scene.frequencies)) {
				assert.ok(Number.isSafeInteger(count) && count >= 0, `${id}/${key}`);
				frequencies[key] = (frequencies[key] ?? 0) + count;
			}
		}
		assert.deepEqual(frequencies, scheme.total.frequencies, `${id}/逐场景键频`);
		for (const field of [
			"keys",
			"spaces",
			"shifts",
			"selections",
			"pageTurns",
		] as const)
			assert.equal(
				scheme.scenes.reduce((sum, scene) => sum + scene[field], 0),
				scheme.total[field],
				`${id}/${field}`,
			);
		assert.equal(
			Object.values(frequencies).reduce((sum, count) => sum + count, 0),
			scheme.total.keys,
			`${id}/总按键`,
		);
		assert.equal(frequencies.Space ?? 0, scheme.total.spaces, `${id}/Space`);
		assert.equal(frequencies.Shift ?? 0, scheme.total.shifts, `${id}/Shift`);
		assert.equal(
			(frequencies.PageUp ?? 0) + (frequencies.PageDown ?? 0),
			scheme.total.pageTurns,
			`${id}/翻页键`,
		);
		for (const key of benchmarkFunctionKeys)
			assert.equal(
				scheme.scenes.reduce((sum, scene) => sum + scene.functionKeys[key], 0),
				scheme.total.functionKeys[key],
				`${id}/功能键 ${key}`,
			);
	}
}

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

// 延续历史紫色图的键帽尺寸、错位与颜色；逻辑选重另列，避免假定物理键位。
export function renderBenchmarkHeatmap(
	scheme: Pick<HeatmapScheme, "name" | "total">,
	source = "当前十二方案最优切分",
): string {
	const { frequencies, keys, spaces, shifts, selections } = scheme.total;
	const maximum = Math.max(...Object.values(frequencies));
	const hasDigits = [..."`1234567890-"].some((key) => frequencies[key] > 0);
	const top = hasDigits ? 110 : 22;
	const specs: Array<{
		key: string;
		label: string;
		x: number;
		y: number;
		width: number;
	}> = [];
	const addRow = (row: string, x: number, y: number) => {
		for (const [i, key] of [...row].entries())
			specs.push({ key, label: key, x: x + i * 76, y, width: 68 });
	};
	if (hasDigits) addRow("`1234567890-", 18, 22);
	addRow("QWERTYUIOP[]", 18, top);
	addRow(frequencies["'"] ? "ASDFGHJKL;'\\" : "ASDFGHJKL;\\", 56, top + 88);
	specs.push({ key: "Shift", label: "Shift", x: 18, y: top + 176, width: 106 });
	addRow("ZXCVBNM,./", 132, top + 176);
	specs.push({
		key: "Space",
		label: "Space",
		x: 285,
		y: top + 264,
		width: 370,
	});
	const logical = Object.keys(frequencies).filter((key) =>
		/^Candidate[1-9]$/u.test(key),
	);
	const extraKeys = [
		...logical.sort(),
		...["PageUp", "PageDown"].filter((key) => frequencies[key] > 0),
	];
	for (const [i, key] of extraKeys.entries())
		specs.push({
			key,
			label: key.startsWith("Candidate") ? `候选 ${key.slice(9)}（逻辑）` : key,
			x: 18 + i * 180,
			y: top + 354,
			width: 172,
		});
	const height = top + 354 + (extraKeys.length > 0 ? 88 : 0);
	const known = new Set(specs.map(({ key }) => key));
	for (const [key, count] of Object.entries(frequencies))
		assert.ok(count === 0 || known.has(key), `键盘图缺少按键：${key}`);
	const groups = specs.flatMap(({ key, label, x, y, width }) => {
		const count = frequencies[key] ?? 0;
		if (count === 0) return [];
		const ratio = count / maximum;
		const color = [244, 242, 255].map((low, i) =>
			Math.round(low + ([94, 67, 184][i] - low) * ratio),
		);
		const foreground = ratio >= 0.62 ? "#ffffff" : "#30275a";
		const secondary = ratio >= 0.62 ? "#eeeaff" : "#655b82";
		const percentage = ((count / keys) * 100).toFixed(3);
		const center = x + width / 2;
		return `<g data-mxkey="${escapeXml(key)}"><title>${escapeXml(label)}：${count} 次，${percentage}%</title><rect x="${x}" y="${y}" width="${width}" height="76" rx="7" fill="rgb(${color.join(", ")})" stroke="#a89dc9"/><text x="${x + 10}" y="${y + 23}" font-size="${label.length > 2 ? 14 : 18}" fill="${foreground}">${escapeXml(label)}</text><text x="${center}" y="${y + 49}" text-anchor="middle" font-size="14" fill="${foreground}">${percentage}%</text><text x="${center}" y="${y + 65}" text-anchor="middle" font-size="10" fill="${secondary}">${count} 次</text></g>`;
	});
	const description = `${scheme.name}；来自${source}逐键回放，共十一场景、5500 汉字、392 标点、${keys} 次实际按键；包含编码、辅码、定位、略码、词长直选、Space（${spaces} 次）、Shift（${shifts} 次）、标点与选重（${selections} 次）；只绘制非 0 按键，百分比分母为全部实际按键。第十篇与独立赛文相同，按两个场景计入。${logical.length ? "CandidateN 单独表示逻辑选重，不假定物理键位。" : ""}`;
	const width = frequencies["'"] ? 1016 : 940;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">${benchmarkHeatmapTitle}</title><desc id="desc">${escapeXml(description)}</desc><rect width="${width}" height="${height}" fill="#f8f7ff"/>${groups.join("")}</svg>\n`;
}

export function writeBenchmarkHeatmaps(
	report: HeatmapReport,
	check = false,
): void {
	validateHeatmapReport(report);
	for (const [id, scheme] of Object.entries(report.schemes)) {
		const path = rootPath(benchmarkHeatmapPath(id));
		const svg = renderBenchmarkHeatmap(scheme);
		if (check)
			assert.equal(readFileSync(path, "utf8"), svg, `${path} 需要重新生成`);
		else writeFileSync(path, svg);
	}
}

export function renderBenchmarkHeatmapGallery(report: HeatmapReport): string {
	return [
		"## 实际击键热力图",
		...(report.schemes.liandao &&
		!report.schemes.liandao.name.includes(
			JSON.parse(
				readFileSync(
					rootPath("config/snow-jiandao-toned-mapping.json"),
					"utf8",
				),
			).id,
		)
			? [
					"冰雪莲道图为迁移前 CR-REF 的实测记录；当前 WSX 布局待 GitHub Actions 重新采集候选并测量，不采用旧键数作为新布局成绩。",
				]
			: []),
		"按上述 5500 字最优路径的全部实际按键绘制，延续历史紫色键频图样式。每键显示次数及占总按键的百分比，颜色按本图最高键频归一化。包括辅码、定位、略码、词长直选、Space、Shift、标点和选重；计数为零的键不绘制。Shift 不区分左右手；清风版 CandidateN 单列为逻辑选重，不假定物理键位。第十篇与独立赛文按两个场景计入。",
		...Object.entries(report.schemes)
			.sort(([, a], [, b]) => a.total.keys - b.total.keys)
			.flatMap(([id, scheme]) => [
				`### ${scheme.name}`,
				`共 ${scheme.total.keys} 键，Space ${scheme.total.spaces}、Shift ${scheme.total.shifts}、选重 ${scheme.total.selections}。`,
				`![${scheme.name} · 5500 字实际击键热力图](../${benchmarkHeatmapPath(id)})`,
			]),
	].join("\n\n");
}

const currentData = "reports/5500字_当前生产方案复测.json";
const additionalData = "reports/readme-5500-supplement.json";
const groups: Record<string, string[]> = {
	"shenyun-final-m2-d2-cgx": ["rc26-shape", "rc26-tone"],
	"shenyun-10aaf1dda23f": ["oc21-shape", "oc21-tone"],
	liandao: ["liandao"],
	huandao: ["huandao"],
	zhu: ["zhudao", "zhupin"],
	liudao: ["liudao"],
	chandao: ["chandao"],
};

export function readProductionHeatmaps() {
	const base = JSON.parse(readFileSync(rootPath(currentData), "utf8"));
	const extra = JSON.parse(readFileSync(rootPath(additionalData), "utf8"));
	return Object.fromEntries(
		[
			...Object.values(groups).flat(),
			"sipin",
			"qingyun",
			"classic-shape",
			"classic-tone",
		].map((id) => {
			// 完整复测更新后，旧局部批次不能覆盖新测值。
			const local =
				base.sourceCommit === "f6a1958" || !base.schemes[id]
					? extra[id]
					: undefined;
			const scheme = local ?? base.schemes[id];
			assert.ok(scheme, id);
			assert.equal(scheme.sampleSha256, base.schemes.liandao.sampleSha256);
			if (local) {
				assert.equal(scheme.replay.tested, 200);
				assert.deepEqual(scheme.replay.failures, []);
				assert.equal(scheme.replay.sourceSampleSha256, scheme.sampleSha256);
			}
			const total: BenchmarkKeyCounts = scheme.total;
			assert.equal(
				Object.values(total.frequencies).reduce((a, b) => a + b, 0),
				total.keys,
				id,
			);
			return [
				id,
				{
					name: String(scheme.name),
					total,
					source: local ? additionalData : currentData,
					revision: local
						? String(scheme.sourceCommit).slice(0, 8)
						: String(base.sourceCommit),
				},
			] as const;
		}),
	);
}

export const productionHeatmapReport = "reports/5500字_生产方案键频总榜.md";

export function renderProductionHeatmapReport() {
	const schemes = Object.entries(readProductionHeatmaps()).sort(
		([, a], [, b]) => a.total.keys - b.total.keys,
	);
	const daily = new Map(
		Object.entries({
			...groups,
			classic: ["classic-shape", "classic-tone"],
		}).flatMap(([layout, ids]) => ids.map((id) => [id, layout] as const)),
	);
	return [
		"# 5500 字实测总榜",
		"",
		"按每汉字按键数升序列出各方案最近一次通过回放核验的结果。十一场景共 5500 个汉字、392 个标点，十篇文章中的最后一篇另计一次。均键为全部按键数除以 5500，包含辅码、空格、Shift、标点和选重。",
		"",
		"各行使用同一份语料，固顶表与运行环境可能随批次变化。点击版本号可查逐键频次。跨批次差异不能单独归因于布局，外部对照见[十二方案复测](5500字_当前生产方案复测.md)。",
		"",
		"| 方案 | 总按键 | 均键 | 空格 | Shift | 选重 | 日常八场景 | 十一场景 | 批次 |",
		"| --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |",
		...schemes.map(([id, { name, total, revision, source }]) => {
			const layout = daily.get(id);
			const green = layout
				? `[主码](../docs/${layout}-keyboard-heat.svg)`
				: "—";
			return `| ${name} | ${total.keys} | ${(total.keys / 5500).toFixed(5)} | ${total.spaces} | ${total.shifts} | ${total.selections} | ${green} | [全按键](../${benchmarkHeatmapPath("production-" + id)}) | [${revision}](../${source}) |`;
		}),
		"",
		"绿色图只统计双拼主码及标点，共 2149 次击键，同布局方案共用。冰雪四拼与冰雪清韵不适用该统计。紫色图逐方案统计全部按键。冰雪一拼暂无同口径回放。",
		"",
	].join("\n");
}

export function writeProductionHeatmaps(check = false) {
	for (const [id, scheme] of Object.entries(readProductionHeatmaps())) {
		const path = rootPath(benchmarkHeatmapPath("production-" + id));
		const svg = renderBenchmarkHeatmap(scheme, scheme.revision + " 版十一场景");
		if (check)
			assert.equal(
				readFileSync(path, "utf8").replaceAll("\r\n", "\n"),
				svg,
				path,
			);
		else writeFileSync(path, svg);
	}
}

export function updateBenchmarkHeatmapReadme(markdown: string): string {
	const schemes = readProductionHeatmaps();
	markdown = markdown
		.replaceAll("\r\n", "\n")
		.replace(
			/<!-- benchmark-heatmaps:[^\n]+ -->\n[\s\S]*?<!-- \/benchmark-heatmaps -->\n\n/gu,
			"",
		);
	for (const [anchor, ids] of Object.entries(groups)) {
		const pattern = new RegExp(
			`(!\\[[^\\n]*\\]\\(docs/${anchor}-keyboard-heat\\.svg\\)\\n\\n[^\\n]+\\n\\n)`,
			"gu",
		);
		assert.equal([...markdown.matchAll(pattern)].length, 3, anchor);
		markdown = markdown.replace(pattern, (prefix, _capture, offset: number) => {
			const before = markdown.slice(0, offset);
			const en =
				before.includes("## English") && !before.includes("## 繁體中文");
			const trad = before.includes("## 繁體中文");
			const title = en
				? "All keystrokes over 11 scenarios (5,500 characters)"
				: trad
					? "十一場景 5500 字全按鍵鍵頻圖"
					: "十一场景 5500 字全按键键频图";
			const maps = ids.flatMap((id) => {
				const scheme = schemes[id];
				const { keys, spaces, shifts, selections } = scheme.total;
				const stats = en
					? `${keys} keys, Space ${spaces}, Shift ${shifts}, selections ${selections}`
					: `${keys} ${trad ? "鍵" : "键"}，Space ${spaces}、Shift ${shifts}、${trad ? "選重" : "选重"} ${selections}`;
				return [
					`**${scheme.name}** · ${stats} · [${scheme.revision}](${scheme.source})`,
					`![${scheme.name} · 5500](${benchmarkHeatmapPath("production-" + id)})`,
				];
			});
			return (
				prefix +
				[
					`<!-- benchmark-heatmaps:${anchor} -->`,
					`**${title}**`,
					...maps,
					"<!-- /benchmark-heatmaps -->",
				].join("\n\n") +
				"\n\n"
			);
		});
	}
	return markdown;
}
