import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rootPath, ROOT } from "./lib/paths";
test("真实后继边界节省一个确认键，残留菜单不同则必须保留空格", () => {
	mkdirSync(rootPath("output"), { recursive: true });
	const dir = mkdtempSync(rootPath("output/connector-flow-fixture-")),
		samples = join(dir, "samples");
	mkdirSync(samples);
	const save = (name: string, data: unknown) =>
		writeFileSync(join(dir, name), JSON.stringify(data) + "\n");
	const tokens = [
		{
			word: "不是",
			input: "b[ ",
			raw: "b[",
			cost: 3,
			instant: false,
			next: "b",
		},
		{ word: "不是", input: "b[ ", raw: "b[", cost: 3, instant: false },
	];
	save("plan.json", {
		contract: "fixture",
		runtime: "1.17.0",
		sourceFingerprint: { "snow.schema.yaml": "frozen" },
		schemas: {
			fixture: {
				cases: [
					{ id: "fixture/0", text: "不是不是", before: { cost: 6, tokens } },
				],
			},
		},
	});
	save("samples/manifest.json", {
		runtime: "1.17.0",
		revision: "fixture",
		sources: { "snow.schema.yaml": "frozen" },
		collectionContract: "per-key-menu-v1",
		sessionAudit: { isolatedEqualsReused: true },
		probes: [{ schema: "fixture" }],
	});
	const rows = [
		{
			code: "b[",
			commit: null,
			preedit: "b·[",
			candidates: [{ text: "不是" }],
		},
		{ code: "b[ ", commit: "不是", preedit: null, candidates: [] },
		{ code: "b", commit: null, preedit: "b", candidates: [{ text: "不" }] },
		{ code: "b[b", commit: "不是", preedit: "b", candidates: [{ text: "不" }] },
	].map((row) => ({ schema: "fixture", ...row }));
	const records = () =>
		writeFileSync(
			join(samples, "observations.jsonl"),
			rows.map((row) => JSON.stringify(row)).join("\n") + "\n",
		);
	records();
	const run = () =>
		spawnSync(
			process.execPath,
			[
				rootPath("scripts/experiments/check-connector-flow.ts"),
				join(dir, "plan.json"),
				samples,
				"before",
				"1.17.0",
			],
			{ cwd: ROOT, encoding: "utf8" },
		);
	expect(run().status).toBe(0);
	let r = JSON.parse(readFileSync(join(dir, "before-1.17.0.json"), "utf8"))
		.reports[0];
	expect(r.keys).toBe(5);
	expect(r.replays[0].input).toBe("b[b[ ");
	rows[3].candidates = [{ text: "别" }];
	records();
	expect(run().status).toBe(0);
	r = JSON.parse(readFileSync(join(dir, "before-1.17.0.json"), "utf8"))
		.reports[0];
	expect(r.keys).toBe(6);
	expect(r.saved).toBe(0);
});
