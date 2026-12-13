import { expect, test } from "bun:test";
import {
	mkdtempSync,
	mkdirSync,
	writeFileSync,
	readFileSync,
	existsSync,
} from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, rootPath } from "./lib/paths";

test("普通路径裁剪须覆盖同码的每个目标，且只采用完整上屏的成本", () => {
	mkdirSync(rootPath("output"), { recursive: true });
	const dir = mkdtempSync(rootPath("output/connector-normal-fixture-"));
	const schemas = ["snow_hedao", "snow_hepin", "snow_huandao"];
	const sources = { "snow_pinyin.dict.yaml": "frozen" };
	const save = (path: string, value: unknown) =>
		writeFileSync(join(dir, path), JSON.stringify(value) + "\n");
	save("model.json", {
		sources,
		limits: [],
		domains: [{ segments: ["你好再见"] }],
		schemas: Object.fromEntries(
			schemas.map((s) => [s, { codes: ["aa", "bb", "ccc"] }]),
		),
	});
	save("normal-code-targets.json", {
		sources,
		schemas: Object.fromEntries(
			schemas.map((s) => [
				s,
				{ aa: ["你好"], bb: ["你好", "再见"], ccc: ["再见"] },
			]),
		),
	});
	mkdirSync(join(dir, "samples"));
	save("samples/manifest.json", {
		runtime: "1.17.0",
		collectionContract: "per-key-menu-v1",
		sessionPolicy: "isolated-per-request",
		sessionAudit: { isolatedOrderInvariant: true },
		sources,
	});
	const facts = [
		{ code: "n", commit: "你", candidates: [], preedit: null },
		{ code: "h", commit: "好", candidates: [], preedit: null },
		// 已经上屏的部分不能当作整个输入都已结束。
		{ code: "z", commit: "再见", candidates: [], preedit: "续" },
	];
	const records = () =>
		writeFileSync(
			join(dir, "samples/observations.jsonl"),
			schemas
				.flatMap((schema) =>
					facts.map((row) => JSON.stringify({ schema, ...row })),
				)
				.join("\n") + "\n",
		);
	const run = () =>
		spawnSync(
			process.execPath,
			[
				rootPath("scripts/experiments/prepare-connector-normal-batch.ts"),
				dir,
				"1.17.0",
				"100",
			],
			{ cwd: ROOT, encoding: "utf8" },
		);
	records();
	let result = run();
	expect(result.status, result.stderr).toBe(0);
	let proof = JSON.parse(
		readFileSync(join(dir, "normal-1.17.0/proof.json"), "utf8"),
	);
	for (const schema of schemas) {
		expect(proof.schemas[schema].pruned.map((r: any) => r.code)).toEqual([
			"aa",
		]);
		expect(proof.schemas[schema].pending).toBe(2);
	}
	expect(existsSync(join(dir, "normal-1.17.0/model.json"))).toBe(false);
	// 在途码仅跳过重复调度，不能把它们作为已完成结果。
	save("inflight.json", {
		schemas: Object.fromEntries(
			schemas.map((schema) => [
				schema,
				{ runtimeCodes: { "1.17.0": ["bb", "bb ", "ccc", "ccc "] } },
			]),
		),
	});
	const inflight = spawnSync(
		process.execPath,
		[
			rootPath("scripts/experiments/prepare-connector-normal-batch.ts"),
			dir,
			"1.17.0",
			"100",
			join(dir, "inflight.json"),
		],
		{ cwd: ROOT, encoding: "utf8" },
	);
	expect(inflight.status, inflight.stderr).toBe(0);
	proof = JSON.parse(
		readFileSync(join(dir, "normal-1.17.0/proof.json"), "utf8"),
	);
	for (const schema of schemas) {
		expect(proof.schemas[schema].pending).toBe(2);
		expect(proof.schemas[schema].held).toBe(2);
		expect(proof.schemas[schema].selected).toEqual([]);
	}
	expect(existsSync(join(dir, "normal-1.17.0/model.json"))).toBe(false);
	facts.push({ code: "rrr", commit: "再见", candidates: [], preedit: null });
	records();
	result = run();
	expect(result.status, result.stderr).toBe(0);
	proof = JSON.parse(
		readFileSync(join(dir, "normal-1.17.0/proof.json"), "utf8"),
	);
	for (const schema of schemas) {
		expect(proof.schemas[schema].pruned.map((r: any) => r.code)).toEqual([
			"aa",
			"ccc",
		]);
		expect(proof.schemas[schema].selected.map((r: any) => r.code)).toEqual([
			"bb",
		]);
	}
	// 只有唯一未决码也获得真实预览和确认后，才能输出完整模型。
	facts.push({
		code: "bb",
		commit: "",
		candidates: [{ text: "你好" }] as any,
		preedit: null,
	});
	facts.push({ code: "bb ", commit: "你好", candidates: [], preedit: null });
	records();
	result = run();
	expect(result.status, result.stderr).toBe(0);
	expect(existsSync(join(dir, "normal-1.17.0/model.json"))).toBe(true);
	facts.splice(-2);
	records();
	result = run();
	expect(result.status, result.stderr).toBe(0);
	expect(existsSync(join(dir, "normal-1.17.0/model.json"))).toBe(false);
});
