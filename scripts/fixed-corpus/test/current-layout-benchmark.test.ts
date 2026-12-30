import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	formatCurrentMetric,
	latestCurrentBenchmark,
	normalizedCostScore,
	validateProductionContracts,
	decorateCurrentValues,
	tonedInitialDisorder,
	orderCurrentSchemes,
	table,
	tonedFilterRows,
	renderHistoricalBenchmark,
	renderCurrentOverview,
	renderCurrentReport,
	additionalBenchmarkRows,
} from "../../lib/current-layout-benchmark";
import { readmeBenchmarkRows } from "../../lib/readme-benchmark-rows";
import { rootPath } from "../../lib/paths";

const snapshot = latestCurrentBenchmark()!;

test("带调逐行解码同时支持旧数组和新紧凑格式，不展开其他方案", () => {
	const payload = {
		tonedFilterRowPool: {
			rows: [
				["甲", "jia3", 3, "character"],
				["乙", "yi3", 2, "character"],
				["丙", "bing3", 1, "character"],
			],
		},
	};
	const expected = [
		["甲", "jia3", "JQ", "JQU", 3, "character"],
		["乙", "yi3", "YR", "BG", 2, "character"],
		["丙", "bing3", "BI", "BI", 1, "character"],
	];
	assert.deepEqual(
		[...tonedFilterRows({ filterRows: expected }, payload)],
		expected,
	);
	assert.deepEqual(
		[
			...tonedFilterRows(
				{
					filterRowsPacked: {
						version: 1,
						rows: [
							[0, "JQ", "JQU"],
							[1, "YR", "BG"],
							[2, "BI", "BI"],
						],
					},
				},
				payload,
			),
		],
		expected,
	);
	assert.deepEqual(
		[
			...tonedFilterRows(
				{
					filterRowsPacked: {
						version: 2,
						sequential: true,
						codes: "JQ U\nYR\tBG\nBI",
					},
				},
				payload,
			),
		],
		expected,
	);
	assert.deepEqual(
		[
			...tonedFilterRows(
				{
					filterRowsPacked: {
						version: 2,
						sequential: false,
						indices: "2,0",
						codes: "BI\nJQ U",
					},
				},
				payload,
			),
		],
		[expected[2], expected[0]],
	);
	assert.throws(() => [
		...tonedFilterRows(
			{
				filterRowsPacked: {
					version: 2,
					sequential: false,
					indices: "0",
					codes: "BI\nJQ",
				},
			},
			payload,
		),
	]);
});

test("当前 benchmark 冻结实际生产布局、五辅语义与辅序", () => {
	assert.ok(snapshot);
	validateProductionContracts(snapshot);
	for (const [scheme, path] of [
		["Liandao", "config/snow-jiandao-toned-mapping.json"],
		["Huandao", "config/snow-huandao-mapping.json"],
		["Chandao", "config/snow-chandao-mapping.json"],
		["Liudao", "config/snow-liudao-mapping.json"],
	]) {
		const config = JSON.parse(readFileSync(rootPath(path), "utf8"));
		assert.equal(snapshot.layoutIds[scheme], config.id);
		assert.equal(
			snapshot.native[scheme].contract.shapeKeysByMeaning,
			config.shapeKeysByMeaning,
		);
		assert.equal(snapshot.native[scheme].inventory.legalTonedSyllables, 1407);
	}
});

test("v5.2 在每轨同时缩放候选和参考的认知成本", () => {
	const expected = {
		Chandao: 8.486449216691025,
		Liudao: 9.040715199096015,
		Zhu: 9.346134669482174,
		RC26: 9.105623130577985,
		OC21: 9.579657693775648,
		Liandao: 9.247780460487856,
		Huandao: 8.637805335278184,
	};
	for (const [scheme, score] of Object.entries(expected)) {
		assert.ok(
			Math.abs(
				normalizedCostScore(
					snapshot.details[scheme].v52,
					snapshot.references.v52,
				) - score,
			) < 1e-10,
		);
	}
	// 页面独立发布的加倍场景，用于抓出「只缩放候选」或「先平均再相除」错误。
	assert.ok(
		Math.abs(snapshot.metrics.cktV52CostDoubled.OC21 - 9.556646884156649) <
			1e-10,
	);
	assert.ok(
		Math.abs(snapshot.metrics.cktV52CostDoubled.Huandao - 8.246902051697925) <
			1e-10,
	);
	assert.equal(snapshot.metrics.cktV52.S005, 10);
});

