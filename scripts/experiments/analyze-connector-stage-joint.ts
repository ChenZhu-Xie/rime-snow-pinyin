/** 联合分配诊断；未观测的默认追加显式列缺，不输出收益结论。 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { BASELINE_SCHEMAS } from "../lib/connector-baseline-overlay";
import {
	invariantObservations,
	observedStageInputs,
} from "../lib/connector-stage-observations";
import {
	jointMatchedSlots,
	jointOwnershipText,
} from "../lib/connector-stage-index";
import { allocateConnectorStages } from "../lib/connector-stage-review";
import {
	reviewFirst,
	reviewMenu,
	reviewPools,
	type ReviewSchema,
} from "../lib/connector-review";
import { rootPath } from "../lib/paths";

const [modelArg, auditArg, overlayArg, outputArg] = process.argv.slice(2);
assert(
	modelArg && auditArg && overlayArg && outputArg,
	"需要 model、审计目录、覆盖层目录、输出文件",
);
const audit = resolve(auditArg),
	output = resolve(outputArg);
assert(!existsSync(output), "禁止覆盖旧报告");
const sha = (text: string | Buffer) =>
	createHash("sha256").update(text).digest("hex");
const evidence: Record<string, string> = {};
const read = (file: string) => {
	const bytes = readFileSync(file);
	evidence[resolve(file)] = sha(bytes);
	return bytes.toString("utf8");
};
const model = JSON.parse(read(resolve(modelArg)));
const overlay = JSON.parse(read(join(resolve(overlayArg), "manifest.json")));
assert.equal(overlay.contract, "connector-neutral-overlay-v1");
for (const [file, hash] of Object.entries(model.sources))
	assert.equal(
		sha(readFileSync(rootPath(file), "utf8").replaceAll("\r\n", "\n")),
		hash,
		`源模型变化：${file}`,
	);
read(join(audit, "stage-paired.py"));
read(join(audit, "stage-batch.py"));
const reports = [];
for (const schema of BASELINE_SCHEMAS) {
	const config: ReviewSchema = {
		...model.schemas[schema],
		owners: {},
		easy: {},
	};
	for (const line of read(
		join(resolve(overlayArg), `lua/snow/easy_shortcuts/${schema}.txt`),
	).split(/\r?\n/)) {
		const [code, word] = line.split("\t");
		if (code && word && !code.startsWith("#")) config.easy[word] = code;
	}
	const collect = (prefix: string, requested: string[]) => {
		const samples = ["forward", "reverse"].map((order) => {
			const dir = join(audit, `${prefix}-${schema}-${order}`);
			for (const entry of overlay.files)
				assert.equal(
					sha(read(join(dir, "data", entry.path))),
					entry.overlaySha256,
					entry.path,
				);
			for (const [file, hash] of Object.entries(model.sources))
				if (file.startsWith("lua/") && file.endsWith(".lua"))
					assert.equal(
						sha(read(join(dir, "data", file)).replaceAll("\r\n", "\n")),
						hash,
						file,
					);
			const sample = JSON.parse(read(join(dir, "observations.json")));
			assert.equal(sample.version, "1.17.0");
			assert.equal(sha(readFileSync(sample.dll)), sample.dllSha256);
			return sample;
		});
		return invariantObservations(samples[0].rows, samples[1].rows, requested);
	};
	const one = {
		...config,
		codes: config.codes.filter((c) => c.length === 1),
		coreCodes: config.coreCodes.filter((c) => c.length === 1),
	};
	const oneRequests = [
		...new Set([
			...one.coreCodes.flatMap((core) =>
				["", ...Object.keys(config.keys).map((k) => k.toUpperCase())].flatMap(
					(suffix) => [core + suffix, core + suffix + " "],
				),
			),
			";",
			"; ",
			"/",
			"/ ",
		]),
	];
	const oneObserved = collect("stage-one", oneRequests);
	const first = observedStageInputs(one, oneObserved);
	assert.equal(first.mismatches.length, 0);
	const bracketRequests = config.coreCodes
		.filter((c) => c.length === 2)
		.flatMap((c) => [c + "[", c + "[ "]);
	const bracket = collect("stage-two-bracket", bracketRequests);
	const indexes = new Map(
		Object.keys(config.keys).map((key) => {
			const file = `lua/snow/connectors/${schema}_${key}.txt`;
			const text = read(rootPath(file));
			// 运行时确实读取隔离副本中的相同索引。
			for (const order of ["forward", "reverse"])
				assert.equal(
					read(join(audit, `stage-two-bracket-${schema}-${order}/data`, file)),
					text,
				);
			return [key, text];
		}),
	);
	const second = jointMatchedSlots(config, indexes, bracket);
	const slots = [...first.slots, ...second.slots];
	const plan = allocateConnectorStages(slots);
	const ownershipText = jointOwnershipText(slots, plan.selected);
	const pools = new Map(
		Object.keys(config.keys).map((key) => [key, reviewPools(config, key)]),
	);
	const changes = plan.selected
		.filter((entry) => entry.stage === "uppercase")
		.flatMap((entry) => {
			const core = entry.code.slice(0, -1),
				key = entry.code.slice(-1).toLowerCase();
			const before =
				core.length === 1
					? oneObserved.get(entry.code)!.candidates[0].text
					: reviewFirst(
							reviewMenu(pools.get(key)!, config.keys[key], core),
							core,
							key,
							config,
						)?.word;
			return before === entry.word
				? []
				: [
						{
							code: entry.code,
							before,
							after: entry.word,
							beforeSource: core.length === 1 ? "native" : "index-model",
						},
					];
		});
	reports.push({
		schema,
		...second,
		slots: undefined,
		...plan,
		changes,
		ownershipText,
	});
}
writeFileSync(
	output,
	JSON.stringify(
		{
			status: "partial-joint-plan-missing-two-core-fallbacks",
			reports,
			evidence,
			limits: [
				"二键默认追加未测，不是完整联合方案",
				"二键匹配候选已对照运行时索引，归属重排仍需原生验证",
				"不安排二三简固顶，不计算省键率",
			],
		},
		null,
		2,
	) + "\n",
);
console.log(
	JSON.stringify(
		reports.map((r) => ({
			schema: r.schema,
			verifiedMenus: r.verifiedMenus,
			missingFallbacks: r.missingFallbacks.length,
			blocked: r.blocked.length,
			changes: r.changes.length,
			oneCoreChanges: r.changes.filter((c) => c.code.length === 2),
		})),
		null,
		2,
	),
);
