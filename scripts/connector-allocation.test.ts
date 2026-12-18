import { expect, test } from "bun:test";
import { allocateConnectorFirsts } from "./lib/connector-allocation";
import { auditConnectorAllocation } from "./audit-connector-allocation";

const order = (
	a: { word: string; rank: number },
	b: { word: string; rank: number },
) => a.rank - b.rank;
const pool = (...words: string[]) =>
	words.map((word, rank) => ({ word, rank }));

test("fdB／fpB 单候选优先，fB 选择同层的请别，跨码长挪词不留空", () => {
	const options = new Map([
		["fB", pool("分别", "区别", "请别")],
		["fdB", pool("分别")],
		["fpB", pool("区别")],
	]);
	const { firsts, aliases } = allocateConnectorFirsts(options, order);
	expect(
		Object.fromEntries([...firsts].map(([code, entry]) => [code, entry.word])),
	).toEqual({ fB: "请别", fdB: "分别", fpB: "区别" });
	expect(aliases).toEqual([]);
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

test("加入 feB→请别后四入口仅三词，报告无法消除的重复而不清空入口", () => {
	const options = new Map([
		["fB", pool("分别", "区别", "请别")],
		["fdB", pool("分别")],
		["fpB", pool("区别")],
		["feB", pool("请别")],
	]);
	const out = allocateConnectorFirsts(options, order);
	expect(out.uniqueCount).toBe(3);
	expect(out.firsts.size).toBe(4);
	expect(out.aliases).toHaveLength(1);
});

for (const schema of ["snow_hedao", "snow_hepin", "snow_huandao"])
	test(`${schema} 全部原有连接入口非空、同层，SS／SSB 无交集`, () => {
		const report = auditConnectorAllocation(schema);
		expect(report.indexedNonempty).toBeGreaterThan(0);
		expect(report.unique441).toBe(441);
		expect(report.connectionFirsts).toBeGreaterThanOrEqual(
			report.indexedNonempty,
		);
	});

test("穷举三入口三词的全部图，保证非空覆盖且唯一首选数达到上限", () => {
	for (let mask = 0; mask < 512; mask++) {
		const options = new Map(
			Array.from({ length: 3 }, (_, i) => [
				String(i),
				pool("甲", "乙", "丙").filter((_, j) => mask & (1 << (i * 3 + j))),
			]),
		);
		const brute = (i: number, used: Set<string>): number =>
			i === 3
				? used.size
				: Math.max(
						brute(i + 1, used),
						...options
							.get(String(i))!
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
	const preferred = new Map([
		["fB", "区别"],
		["fdB", "分别"],
	]);
	const result = allocateConnectorFirsts(options, order, () => 0, preferred);
	expect(result.firsts.get("fB")?.word).toBe("区别");
	expect(result.firsts.get("fdB")?.word).toBe("分别");
	expect(result.firsts.get("fpB")?.word).toBe("区别");
	expect(() =>
		allocateConnectorFirsts(options, order, () => 0, new Map([["fB", "缺词"]])),
	).toThrow("不可达");
});