test("当前总览从本代 v4 轨和音节域汇总，不继承旧兰系标量或混入 v5.2", () => {
	const frozen = JSON.parse(
		readFileSync(rootPath("reports/shenyun-comparison.json"), "utf8"),
	);
	for (const scheme of ["RC26", "OC21", "Zhu", "S005", "B04"]) {
		assert.equal(
			frozen.metrics.common399CollisionExcess[scheme],
			399 - frozen.metrics.common399UniqueCodes[scheme],
		);
		for (const field of ["selectionRate", "firstAuxRate", "secondAuxRate"]) {
			let total = 0;
			for (const mode of ["keytao", "sanpin"])
				for (const [kind, weight] of Object.entries({
					character: 1,
					word2: 3,
					word3: 1,
					word4: 1,
				}))
					total += weight * frozen.details[scheme].adaptedV4[mode][kind][field];
			const key = `aggregate${field[0].toUpperCase()}${field.slice(1)}`;
			assert.ok(Math.abs(frozen.metrics[key][scheme] - total / 12) < 1e-12);
		}
	}
	assert.equal(frozen.metrics.common399CollisionExcess.OC21, 44);
	assert.ok(
		Math.abs(
			frozen.metrics.aggregateSelectionRate.OC21 - 0.012301284089725023,
		) < 1e-12,
	);
	assert.ok(
		Math.abs(frozen.metrics.v52SelectionRate.OC21 - 0.004987106355684593) <
			1e-12,
	);
	assert.notEqual(
		frozen.metrics.aggregateSelectionRate.OC21,
		frozen.comparisonHistory.findLast(
			(entry: { layoutIds: { OC21: string } }) =>
				entry.layoutIds.OC21 === "UED-3158ce08b5bc",
		).snapshot.metrics.aggregateSelectionRate.OC21,
	);
});

test("保留跨合同边界、缺测值和实际零值", () => {
	assert.equal(Object.keys(snapshot.details.Liandao.v52).length, 1);
	assert.equal(snapshot.details.Liandao.v52.sanpin, undefined);
	assert.ok(Number.isFinite(snapshot.metrics.cktV52.B04));
	assert.equal(snapshot.metrics.v52ThirdAuxRate.Huandao, 0);
	assert.match(
		formatCurrentMetric(snapshot, "v52PointOptimalDefault", "B04", "six"),
		/未重选辅序\[\^zh-benchmark-missing\]/u,
	);
	assert.match(
		formatCurrentMetric(snapshot, "v52ThirdAuxRate", "Huandao", "percent"),
		/^0\.000%\[\^zh-benchmark-toned\]/u,
	);
	assert.match(
		formatCurrentMetric(snapshot, "M-R2", "Liandao", "integer"),
		/15 \/ 20 \(M-T1\)/u,
	);
	assert.equal(snapshot.metrics.legalSyllables.OC21, 399);
	assert.equal(snapshot.metrics.legalSyllables.Liandao, 1407);
	assert.equal(snapshot.metrics.common399UniqueCodes.Liandao, 429);
	assert.equal(snapshot.metrics.staticVacancies.Huandao, 31);
	assert.equal(snapshot.metrics.common399CollisionBuckets.Liandao, 371);
	assert.equal(snapshot.metrics.common399AffectedSyllables.Liandao, 1349);
	assert.equal(snapshot.metrics.common399CollisionBuckets.Huandao, 402);
	assert.equal(snapshot.metrics.common399AffectedSyllables.Huandao, 1294);
	for (const scheme of ["Liandao", "Huandao"]) {
		assert.ok(
			Math.abs(
				snapshot.details[scheme].terminalErgonomics.meanKeys -
					snapshot.metrics.v52MeanKeys[scheme],
			) < 1e-9,
		);
		assert.ok(snapshot.metrics.terminalHome[scheme] > 0);
	}
});

