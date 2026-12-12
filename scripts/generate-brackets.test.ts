import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { bracketSchemas, bracketSingleCodes } from "./generate-brackets";
import { rootPath } from "./lib/paths";
import { validateBracketSetting } from "./lib/bracket-settings";

test("可配置连接桶支持同桶竞争、明确读音与独立默认字，拒绝遗漏或重复角色", () => {
	const setting = {
		default: "是",
		roles: [
			{ char: "是", readings: ["shi4"] },
			{ char: "个", readings: ["ge4", "ge5"] },
			{ char: "边", readings: ["bian1"] },
			{ char: "上", readings: ["shang4"] },
		],
		buckets: [["是", "个", "边"], ["上"]],
	};
	expect(() => validateBracketSetting(setting)).not.toThrow();
	expect(() =>
		validateBracketSetting({ ...setting, buckets: [["是", "个"], ["边"]] }),
	).toThrow("一一对应");
	expect(() =>
		validateBracketSetting({
			...setting,
			buckets: [
				["是", "个", "边"],
				["上", "个"],
			],
		}),
	).toThrow("多个桶");
	expect(() =>
		validateBracketSetting({
			...setting,
			roles: [{ char: "是", readings: [] }],
			buckets: [["是"]],
		}),
	).toThrow("合法读音");
});

test("五套 21×21 单字 [ 路由按实际布局及辅码生成，不借用其他方案的物理码", () => {
	for (const [id, leaf] of [
		["oc21-shape", "bhvuio"],
		["oc21-tone", "bhavui"],
		["classic-shape", "bjvuio"],
		["classic-tone", "bjavui"],
		["liandao", "bwvuio"],
	] as const)
		expect(
			bracketSingleCodes(id, "不", "bu4").some((code) => code.startsWith(leaf)),
		).toBe(true);
	expect(Object.keys(bracketSchemas)).toHaveLength(5);
});

test("单字 [ 读音叶索引能区分标准码和同音异形，不截断长调笔码", () => {
	for (const [schema, id] of Object.entries(bracketSchemas)) {
		const text = readFileSync(
			rootPath(`lua/snow/brackets/${schema}.txt`),
			"utf8",
		);
		for (const code of bracketSingleCodes(id, "不", "bu4")) {
			const row = text
				.split("\n")
				.find((line) => line.startsWith(`${code}\tbu4\t`));
			expect(row?.split("\t")[2]).toContain("不");
		}
		if (id.endsWith("tone"))
			expect(
				text.split("\n").some((line) => line.split("\t")[0].length > 8),
			).toBe(true);
	}
});
