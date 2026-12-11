/** 汇总后封存小体积来源证据；完整观测和逐行路径仍留在本地批次。 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ALL_BENCHMARK_SCHEMES } from "../lib/benchmark-schemes";
import { rootPath } from "../lib/paths";

const base = resolve(process.argv[2] ?? "output/current-5500");
const bytes = (path: string) => readFileSync(path);
const sha = (path: string) =>
	createHash("sha256").update(bytes(path)).digest("hex");
const json = (path: string) => JSON.parse(bytes(path).toString("utf8"));
const results = json(join(base, "results.json"));
assert.equal(results.contract, "mixed-5500-physical-v1");
const ids = [
	...ALL_BENCHMARK_SCHEMES.map((scheme) => scheme.id),
	"sbxh",
	"flypy",
];
assert.deepEqual(Object.keys(results.schemes), ids);
const artifacts = Object.fromEntries(
	ids.map((id) => {
		const summary = json(join(base, `${id}-summary.json`));
		assert.equal(summary.sampleSha256, results.schemes[id].sampleSha256);
		assert.equal(
			summary.summaries.reduce(
				(n: number, scene: any) => n + scene.characters,
				0,
			),
			5500,
		);
		assert.ok(
			summary.summaries.every((scene: any) => scene.excluded.length === 0),
		);
		const replay =
			id === "flypy"
				? undefined
				: json(join(base, `${id}-replay-validation.json`));
		if (replay) {
			assert.deepEqual(replay.failures, []);
			assert.equal(replay.sourceSampleSha256, summary.sampleSha256);
		}
		return [
			id,
			{
				summarySha256: sha(join(base, `${id}-summary.json`)),
				pathsSha256: sha(join(base, `${id}-paths.jsonl`)),
				independentReplay: replay && {
					tested: replay.tested,
					failures: replay.failures.length,
					sha256: sha(join(base, `${id}-replay-validation.json`)),
				},
				engineEvidence: summary.evidence,
			},
		];
	}),
);
const internalIds = ALL_BENCHMARK_SCHEMES.map((scheme) => scheme.id);
const profiles = internalIds.flatMap((id) =>
	["boundary", "preview"].flatMap((kind) => {
		const path = join(base, `${id}-${kind}-profile.json`);
		return existsSync(path) ? [{ kind, sha256: sha(path), ...json(path) }] : [];
	}),
);
assert.ok(
	profiles.some((profile) => profile.kind === "boundary"),
	"先完成独立耗时对照",
);
assert.ok(
	profiles.some((profile) => profile.kind === "preview"),
	"先完成预览续按实验",
);
assert.ok(profiles.every((profile) => profile.unchanged === true));
const production = json(join(base, "production-inputs.json"));
assert.equal(
	sha(join(base, "production-inputs.json")),
	results.inputManifestSha256,
);
const evidence = {
	contract: "mixed-5500-evidence-v1",
	productionCommit: results.sourceCommit,
	resultSha256: sha(join(base, "results.json")),
	definition:
		"十二套同语料摘要；十一套真实Rime完整回放；清风版为静态官方码表模型。性能对照不与采集并行，全部轮次保留，不外推全程。",
	productionInputManifestSha256: results.inputManifestSha256,
	productionInputManifest: production,
	executionInputManifest: json(join(base, "execution-inputs.json")),
	externalInputManifest: json(join(base, "external-inputs.json")),
	artifacts,
	profiles,
	prefixInferenceAudit: json(join(base, "prefix-inference-audit.json")),
	baselineAudits: [
		"baseline-audit-nov26.json",
		"baseline-audit-dec03.json",
	].map((name) => ({
		name,
		sha256: sha(join(base, name)),
		...json(join(base, name)),
	})),
};
writeFileSync(
	rootPath("reports/5500字_当前生产方案复测_来源与提速证据.json"),
	JSON.stringify(evidence, null, 2) + "\n",
);
console.log(`已封存十二套来源、回放、${profiles.length} 组耗时对照及前缀审计`);