test("六张 README benchmark 表覆盖新布局、v5.2 与 v7，覆盖更新不保留旧表", () => {
	for (const file of ["README.md", "README_CN.md"]) {
		const source = readFileSync(rootPath(file), "utf8");
		const tables = source.match(
			/\| (?:指标|Metric|指標) \| 冰雪蝉道[^\n]+\n(?:\|[^\n]*\n)+/gu,
		)!;
		assert.equal(tables.length, 3);
		for (const table of tables) {
			assert.match(
				table.split("\n")[0],
				/冰雪蝉道.*冰雪鹮道.*冰雪柳道.*冰雪莲道.*冰雪鹤系.*冰雪竹系.*冰雪兰系.*S005.*B04/u,
			);
			assert.match(table, /冰雪竹系 cde16cd0e256/u);
			assert.match(table, /冰雪蝉道 T2330-COL10-M11-D1-RP75/u);
			assert.match(table, /冰雪柳道 T2323-WSX5P-G9-M14-D1/u);
			assert.match(table, /冰雪莲道 T2121-WSX4-G8-M15-NV-QR/u);
			assert.match(table, /冰雪鹮道 T2126-QAZ7-M15-RP34-ER/u);
			assert.match(table, /CKT v5\.2/u);
			assert.match(table, /CKT 6\.1 v7/u);
			assert.doesNotMatch(
				table,
				/CR-REF-7e650f7a4c|RC26-39a5bfdc045342cd|T2126-V52-M4/u,
			);
			assert.match(table, /×2/u);
			assert.match(table, /×3/u);
			assert.match(table, /×5/u);
			assert.match(table, /third auxiliary|第三[辅輔]鍵?率|第三辅键率/u);
			assert.match(table, /benchmark-toned/u);
			assert.match(table, /★★/u);
			assert.match(table, /♫♫/u);
			assert.match(table, /🥇/u);
			assert.match(table, /🔷/u);
			for (const row of table.trim().split("\n"))
				assert.equal(row.split("|").length, 13);
		}
		assert.ok(!source.includes("`undefined`"));
		assert.equal(source.split("docs/liandao-keyboard-heat.svg").length - 1, 3);
		assert.equal(source.split("docs/huandao-keyboard-heat.svg").length - 1, 3);
	}
});

test("当前九列参与 v5.2 四档成本、逐轨耗时与终局负载", () => {
	for (const scheme of Object.keys(snapshot.layoutIds))
		for (const key of [
			"cktV52",
			"cktV52CostDoubled",
			"cktV52CostTripled",
			"cktV52CostQuintupled",
			"v52MotorUpperMs",
			"v52ThirdAuxRate",
			"v52SelectionRate",
			"terminalHome",
			"terminalDifferentKeySameFinger",
		])
			assert.ok(
				Number.isFinite(snapshot.metrics[key][scheme]),
				`${key}/${scheme}`,
			);
	for (const scheme of ["RC26", "OC21", "Zhu", "S005", "B04"])
		assert.deepEqual(Object.keys(snapshot.details[scheme].v52), [
			"keytao",
			"sanpin",
		]);
});

test("带调组用 ♫，无调组用 ★，跨组用 🔷，只有金牌计入首道", () => {
	const schemes = ["RC26", "OC21", "S005", "B04", "Liandao", "Huandao"];
	const scores = [3, 4, 7, 0.5, 1, 2];
	const result = decorateCurrentValues(
		schemes.map((scheme, index) => ({
			scheme,
			display: String(scores[index]),
			score: scores[index],
		})),
	);
	assert.equal(result[0], "**3** ★★");
	assert.equal(result[1], "**4** ★");
	assert.equal(result[3], "0.5 🥇");
	assert.equal(result[4], "**1** ♫♫ 🔷");
	assert.equal(result[5], "**2** ♫ 🔹");
	const both = decorateCurrentValues([
		{ scheme: "S005", display: "3", score: 3 },
		{ scheme: "Liandao", display: "1[^zh-benchmark-toned]", score: 1 },
		{ scheme: "Huandao", display: "—", score: null },
	]);
	assert.equal(both[1], "**1**[^zh-benchmark-toned] ♫♫ 🔷 🥇");
	assert.equal(both[2], "—");
});

