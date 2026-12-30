import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./lib/paths";
import { LATENCY_CASES, SCHEMA_NAMES } from "./data/latency-cases";
import {
	evaluateLatencyBudget,
	type LatencyReport,
} from "./lib/latency-budget";
import { formatLatencySummary } from "./summarize-latency";

for (const schema of ["snow_liudao", "snow_chandao"])
	test(SCHEMA_NAMES[schema] + " 的括号查询保持待确认候选", () => {
		const item = LATENCY_CASES[schema].find(
			(item) => item.id === "adaptive-append-shi",
		)!;
		expect(item.keys).toBe("b[");
		expect(item.page).toBe("不是");
		expect(item.commit).toBeUndefined();
	});

test("十一套方案统一执行上游严格预算，逐项报告最小余量", () => {
	const summary: LatencyReport["summary"] = {};
	const base = { n: 199, p50: 5, p95: 12, p99: 20, max: 45 };
	for (const schema of Object.keys(SCHEMA_NAMES)) {
		summary[schema + "/repeat/feedback"] = { ...base };
		summary[schema + "/first/feedback"] = { ...base };
		for (const scenario of LATENCY_CASES[schema]) {
			const key = schema + "/repeat/" + scenario.id + "/";
			summary[key + "feedback"] = { ...base };
			const keys = scenario.keys.match(/\{[^{}]+\}|[^{}]/g) ?? [];
			keys.forEach((k, i) => {
				summary[key + "event:" + i + ":" + k] = { ...base };
			});
		}
	}
	const report = {
		summary,
		metadata: {
			rounds: 200,
			ref: "working-tree",
			platform: "linux",
			arch: "x64",
			commit: "test",
			casesSha256: new Bun.CryptoHasher("sha256")
				.update(JSON.stringify(LATENCY_CASES))
				.digest("hex"),
		},
	};
	const feedback = summary["snow_qingyun/repeat/feedback"];
	const event = summary["snow_huandao/repeat/dedup-shortcut-four/event:3:a"];
	feedback.p50 = 9.5;
	event.p99 = 40;
	expect(evaluateLatencyBudget(report).failures).toEqual([]);
	const rendered = formatLatencySummary(report);
	expect(rendered).toContain("冰雪清韵 | 9.50 | 10 | 0.50 | 余量偏小");
	expect(rendered).toContain("event:3:a | 40.00 | 50 | 10.00 | 正常");
	Object.assign(feedback, { p50: 10, p95: 25, p99: 50 });
	summary["snow_hepin/first/feedback"].max = 100;
	summary["snow_huandao/repeat/dedup-shortcut-four/feedback"].p99 = 50;
	event.p99 = 50.63;
	const { failures, peaks } = evaluateLatencyBudget(report);
	expect(failures).toHaveLength(6);
	expect(peaks.size).toBe(6);
	expect(formatLatencySummary(report)).toContain(
		"event:3:a | 50.63 | 50 | -0.63 | 超限或触线",
	);
});

test.skipIf(process.platform === "win32")(
	"初始化失败时等待控制台结束，保留错误及退出前的日志",
	() => {
		const dir = mkdtempSync(join(tmpdir(), "snow-failure-log-"));
		try {
			const binary = join(dir, "console");
			const shared = join(dir, "shared");
			mkdirSync(join(shared, "opencc"), { recursive: true });
			writeFileSync(
				binary,
				`#!/usr/bin/env bun
import { createInterface } from "node:readline";
console.error("初始化日志");
process.on("SIGTERM", () => {
  console.error("退出前的最后一条日志");
  process.exit(0);
});
for await (const line of createInterface({ input: process.stdin })) {
  if (line === "print schema list") {
    console.log("Lua audit error: 模拟初始化失败");
    console.log("current schema: [snow_sipin]");
  }
}
`,
			);
			chmodSync(binary, 0o755);
			const output = join(dir, "output");
			const result = spawnSync(
				process.execPath,
				[
					join(ROOT, "scripts/benchmark-latency.ts"),
					"sipin",
					"--case",
					"^single$",
					"--rounds",
					"2",
					"--console",
					binary,
					"--shared-data",
					shared,
					"--output-dir",
					output,
				],
				{ cwd: ROOT, encoding: "utf8", timeout: 20_000 },
			);
			expect(result.error).toBeUndefined();
			expect(result.status).toBe(1);
			const log = readFileSync(join(output, "snow_sipin.log"), "utf8");
			expect(log).toContain("初始化日志");
			expect(log).toContain("模拟初始化失败");
			expect(log).toContain("退出前的最后一条日志");
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	},
	30_000,
);

test("经典双拼保留原交互和上屏目标，补辅按现行键位输入", () => {
	for (const schema of ["snow_jiandao", "snow_sanpin"]) {
		const rows = LATENCY_CASES[schema];
		const cases = new Map(rows.map((row) => [row.id, row]));
		expect(cases.size).toBe(rows.length);
		const shape = schema === "snow_jiandao";
		for (const [id, page] of Object.entries({
			radical: "琰",
			double: "冰雪",
			triple: "输入法",
			four: "充满希望",
			long: "中华人民共和国",
			editing: "冰雪",
			...(shape
				? {
						"single-shape": "冰",
						"dense-prefix": "目的地",
						"long-shape": "科学发展观",
						mixed: "输入法",
					}
				: { single: "冰" }),
		}))
			expect(cases.get(id)?.page).toBe(page);
		expect(cases.get("paging")?.keys).toContain("{Page_Down}{Page_Up}");
		expect(cases.get("editing")?.keys).toEndWith("{BackSpace}");
		expect(cases.get("popping")?.commit).toBe(shape ? "科学发展观" : "冰雪");
		expect(cases.get("buffered")).toMatchObject({
			options: ["buffered"],
			commit: "冰雪输入法",
		});
		// 四声母的冷态首选是「我们希望」。键道补「满、望」的形，三拼先补「充」的韵，再补「满、希」的调以避开「王莽新朝」。
		expect(cases.get("sentence")?.keys).toStartWith(
			shape ? "wmxwao " : "wYmxwui ",
		);
		expect(cases.get("sentence")?.commit).toBe(
			"充满希望的跋涉比到达目的地更能给人乐趣。",
		);
	}
	expect(LATENCY_CASES.snow_qingyun).toContainEqual(
		expect.objectContaining({ id: "radical", keys: "`wangyan", page: "琰" }),
	);
});
