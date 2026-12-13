import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, rootPath } from "./lib/paths";

test("离线研究的完整管线保留零收益旧桶，并拒绝跨源码混用候选", () => {
	mkdirSync(rootPath("output"), { recursive: true });
	const directory = mkdtempSync(rootPath("output/connector-review-fixture-")),
		samples = join(directory, "samples");
	mkdirSync(samples);
	const save = (file: string, data: unknown) =>
		writeFileSync(file, JSON.stringify(data) + "\n");
	const model = {
		sources: { "snow_pinyin.dict.yaml": "frozen" },
		limits: [],
		roles: {
			roles: [
				{ char: "是", readings: ["shi4"] },
				{ char: "上", readings: ["shang4"] },
			],
		},
		domains: [{ id: "fixture", segments: ["不是"] }],
		schemas: {
			fixture: {
				id: "rc26-shape",
				codes: ["b", "c"],
				coreCodes: ["b", "c"],
				keys: {
					"[": {
						default: "是",
						ordered: true,
						roles: [{ char: "是" }, { char: "上" }],
					},
				},
				owners: {},
				easy: {},
				menus: { "v\t是\tb": { 不是: 100 } },
			},
		},
	};
	save(join(directory, "model.json"), model);
	const manifest = {
		runtime: "1.17.0",
		collectionContract: "per-key-menu-v1",
		samplingOptions: { connector_mode: true },
		sessionPolicy: "isolated-per-request",
		sessionAudit: { requests: 1, isolatedOrderInvariant: true },
		exactCodes: true,
		sourceHashFormat: "utf8-lf-sha256",
		sources: model.sources,
		probes: [{ schema: "fixture" }],
	};
	save(join(samples, "manifest.json"), manifest);
	const records = [
		...[
			["b", "不"],
			["c", "是"],
		].flatMap(([code, text]) => [
			{ code, commit: null, candidates: [{ text, comment: "" }] },
			{ code: code + " ", commit: text, candidates: [] },
		]),
		...[
			["b[", "不是"],
			["c[", "是是"],
		].flatMap(([code, text]) => [
			{ code, commit: null, candidates: [{ text, comment: "__是" }] },
			{ code: code + " ", commit: text, candidates: [] },
		]),
		{ code: ";", commit: "的", candidates: [] },
		{ code: "/", commit: "了", candidates: [] },
	].map((row) => ({ schema: "fixture", ...row }));
	writeFileSync(
		join(samples, "observations.jsonl"),
		records.map((r) => JSON.stringify(r)).join("\n") + "\n",
	);
	mkdirSync(join(samples, "audit-original"));
	writeFileSync(
		join(samples, "audit-original/observations.jsonl"),
		"not a complete batch\n",
	);
	const run = () =>
		spawnSync(
			process.execPath,
			[
				rootPath("scripts/experiments/analyze-connector-review.ts"),
				"--directory",
				directory,
				"--minimum-entries",
				"1",
			],
			{ cwd: ROOT, encoding: "utf8" },
		);
	const result = run();
	expect(result.status, result.stderr).toBe(0);
	const report = JSON.parse(
		readFileSync(join(directory, "analysis-1.17.0/fixture.json"), "utf8"),
	);
	expect(report.calibrationMismatches).toBe(0);
	expect(report.domains).toEqual([
		{ id: "fixture", ordinary: 4, before: 3, after: 3, gain: 0 },
	]);
	expect(report.perKey.filter((k: any) => k.selected)).toEqual([]);
	save(join(samples, "manifest.json"), {
		...manifest,
		sources: { "snow_pinyin.dict.yaml": "different" },
	});
	const invalid = run();
	expect(invalid.status).not.toBe(0);
	expect(invalid.stderr).toContain("输入已变化");
	save(join(samples, "manifest.json"), {
		...manifest,
		collectionContract: "bare-final-menu",
	});
	const oldContract = run();
	expect(oldContract.status).not.toBe(0);
	expect(oldContract.stderr).toContain("禁止混入未读取逐键菜单的旧采集");
	save(join(samples, "manifest.json"), {
		...manifest,
		sessionPolicy: undefined,
		sessionAudit: { requests: 1, isolatedEqualsReused: true },
	});
	const reused = run();
	expect(reused.status).not.toBe(0);
	expect(reused.stderr).toContain("禁止使用长批次复用会话数据");
	save(join(samples, "manifest.json"), manifest);
	writeFileSync(
		join(samples, "observations.jsonl"),
		records
			.filter((row) => row.code !== "c[")
			.map((row) => JSON.stringify(row))
			.join("\n") + "\n",
	);
	const incomplete = run();
	expect(incomplete.status).not.toBe(0);
	expect(incomplete.stderr).toContain("缺连接请求");
});