test("跨组第三名仍可获组内标记，首道只参与金牌排名", () => {
	const schemes = ["B04", "RC26", "Liandao", "Huandao"];
	const result = decorateCurrentValues(
		schemes.map((scheme, index) => ({
			scheme,
			display: String(index),
			score: index,
		})),
	);
	assert.deepEqual(result, ["0 🥇", "**1** ★★ 🔷", "**2** ♫♫ 🔹", "**3** ♫"]);
	const tied = decorateCurrentValues([
		{ scheme: "RC26", display: "1", score: 1 },
		{ scheme: "OC21", display: "1", score: 1 },
		{ scheme: "Liandao", display: "2", score: 2 },
	]);
	assert.equal(tied[2], "**2** ♫♫");
	assert.equal(snapshot.rankingPolicy.diamonds.pool, "all-except-B04");
	assert.equal(snapshot.rankingPolicy.diamonds.recipients, "all-except-B04");
	assert.deepEqual(
		decorateCurrentValues([
			{ scheme: "RC26", display: "1", score: 1 },
			{ scheme: "OC21", display: "2", score: 2 },
			{ scheme: "Liandao", display: "3", score: 3 },
			{ scheme: "Huandao", display: "4", score: 4 },
		]),
		["**1** ★★ 🔷 🥇", "**2** ★ 🔹", "**3** ♫♫", "**4** ♫"],
	);
});

test("分组使用竞赛排名：并列第一之后没有第二名", () => {
	const result = decorateCurrentValues(
		["RC26", "OC21", "S005"].map((scheme, index) => ({
			scheme,
			display: String(index < 2 ? 1 : 2),
			score: index < 2 ? 1 : 2,
		})),
	);
	assert.deepEqual(result, ["**1** ★★ 🔷 🥇", "**1** ★★ 🔷 🥇", "2"]);
});

test("带调 A/I/D/V 与无调格式统一，按实际映射补算 A/I，排名仍使用 D+V", () => {
	for (const [scheme, expected] of [
		["Liandao", [5, 2, 2, 5]],
		["Huandao", [5, 2, 2, 5]],
	] as const) {
		const audit = snapshot.native[scheme].initialDisorderAudit;
		assert.deepEqual(tonedInitialDisorder(audit.firstByKey, 5), [...expected]);
		assert.deepEqual(snapshot.metrics.initialDisorderAIDV[scheme], [
			...expected,
		]);
		assert.equal(
			formatCurrentMetric(snapshot, "initialDisorderAIDV", scheme, "disorder"),
			`${expected.join(" / ")}[^zh-benchmark-toned]`,
		);
	}
	const firstByKey = structuredClone(
		snapshot.native.Liandao.initialDisorderAudit.firstByKey,
	);
	firstByKey.P.push("zero-W");
	assert.deepEqual(tonedInitialDisorder(firstByKey, 5), [6, 3, 2, 5]);
});

test("方案列序不移动属性和方向列，单元格跟随鹮道与莲道移动", () => {
	const schemes = ["RC26", "OC21", "S005", "B04", "Liandao", "Huandao"];
	assert.deepEqual(orderCurrentSchemes(schemes), [
		"Huandao",
		"Liandao",
		"RC26",
		"OC21",
		"S005",
		"B04",
	]);
	assert.equal(
		table(
			["属性", "冰雪莲道", "冰雪鹮道", "说明"],
			[["声码", "21", "26", "同语料"]],
		),
		"| 属性 | 冰雪鹮道 | 冰雪莲道 | 说明 |\n| --- | --- | --- | --- |\n| 声码 | 26 | 21 | 同语料 |",
	);
	for (const file of [
		"README.md",
		"README_CN.md",
		"reports/shenyun-comparison.md",
	]) {
		const markdown = readFileSync(rootPath(file), "utf8");
		const headers = [
			...markdown.matchAll(
				/^\|[^\n]*冰雪鹮道 T2126-QAZ7-M15-RP34-ER[^\n]*\|$/gm,
			),
		];
		assert.ok(headers.length >= 3, file);
		for (const [line] of headers) {
			const columns = line
				.split("|")
				.slice(1, -1)
				.map((cell) => cell.trim());
			const schemes = columns.filter((cell) =>
				/T2126-QAZ7-M15-RP34-ER|T2121-WSX4|FINAL_M2_D2_CGX|RC26-|10aaf1dda23f|UED-|Overall-17|U357|S005|B04/.test(
					cell,
				),
			);
			assert.match(schemes[0], /T2126-QAZ7-M15-RP34-ER/);
			assert.match(schemes[1], /T2121-WSX4/);
		}
		for (const row of markdown
			.split("\n")
			.filter(
				(line) =>
					line.startsWith("|") &&
					line.includes("A/I/D/V") &&
					line.includes("benchmark-toned"),
			)) {
			assert.ok(!row.includes("D="), row);
			assert.match(row, /5 \/ 2 \/ 2 \/ 5/);
			assert.match(row, /5 \/ 2 \/ 2 \/ 5/);
		}
	}
});

