import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rootPath, ROOT } from "./lib/paths";

test("完整回放比较拒绝领域退步、覆盖变更和过期证明，并保留单片段损失", () => {
	mkdirSync(rootPath("output"), { recursive: true });
	const dir = mkdtempSync(rootPath("output/connector-flow-comparison-"));
	const schema = "snow_landao",
		runtime = "1.17.0";
	const save = (
		label: string,
		values: number[],
		ids = ["daily/0", "daily/1", "work/0"],
	) => {
		const report = {
			sessionPolicy: "isolated-per-request",
			schema,
			runtime,
			label,
			keys: values.reduce((a, b) => a + b, 0),
			contract: "fixture",
			replays: values.map((keys, i) => ({
				id: ids[i],
				text: ["不是", "也是", "我们"][i],
				keys,
			})),
		};
		const bytes =
			JSON.stringify({ corpusSha256: "frozen", reports: [report] }) + "\n";
		writeFileSync(join(dir, `${schema}-${label}-${runtime}.json`), bytes);
		writeFileSync(
			join(dir, `${schema}-${label}-${runtime}-replay-verification.json`),
			JSON.stringify({
				reportSha256: createHash("sha256").update(bytes).digest("hex"),
				corpusSha256: "frozen",
				results: [
					{
						schema,
						runtime,
						label,
						keys: report.keys,
						segments: report.replays.length,
						errors: 0,
					},
				],
			}),
		);
	};
	const run = () =>
		spawnSync(
			process.execPath,
			[
				rootPath("scripts/experiments/compare-connector-flow.ts"),
				dir,
				schema,
				runtime,
			],
			{ cwd: ROOT, encoding: "utf8" },
		);
	save("before", [5, 5, 5]);
	save("after", [6, 3, 5]);
	let result = run();
	expect(result.status, result.stderr).toBe(0);
	const report = JSON.parse(
		readFileSync(join(dir, `${schema}-comparison-${runtime}.json`), "utf8"),
	);
	expect(report.gain).toBe(1);
	expect(report.losses.map((row: any) => row.id)).toEqual(["daily/0"]);
	save("after", [4, 3, 6]);
	result = run();
	expect(result.status).not.toBe(0);
	expect(result.stderr).toContain("领域退步");
	save("after", [4, 3, 5], ["daily/0", "daily/1", "work/9"]);
	result = run();
	expect(result.status).not.toBe(0);
	expect(result.stderr).toContain("缺少同覆盖原片段");
	save("after", [4, 3, 5]);
	const file = join(dir, `${schema}-after-${runtime}.json`);
	writeFileSync(file, readFileSync(file, "utf8") + " ");
	result = run();
	expect(result.status).not.toBe(0);
	expect(result.stderr).toContain("完整回放证明与报告不匹配");
});
