import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
	buildCurrentBenchmark,
	currentLayoutIds,
	orderCurrentSchemes,
	validateProductionContracts,
	writeCurrentBenchmarkReport,
} from "./lib/current-layout-benchmark";
import {
	currentV7Metrics,
	loadCurrentV7,
	validateCurrentV7,
} from "./lib/current-ckt61-v7";
import { readmeBenchmarkRows } from "./lib/readme-benchmark-rows";
import { rootPath } from "./lib/paths";

const hash = (value: string | Buffer) =>
	createHash("sha256").update(value).digest("hex");
if (!process.argv[2])
	throw new Error(
		"用法：bun scripts/import-expanded-benchmark.ts <a7_CKT_R11.html>",
	);
const html = readFileSync(process.argv[2]);
const digest = hash(html);
assert.equal(
	digest,
	"478c9b0ad54ec330cec585b96ddd02b5ab1e9e6299c9f43c43976300459e3313",
	"请使用已核验的 R11 页面",
);
const encoded = html
	.toString()
	.match(/<script id="payload"[^>]*>([\s\S]*?)<\/script>/u);
assert.ok(encoded);
const payload = JSON.parse(
	gunzipSync(Buffer.from(encoded[1], "base64")).toString(),
);
// 只冻结日常文稿中各音节和标点的次数，供无调布局按本地拼写规则复算。
const daily = payload.macroxue.corpora.daily;
const counts: Record<string, number> = {};
for (const token of daily.tokens) {
	const key = token.pinyin ?? token.key;
	assert.match(key, /^(?:[a-z]+|[,.])$/u);
	counts[key] = (counts[key] ?? 0) + 1;
}
assert.equal(
	Object.values(counts).reduce((n, x) => n + x, 0),
	1129,
);
const path = rootPath("reports/shenyun-comparison.json");
const old = JSON.parse(readFileSync(path, "utf8"));
const added = ["Chandao", "Liudao", "Zhu"] as const;
assert.deepEqual(payload.cktV52.references, old.references);
const snapshot = buildCurrentBenchmark(payload, digest, old, added);
const v7 = loadCurrentV7();
snapshot.sourcesByScheme = structuredClone(old.sourcesByScheme);
for (const scheme of added) {
	const id = currentLayoutIds[scheme];
	const published = payload.cktV61.schemes[id];
	assert.equal(published.version, v7.version);
	assert.equal(published.correction, v7.correction);
	const internal =
		payload.tonedContractBenchmark.schemes.research[id]?.layoutId ?? id;
	assert.equal(
		internal,
		{
			Chandao: "COL10-2330-65d506a4",
			Liudao: "WSX5P-2323-ec5d877c3915",
			Zhu: id,
		}[scheme],
	);
	snapshot.sourcesByScheme[scheme] = {
		sourceSha256: digest,
		layoutId: id,
		internalLayoutId: internal,
	};
	snapshot.native[scheme] ??= {};
	snapshot.native[scheme].cktV61 = published;
	v7.sources[scheme + "/exeHash"] = published.exeHash;
	v7.sources[scheme + "/a7_CKT_R11.html"] = digest;
	const ids: string[] = [];
	for (const [key, schema, name] of scheme === "Zhu"
		? [
				["keytao", "zhudao", "冰雪竹道"],
				["sanpin", "zhupin", "冰雪竹拼"],
			]
		: [
				[
					"keytao",
					scheme.toLowerCase(),
					scheme === "Chandao" ? "冰雪蝉道" : "冰雪柳道",
				],
			]) {
		const { tracks, feeComponents, score, scenarios, policy } =
			published.members?.[key] ?? published;
		assert.deepEqual(
			policy,
			snapshot.contracts[scheme].policies?.candidate[key] ??
				snapshot.contracts[scheme].wordAuxiliaryPolicy,
		);
		assert.ok(Math.abs(score - scenarios[1]) < 1e-12);
		ids.push(schema);
		v7.members[schema] = {
			schema: "snow_" + schema,
			name,
			layout: id,
			profile: published.profile,
			policy: Object.values(policy).join("/"),
			q: published.q,
			tracks,
			feeComponents,
			score: scenarios[1],
			scenarios,
		};
	}
	v7.layoutMembers[scheme] = ids;
}
validateCurrentV7(v7, currentLayoutIds);
validateProductionContracts(snapshot);
Object.assign(snapshot.metrics, currentV7Metrics(v7));
const entry = payload.entries.find(
	(e: { id: string }) => e.id === currentLayoutIds.Zhu,
);
const audits = snapshot.v4Audits;
for (const mode of ["keytao", "sanpin"]) {
	for (const kind of ["character", "word2", "word3", "word4"]) {
		const label = kind === "character" ? "char" : kind;
		const t = snapshot.details.Zhu.adaptedV4[mode][kind];
		audits.weightedNonfirstRates[mode][label].Zhu = t.selectionRate;
		const staged = audits.stagedResidualNonfirstRates[mode][label];
		staged.afterZeroAux.Zhu = t.firstAuxRate;
		staged.afterOneAux.Zhu = t.secondAuxRate;
		staged.afterTwoAux.Zhu = t.selectionRate;
		if (kind !== "character")
			audits.terminalWordCollisionBuckets[mode][kind].Zhu =
				entry.terminalBucketAudit[mode][kind];
	}
}
const { displacedInitials: d, displacedVowels: v } =
	entry.productionCandidateMetrics;