test("带调与竹系日常双拼键频图逐键等于页面冻结文稿", () => {
	for (const [scheme, file] of [
		["Liandao", "liandao"],
		["Huandao", "huandao"],
		["Chandao", "chandao"],
		["Liudao", "liudao"],
		["Zhu", "zhu"],
	]) {
		const stat = snapshot.native[scheme].dailyHeat;
		assert.equal(stat.hits, 2149);
		assert.equal(stat.shapeIncluded, false);
		assert.equal(stat.spaceIncluded, false);
		if (scheme === "Zhu")
			assert.equal(
				stat.strokeSha256,
				"103f5279675d6c4be7a3c0fd18956b6f6b12c31369aa0ff62af67823b46feb03",
			);
		else assert.equal(stat.selectionIncluded, false);
		const svg = readFileSync(
			rootPath(`docs/${file}-keyboard-heat.svg`),
			"utf8",
		);
		const cells = [
			...svg.matchAll(
				/data-mxkey="([^"]+)"><title>[^<]*：(\d+) 次，([\d.]+)%/g,
			),
		];
		assert.equal(cells.length, stat.heat_map["/"] ? 30 : 29);
		assert.equal(
			cells.reduce((sum, cell) => sum + Number(cell[2]), 0),
			2149,
		);
		for (const [, key, count, percent] of cells) {
			assert.equal(Number(count), stat.heat_map[key.toLowerCase()] ?? 0);
			assert.equal(percent, ((100 * Number(count)) / 2149).toFixed(3));
		}
	}
});

