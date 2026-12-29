import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { analyzeSchemaSbb } from "../../audit-sbb-candidates";
import {
	SBB_BUCKET_LIMIT,
	generateSbbBucketText,
	sbbSchemas,
} from "../../generate-sbb-candidates";
import { ROOT, rootPath } from "../../lib/paths";
import { runtimeAssetFiles } from "../../lib/runtime-assets";

test("五套 21×21 声辅辅自由候选索引覆盖 525 槽、按 2→3→4 字词排序截断且纳入运行时资产", () => {
	const assets = new Set(runtimeAssetFiles(ROOT));
	for (const schema of sbbSchemas) {
		const rel = `lua/snow/sbb_candidates/${schema}.txt`;
		assert.equal(assets.has(rel), true, `${rel} 必须登记为运行时资产`);
		const actual = readFileSync(rootPath(rel), "utf8").replace(/\r\n/gu, "\n");
		if (schema === "snow_liandao") {
			assert.equal(actual, generateSbbBucketText(schema), `${rel} 未同步`);
		}
		const lines = actual.trimEnd().split("\n");
		assert.equal(
			lines.length,
			["snow_liudao", "snow_zhudao", "snow_zhupin"].includes(schema)
				? 575
				: 525,
			`${schema} 应有 525 槽`,
		);
		for (const line of lines) {
			const [code, rest] = line.split("\t");
			assert.match(code, /^[bpmfdtnlgkhjqxzcsrywe;/][aviuo]{2}$/u);
			const words = rest.split(" ");
			assert.ok(
				words.length >= 1 && words.length <= SBB_BUCKET_LIMIT,
				`${schema} ${code} 候选数超限：${words.length}`,
			);
			let previousLength = 2;
			for (const word of words) {
				const length = [...word].length;
				assert.ok(
					length >= 2 && length <= 4,
					`${schema} ${code} 不得含五字及以上或单字：${word}`,
				);
				assert.ok(
					length >= previousLength,
					`${schema} ${code} 必须按 2→3→4 字词分层排序：${word}`,
				);
				previousLength = length;
			}
		}
	}
});

test("只读声辅辅审阅工具单槽诊断能识别标准四码压制与廉价短路径", () => {
	const results = analyzeSchemaSbb("snow_liandao", {
		code: "dia",
		minWeight: 50_000,
	});
	assert.equal(results.length, 1);
	const dia = results[0];
	assert.equal(dia.schema, "snow_liandao");
	assert.equal(dia.code, "dia");
	assert.equal(dia.current?.word, "大幅");
	assert.equal(dia.current?.inWhitelist, true);
	const [koo] = analyzeSchemaSbb("snow_liandao", { code: "koo" });
	assert.equal(koo.current?.word, "着实");
	assert.equal(koo.current?.suppressedBy?.word, "准时");
	assert.ok((koo.current?.stdRank ?? 0) >= 2);
	const duita = dia.alternatives.find((alt) => alt.word === "对他");
	assert.ok(duita?.cheapPath, "单槽诊断应标出「对他」的廉价短路径");
	assert.ok(
		duita.reasons.some((reason) => reason.startsWith("已有短路径:")),
		"单槽诊断理由应提示「对他」已有短路径",
	);
});

test("只读声辅辅审阅工具全槽推荐排除廉价短路径与非通用词", () => {
	const fullScan = analyzeSchemaSbb("snow_liandao", { minWeight: 50_000 });
	for (const slot of fullScan) {
		for (const alt of slot.alternatives) {
			assert.equal(
				alt.cheapPath,
				undefined,
				`全槽推荐 ${slot.code} 不得推荐廉价短路径词「${alt.word}」`,
			);
			assert.equal(
				alt.ssbClean,
				true,
				`全槽推荐 ${slot.code} 不得推荐未通过专名/模板过滤的词「${alt.word}」`,
			);
		}
	}
});
