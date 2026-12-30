import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { countBenchmarkKeys } from "./lib/benchmark-key-counts";
import { benchmarkReplay } from "./lib/benchmark-replay";
import { rootPath } from "./lib/paths";

// 读取已独立回放的局部批次，不修改运行中的评测目录。
const [base, revision, ...ids] = process.argv.slice(2);
assert.ok(
	base && /^[a-f0-9]{7,40}$/u.test(revision) && ids.length,
	"用法：bun scripts/import-readme-heatmaps.ts <批次目录> <源码提交> <方案...>",
);
const path = rootPath("reports/readme-5500-supplement.json");
const data = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
const target = JSON.parse(
	readFileSync(rootPath("reports/5500字_当前生产方案复测.json"), "utf8"),
).schemes.liandao.sampleSha256;
const hash = (input: Buffer | string) =>
	createHash("sha256").update(input).digest("hex");
const digest = (file: string) => hash(readFileSync(join(base, file)));
const manifest: Record<string, string> = JSON.parse(
	readFileSync(join(base, "production-inputs.json"), "utf8"),
).files;
const sourceCommit = execFileSync(
	"git",
	["rev-parse", "--verify", revision + "^{commit}"],
	{ encoding: "utf8", cwd: rootPath() },
).trim();
for (const id of ids) {
	assert.ok(["zhudao", "zhupin", "liudao", "chandao", "liandao"].includes(id));
	const inputs: Record<string, string> = {};
	for (const suffix of ["schema.yaml", "fixed.txt"]) {
		const file = "snow_" + id + "." + suffix;
		const matches = Object.entries(manifest).filter(
			([key]) => key.split(/[\\/]/u).at(-1) === file,
		);
		assert.equal(matches.length, 1, file);
		const original = execFileSync("git", ["show", sourceCommit + ":" + file], {
			cwd: rootPath(),
			maxBuffer: 16 * 1024 * 1024,
		});
		const expected = matches[0][1];
		assert.ok(
			[
				hash(original),
				hash(original.toString().replaceAll("\n", "\r\n")),
			].includes(expected),
			file,
		);
		inputs[file] = expected;
	}
	const read = (suffix: string) =>
		readFileSync(join(base, id + "-" + suffix), "utf8");
	const summary = JSON.parse(read("summary.json"));
	const replay = JSON.parse(read("replay-validation.json"));
	assert.equal(summary.id, id);
	assert.equal(replay.id, id);
	assert.equal(summary.sampleSha256, target);
	assert.equal(replay.sourceSampleSha256, target);
	assert.deepEqual(replay.failures, []);
	assert.equal(summary.summaries.length, 11);
	const rows = read("paths.jsonl")
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.equal(replay.tested, rows.length);
	const codes = rows.flatMap((row) => {
		assert.equal(
			row.tokens.map((t: { word: string }) => t.word).join(""),
			row.text,
		);
		const input = benchmarkReplay(row).map(([, code]) => code);
		assert.equal(countBenchmarkKeys(input).keys, row.keys);
		return input;
	});
	const total = countBenchmarkKeys(codes);
	let keys = 0;
	for (const scene of summary.summaries) {
		assert.equal(scene.characters, 500);
		assert.deepEqual(scene.excluded, []);
		keys += scene.keys;
	}
	assert.equal(total.keys, keys);
	data[id] = {
		name: summary.name,
		sourceCommit,
		inputs,
		sampleSha256: target,
		manifestSha256: digest("production-inputs.json"),
		pathsSha256: digest(id + "-paths.jsonl"),
		replay,
		total,
	};
	console.log(summary.name, total.keys);
}
writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