test("生产报告保留历史原始快照与整组数据，只勘误展示定义及奖牌", () => {
	const expected = [
		"Chandao",
		"Liudao",
		"Zhu",
		"RC26",
		"OC21",
		"S005",
		"B04",
		"Liandao",
		"Huandao",
	];
	assert.deepEqual(Object.keys(snapshot.layoutIds), expected);
	assert.equal("legacyDetails" in snapshot, false);
	assert.equal("currentLayoutComparisons" in snapshot, false);
	for (const metric of Object.values(snapshot.metrics))
		assert.ok(
			Object.keys(metric as object).every((scheme) =>
				expected.includes(scheme),
			),
		);
	const markdown = readFileSync(
		rootPath("reports/shenyun-comparison.md"),
		"utf8",
	).replaceAll("\r\n", "\n");
	assert.equal(
		markdown.split("<!-- current-layout-benchmark:").length - 1,
		snapshot.comparisonHistory.length + 1,
	);
	assert.equal(
		markdown.split("# 当前四布局／六生产双拼方案比较").length - 1,
		1,
	);
	let historicalPrefix = "";
	for (const entry of snapshot.comparisonHistory) {
		assert.equal(
			createHash("sha256").update(entry.markdown).digest("hex"),
			entry.markdownSha256,
		);
		assert.equal(
			createHash("sha256").update(JSON.stringify(entry.snapshot)).digest("hex"),
			entry.snapshotSha256,
		);
		assert.deepEqual(entry.layoutIds, entry.snapshot.layoutIds);
		historicalPrefix +=
			renderHistoricalBenchmark(entry, readmeBenchmarkRows) + "\n";
	}
	assert.ok(
		markdown.startsWith(historicalPrefix),
		"历史报告须保留完整勘误表组为前缀",
	);
	const current = markdown.slice(historicalPrefix.length);
	assert.equal(current.split("新生产布局整组追加比较").length - 1, 1);
	for (const heading of [
		"布局与生产合同",
		"Benchmark 总览",
		"v5.2 逐轨模型耗时",
		"v5.2 逐级辅键率",
		"CKT 6.1 v7：当前方案成员",
		"CKT 6.1 v7：五轨成本",
		"CKT v4 成本分解",
		"终局碰撞桶",
	])
		assert.ok(current.includes(heading), heading);
	assert.match(historicalPrefix, /CR-REF-7e650f7a4c/u);
	assert.match(current, /T2121-WSX4-G8-M15-NV-QR/u);
	assert.doesNotMatch(markdown, /\[\^/);
});

test("空码显式列键域分母；分布行在 README 与全部历史总览中均不颁奖", () => {
	assert.equal(
		formatCurrentMetric(
			snapshot,
			"staticVacancies",
			"Huandao",
			"vacancies",
		).split("[^")[0],
		"31 / 546 (5.678%)",
	);
	assert.equal(
		formatCurrentMetric(
			snapshot,
			"staticVacancies",
			"Liandao",
			"vacancies",
		).split("[^")[0],
		"12 / 441 (2.721%)",
	);
	for (const file of [
		"README.md",
		"README_CN.md",
		"reports/shenyun-comparison.md",
	]) {
		const source = readFileSync(rootPath(file), "utf8");
		const rows = source
			.split("\n")
			.filter(
				(line) =>
					line.startsWith("|") &&
					/观察分布|Distribution only|觀察分布/.test(line),
			);
		assert.equal(
			rows.length,
			file.startsWith("reports/")
				? 4 * (snapshot.comparisonHistory.length + 1)
				: 12,
		);
		for (const row of rows) assert.doesNotMatch(row, /★|♫|🔷|🔹|🥇/, row);
	}
});

test("M-T1 组内优先下限，跨组优先上界，并列第一跳过第二", () => {
	const cells = decorateCurrentValues([
		{ scheme: "Chandao", display: "A", score: 11, memoryUpper: 16 },
		{ scheme: "Huandao", display: "B", score: 11, memoryUpper: 14 },
		{ scheme: "Liudao", display: "C", score: 11, memoryUpper: 14 },
		{ scheme: "Liandao", display: "D", score: 12, memoryUpper: 13 },
	]);
	assert.deepEqual(cells, ["A", "**B** ♫♫ 🔹", "**C** ♫♫ 🔹", "**D** 🔷 🥇"]);
});

test("记忆账本和三项音节域指标分别核对组内、跨组与全场排名", () => {
	const overview = renderCurrentOverview(snapshot, readmeBenchmarkRows, "zh");
	const find = (key: string) =>
		overview
			.split("\n")
			.find((line) => line.startsWith("|") && line.includes(`metric-${key})`))!
			.split("|")
			.slice(1, -1)
			.map((cell) => cell.trim());
	const untoned = ["★★🔷🥇", "★🔹", "", "", "🥇"];
	const expected = {
		"M-R2": ["♫♫🔷🥇", "", "♫🔹", "", "★★", "★★", "", "", ""],
		common399UniqueCodes: ["♫♫", "♫", "", "", ...untoned],
		common399CollisionBuckets: ["♫♫", "♫", "", "", ...untoned],
		common399AffectedSyllables: ["♫♫", "♫", "", "", ...untoned],
	};
	for (const [key, awards] of Object.entries(expected)) {
		assert.deepEqual(
			find(key)
				.slice(1, 10)
				.map((cell) => cell.match(/★|♫|🔷|🔹|🥇/gu)?.join("") ?? ""),
			awards,
			key,
		);
	}
	assert.match(find("common399UniqueCodes")[9], /399 \/ 100\.000% 🥇/);
	// 独立扰动显示计数，验证排名取比例字段而非较大的计数。
	const varied = structuredClone(snapshot);
	varied.metrics.common399UniqueCodes.RC26 = 300;
	varied.metrics.common399UniqueRate.RC26 = 1;
	varied.metrics.common399UniqueCodes.OC21 = 350;
	varied.metrics.common399UniqueRate.OC21 = 0.9;
	const row = renderCurrentOverview(varied, readmeBenchmarkRows, "zh")
		.split("\n")
		.find(
			(line) =>
				line.startsWith("|") && line.includes("metric-common399UniqueCodes)"),
		)!;
	assert.match(row, /\*\*300 \/ 100\.000%\*\* ★★ 🔷 🥇/);
});

test("每个指标在各语言有独立本地注释，所有注释链接唯一且可达", () => {
	for (const file of [
		"README.md",
		"README_CN.md",
		"reports/shenyun-comparison.md",
	]) {
		const source = readFileSync(rootPath(file), "utf8");
		assert.doesNotMatch(source, /\[\^/);
		const anchors = [...source.matchAll(/<a id="([^"]+)"/g)].map(
			(match) => match[1],
		);
		assert.equal(new Set(anchors).size, anchors.length, `${file} 重复锚点`);
		for (const [, id] of source.matchAll(/\]\(#([^)]*benchmark-[^)]*)\)/g))
			assert.ok(anchors.includes(id), `${file}: ${id}`);
	}
	const source = readFileSync(rootPath("README.md"), "utf8");
	for (const language of ["zh", "en", "zht"] as const) {
		const anchors = [
			...source.matchAll(
				new RegExp(`<a id="${language}-benchmark-metric-([^\"]+)"`, "g"),
			),
		].map((match) => match[1]);
		assert.deepEqual(
			anchors,
			[...readmeBenchmarkRows, ...additionalBenchmarkRows].map((row) => row[0]),
		);
		const sectionStart = source.indexOf(
			`id="${language === "zh" ? "简体中文" : language === "en" ? "english" : "繁體中文"}"`,
		);
		assert.ok(sectionStart >= 0);
		const end = source.indexOf("\n## ", sectionStart + 20);
		for (const key of anchors) {
			const at = source.indexOf(`id="${language}-benchmark-metric-${key}"`);
			assert.ok(
				at > sectionStart && (end < 0 || at < end),
				`${language}/${key}`,
			);
		}
	}
});

test("报告逐轨率按原值排名，不把舍入后相同的百分数误判为并列", () => {
	const varied = structuredClone(snapshot);
	varied.details.Huandao.adaptedV4.keytao.character.selectionRate = 0.00099999;
	varied.details.Liandao.adaptedV4.keytao.character.selectionRate = 0.001;
	const report = renderCurrentReport(
		varied,
		readmeBenchmarkRows,
		["Huandao", "Liandao", "RC26", "OC21", "S005", "B04"],
		"rounding-regression",
	);
	const section = report.split("### 冻结语料加权非首选率")[1].split("### ")[0];
	const row = section
		.split("\n")
		.find((line) => line.startsWith("| keytao | character |"))!
		.split("|");
	assert.match(row[3], /0\.100%.*🔷 🥇/);
	assert.match(row[4], /0\.100%.*🔹/);
	assert.doesNotMatch(row[4], /🥇|🔷/);
});

test("扩列沿用原六列的冻结值，新增布局按可比范围参评", () => {
	const previous = snapshot.comparisonHistory.at(-1).snapshot;
	assert.equal(Object.keys(previous.layoutIds).length, 6);
	for (const scheme of Object.keys(previous.layoutIds))
		for (const key of Object.keys(previous.metrics))
			assert.deepEqual(
				snapshot.metrics[key][scheme],
				previous.metrics[key][scheme],
				key + "/" + scheme,
			);
	assert.equal(snapshot.details.Zhu.publishedV52.score, 9.344919148720038);
	assert.equal(snapshot.metrics.common399UniqueCodes.Zhu, 388);
	assert.equal(snapshot.metrics.staticVacancies.Chandao, 64);
	assert.equal(snapshot.metrics.staticVacancies.Liudao, 31);
	const overview = renderCurrentOverview(snapshot, readmeBenchmarkRows, "zh");
	for (const count of [4, 8, 9])
		assert.ok(overview.includes(`最多 ${count} 列`));
	const cells = overview
		.split("\n")
		.find((line) => line.includes("metric-cktV61)"))!
		.split("|");
	assert.match(cells[2], /8\.083844.*🔷 🥇/u);
	assert.match(cells[2], /♫♫ 🔷 🥇/u);
	assert.match(cells[7], /9\.280927.*★/u);
});
