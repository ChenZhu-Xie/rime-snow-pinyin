import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
	BASELINE_SCHEMAS,
	neutralFixed,
	neutralOwnership,
} from "./lib/connector-baseline-overlay";
import { rootPath } from "./lib/paths";

for (const schema of BASELINE_SCHEMAS) {
	test(`${schema} 隔离配置保留一简及符号位置，移除所有待分配汉字固顶`, () => {
		const source = readFileSync(rootPath(`${schema}.fixed.txt`), "utf8");
		const result = neutralFixed(source);
		const originalOnes = source
			.split(/\r?\n/)
			.filter((line) => /^[a-z]\t/.test(line));
		const rows = result.text
			.split("\n")
			.filter((line) => line && !line.startsWith("#"));
		expect(rows.filter((line) => /^[a-z]\t/.test(line))).toEqual(originalOnes);
		expect(originalOnes).toHaveLength(21);
		for (const row of rows.filter((line) => !/^[a-z]\t/.test(line)))
			expect(row.split("\t")[1]).toMatch(/^∅ (?:\d+|[A-Z] [a-z])$/);
		expect(rows.filter((row) => / [A-Z] [a-z]$/.test(row))).toHaveLength(26);
		expect(result.removed).toBeGreaterThan(400);
		expect(result.unpinned).toBeGreaterThan(0);
	});
}
test("旧归属清空但文件保留，非连接标点语义保留", () => {
	expect(
		neutralOwnership(
			"nW\t宁愿\t3\nd[\t但是\t2\n",
			"n;\t你的\t123\ttail\nnW\t宁愿\t111\tconnector\nd[\t但是\t222\tconnector\n",
		),
	).toEqual({ owners: "", easy: "n;\t你的\t123\ttail\n" });
});
test("未知输入不能静默归入被丢弃的低层", () => {
	expect(() => neutralFixed("# 新类型\nx\t和\n")).toThrow();
	expect(() => neutralOwnership("broken", "")).toThrow();
	expect(() => neutralOwnership("", "n;\t你的\tbad\ttail")).toThrow();
});
