import { expect, test } from "bun:test";
import { allocateConnectorFirsts } from "./lib/connector-allocation";
import { auditConnectorAllocation } from "./audit-connector-allocation";

const order = (
	a: { word: string; rank: number },
	b: { word: string; rank: number },
) => a.rank - b.rank;
const pool = (...words: string[]) =>
	words.map((word, rank) => ({ word, rank }));

test("短连接优先，fdB／fpB 不再迫使 fB 选择请别", () => {
	const options = new Map([
		["fB", pool("分别", "区别", "请别")],
		["fdB", pool("分别")],
		["fpB", pool("区别")],
	]);
	const { firsts, aliases } = allocateConnectorFirsts(options, order);
	expect(
		Object.fromEntries([...firsts].map(([code, entry]) => [code, entry.word])),
	).toEqual({ fB: "分别", fdB: "分别", fpB: "区别" });
	expect(aliases).toEqual([{ word: "分别", codes: ["fB", "fdB"] }]);
});

test("没有全局唯一解时明确报告别名，仍保留所有有候选的连接入口", () => {
	const options = new Map([
		["fB", pool("分别")],
		["fdB", pool("分别")],
		["empty", pool()],
	]);
	const { firsts, aliases, uniqueCount } = allocateConnectorFirsts(
		options,
		order,
	);
	expect(firsts.size).toBe(2);
	expect(uniqueCount).toBe(1);
	expect(aliases).toEqual([{ word: "分别", codes: ["fB", "fdB"] }]);
	expect(firsts.has("empty")).toBe(false);
});

test("增加长入口不会触发短入口补弱词，长入口自然重复且非空", () => {
	const options = new Map([
		["fB", pool("分别", "区别", "请别")],
		["fdB", pool("分别")],
		["fpB", pool("区别")],
		["feB", pool("请别")],
	]);
	const out = allocateConnectorFirsts(options, order);
	expect(out.uniqueCount).toBe(1);
	expect(out.firsts.size).toBe(4);
	expect(out.aliases).toHaveLength(1);
});

for (const schema of [
	"snow_hedao",
	"snow_hepin",
	"snow_huandao",
	"snow_chandao",
])
	test(`${schema} 全部原有连接入口非空、同层，SS／SSB 无交集`, () => {
		const report = auditConnectorAllocation(schema);
		expect(report.indexedNonempty).toBeGreaterThan(0);
		expect(report.uniqueShort).toBe(schema === "snow_chandao" ? 529 : 441);
		expect(report.connectionFirsts).toBe(
			report.indexedNonempty + report.defaultShort,
		);
		if (schema === "snow_chandao")
			expect(report.maximumSelectedRank).toBeLessThanOrEqual(6);
		else expect(report.maximumSelectedRank).toBe(1);
	});

test("穷举三个短入口三词的全部图，保证非空覆盖且唯一首选数达到上限", () => {
	for (let mask = 0; mask < 512; mask++) {
		const options = new Map(
			Array.from({ length: 3 }, (_, i) => [
				`${String.fromCharCode(97 + i)}A`,
				pool("甲", "乙", "丙").filter((_, j) => mask & (1 << (i * 3 + j))),
			]),
		);
		const brute = (i: number, used: Set<string>): number =>
			i === 3
				? used.size
				: Math.max(
						brute(i + 1, used),
						...options
							.get(`${String.fromCharCode(97 + i)}A`)!
							.map((v) => brute(i + 1, new Set([...used, v.word]))),
					);
		const out = allocateConnectorFirsts(options, order);
		expect(out.firsts.size).toBe(
			[...options.values()].filter((v) => v.length).length,
		);
		expect(new Set([...out.firsts.values()].map((v) => v.word)).size).toBe(
			brute(0, new Set()),
		);
		for (const [code, entry] of out.firsts)
			expect(options.get(code)!.some((v) => v.word === entry.word)).toBe(true);
	}
});

test("已审阅短码首选不能被新增长核心挪走，其余入口仍保持非空", () => {
	const options = new Map([
		["fB", pool("分别", "区别")],
		["fdB", pool("分别")],
		["fpB", pool("区别")],
	]);
	const preferred = new Map([["fB", "区别"]]);
	const result = allocateConnectorFirsts(options, order, () => 0, preferred);
	expect(result.firsts.get("fB")?.word).toBe("区别");
	expect(result.firsts.get("fdB")?.word).toBe("分别");
	expect(result.firsts.get("fpB")?.word).toBe("区别");
	expect(() =>
		allocateConnectorFirsts(options, order, () => 0, new Map([["fB", "缺词"]])),
	).toThrow("不可达");
});

test("cJ不再为coJ让位，长入口选择自然第一项", () => {
	const options = new Map([
		["cJ", pool("曾经", "三家")],
		["coJ", pool("曾经")],
	]);
	const result = allocateConnectorFirsts(options, order);
	expect(result.firsts.get("cJ")?.word).toBe("曾经");
	expect(result.firsts.get("coJ")?.word).toBe("曾经");
	expect(() =>
		allocateConnectorFirsts(
			options,
			order,
			() => 0,
			new Map([["coJ", "曾经"]]),
		),
	).toThrow("长连接不能");
});
