/** 汇总当前单字首选采集；8000 字与补查字分列，不把 NA 解释成输入法缺字。 */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { ALL_BENCHMARK_SCHEMES } from "../lib/benchmark-schemes";
import { benchmarkCharacters } from "../lib/benchmark-characters";
import { rootPath } from "../lib/paths";

const base = resolve(
	process.argv[2] ?? "output/character-current-no-selection",
);
const read = (path: string) =>
	readFileSync(path, "utf8").replace(/^\ufeff/, "");
const json = (path: string) => JSON.parse(read(path));
const frozen = benchmarkCharacters(
	read(rootPath("scripts/data/benchmark-character-frequency.tsv")),
);
const frozenSet = new Set(frozen.map((row) => row.text));
assert.equal(frozenSet.size, 8000);
const inputPath = join(base, "input.json");
const input = json(inputPath);
const results = [];
const details = ["方案\t字\t字集\t字频序\t首选输入\t输入键数"];
const missing = ["方案\t字\t字集\t字频序"];
let common: any;
for (const scheme of ALL_BENCHMARK_SCHEMES) {
	const directory = join(base, "run", scheme.schemaId);
	const audit = spawnSync(
		"bun",
		[rootPath("scripts/audit-character-conflict-probes.ts"), directory],
		{ stdio: "inherit", cwd: rootPath() },
	);
	assert.equal(audit.status, 0);
	const manifest = json(join(directory, "results/manifest.json"));
	assert.equal(
		manifest.queryOptions.character,
		input.schemas[scheme.schemaId].options?.character === true,
	);
	if (common) {
		assert.equal(manifest.fingerprint, common.fingerprint);
		assert.equal(manifest.revision, common.revision);
		assert.deepEqual(manifest.sources, common.sources);
	} else common = manifest;
	const data = json(join(directory, "audit.json")).results[0];
	const collection = json(join(directory, "report.json"));
	assert.equal(data.found, collection.found);
	assert.equal(
		data.targets,
		Object.keys(input.schemas[scheme.schemaId].targets).length,
	);
	const byText = new Map<string, any>(
		data.characters.map((row: any) => [row.text, row]),
	);
	const observations = read(join(directory, "results/observations.jsonl"));
	// 交叉检查所有已采集编码，防止某字实际曾获首选却漏挂在自身路径下。
	for (const line of observations.trimEnd().split("\n")) {
		const row = JSON.parse(line);
		const first = row.completed
			? row.commit || row.candidates[0]?.text
			: undefined;
		if (first && byText.has(first))
			assert.ok(
				byText.get(first).choice,
				`${scheme.schemaId}/${first} 在 ${row.code} 已获首选却未计入`,
			);
	}
	assert.equal(byText.size, data.targets);
	for (const { text } of frozen)
		assert.ok(byText.has(text), `${scheme.schemaId}/${text}`);
	const cohorts = [500, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 8000].map(
		(count) => {
			const absent = frozen
				.slice(0, count)
				.filter((row) => !byText.get(row.text).choice)
				.map((row) => row.text);
			return { count, found: count - absent.length, missing: absent };
		},
	);
	const extras = data.characters.filter((row: any) => !frozenSet.has(row.text));
	for (const row of data.characters) {
		const group = frozenSet.has(row.text) ? "8000字" : "补查";
		details.push(
			[
				scheme.shortName,
				row.text,
				group,
				row.rank,
				row.choice?.code ?? "NA",
				row.choice?.keys ?? "NA",
			].join("\t"),
		);
		if (!row.choice)
			missing.push([scheme.shortName, row.text, group, row.rank].join("\t"));
	}
	results.push({
		name: scheme.shortName,
		schema: scheme.schemaId,
		queryOptions: manifest.queryOptions,
		observationsSha256: createHash("sha256").update(observations).digest("hex"),
		cohorts,
		extras,
	});
}
const report = {
	contract: "character-first-choice-coverage-v1",
	revision: common.revision,
	fingerprint: common.fingerprint,
	sources: common.sources,
	inputSha256: createHash("sha256")
		.update(readFileSync(inputPath))
		.digest("hex"),
	results,
};
writeFileSync(
	join(base, "coverage.json"),
	JSON.stringify(report, null, 2) + "\n",
);
writeFileSync(join(base, "characters.tsv"), details.join("\n") + "\n");
writeFileSync(
	join(base, "missing-first-choice.tsv"),
	missing.join("\n") + "\n",
);
const lines = [
	"# 当前生产方案单字首选覆盖率",
	"",
	`生产来源提交：\`${common.revision}\`。全部方案使用同一部署指纹，逐字从空输入查询，不加载本机用户词典。`,
	"",
	"首选含直接上屏及完整输入后的第一候选，不允许翻页或数字选重。键数不含末尾确认空格；本报告评估首选覆盖率，不给出实际上屏总码长排名。NA 仅表示枚举路径中未找到首选，不能解释成输入法无法输入。无部件字额外枚举一至四位任意形辅。",
	"",
	`清韵单字模式：${input.schemas.snow_qingyun.options?.character === true ? "开启（沿用现有单字报告口径）" : "关闭（字词模式）"}；其余方案使用默认字词模式。`,
	"",
	"| 方案 | 8000 字有首选 | 未找到首选 | 补查字首选路径 |",
	"| --- | ---: | ---: | --- |",
	...results.map((row) => {
		const cohort = row.cohorts.at(-1)!;
		return `| ${row.name} | ${cohort.found} | ${cohort.missing.length} | ${row.extras.map((extra: any) => `${extra.text}：${extra.choice?.code ?? "NA"}`).join("；")} |`;
	}),
	"",
	"冰雪一拼尚未接入当前评测器；声笔小鹤、小鹤音形未在本轮复测，不用旧数据填充。逐字结果见 characters.tsv，未找到首选清单见 missing-first-choice.tsv，各字频范围结果及来源哈希见 coverage.json。",
];
writeFileSync(join(base, "coverage.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