const displaced = (keys: string) =>
	[...keys].filter((k) => entry.initialMap[k] !== k).length;
snapshot.metrics.initialDisorderAIDV.Zhu = [
	d + displaced("AEOYW"),
	d + displaced("YW"),
	d,
	v,
];
snapshot.metrics.soundRhymeDisorder.Zhu = [d, v];
snapshot.metrics.flyingKeyComponents.Zhu = Object.values(
	entry.readmeBenchmarkMetrics.flyingKeyComponents,
);
snapshot.columnOrder = orderCurrentSchemes(Object.keys(currentLayoutIds));
snapshot.rankingPolicy = old.rankingPolicy;
snapshot.sourceSha256 = old.sourceSha256;
snapshot.sourcePolicy =
	"各列 R11 页面摘要见 sourcesByScheme。带调主码配纯形辅，无调列汇总形辅和调辅。v5.2 按同一组 S005 逐轨耗时归一化，竹系发布原分另存于 details.Zhu.publishedV52。缺测保留 null。";
snapshot.supplement = old.supplement;
snapshot.date = "2026-12-30";
for (const scheme of Object.keys(old.layoutIds).filter(
	(s) => !added.some((a) => a === s),
))
	for (const key of Object.keys(old.metrics))
		assert.deepEqual(
			snapshot.metrics[key][scheme],
			old.metrics[key][scheme],
			key + "/" + scheme,
		);
if (!old.layoutIds.Zhu) {
	const report = readFileSync(
		rootPath("reports/shenyun-comparison.md"),
		"utf8",
	).replaceAll("\r\n", "\n");
	const markdown = report.slice(
		report.lastIndexOf("<!-- current-layout-benchmark:"),
	);
	delete old.comparisonHistory;
	snapshot.comparisonHistory.push({
		sourceCommit: "b061220a6cf0f8e8ff879e26b1c70f0f8c731f26",
		layoutIds: old.layoutIds,
		markdown,
		markdownSha256: hash(markdown),
		snapshot: old,
		snapshotSha256: hash(JSON.stringify(old)),
	});
}
writeFileSync(
	rootPath("scripts/data/current-ckt61-v7.json"),
	execFileSync(
		"bun",
		["x", "biome", "format", "--stdin-file-path=data/current-ckt61-v7.json"],
		{ cwd: rootPath("scripts"), input: JSON.stringify(v7) },
	),
);
writeFileSync(path, JSON.stringify(snapshot, null, 2) + "\n");
writeFileSync(
	rootPath("scripts/data/daily-syllable-counts.json"),
	JSON.stringify(
		{ sourceSha256: digest, textSha256: daily.textSha256, counts },
		null,
		"\t",
	) + "\n",
);
writeCurrentBenchmarkReport(readmeBenchmarkRows);
