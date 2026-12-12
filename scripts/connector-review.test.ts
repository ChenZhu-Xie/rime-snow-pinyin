import { test, expect } from "bun:test";
import {
	reviewMenu,
	reviewFirst,
	reviewSegmentCost,
	reviewNeighbours,
	type Pool,
	type ReviewEntry,
	type ReviewKey,
} from "./lib/connector-review";
const entry = (word: string, weight: number): ReviewEntry => ({
	word,
	weight,
	tier: [...word].length - 2,
	side: "post",
});
const key: ReviewKey = {
	default: "是",
	ordered: true,
	roles: [{ char: "是" }, { char: "上" }],
};
test("低频前桶仍挡住高频后桶，不把全局词频排序当作现行协议", () => {
	const pool: Pool = new Map([
		["是", new Map([["s", [entry("算是", 1)]]])],
		["上", new Map([["s", [entry("送上", 1000000)]]])],
	]);
	expect(reviewMenu(pool, key, "s").map((e) => e.word)).toEqual(["算是"]);
});
test("单字核心解析优先于二字核心，即使其字桶排在后面", () => {
	const pool: Pool = new Map([
		["是", new Map([["ss", [entry("说说是", 1000000)]]])],
		["上", new Map([["ss", [entry("送上", 1)]]])],
	]);
	expect(reviewMenu(pool, key, "ss").map((e) => e.word)).toEqual(["送上"]);
});
test("短入口已占词时保留后续候选；全部被占仍保留原首选", () => {
	const menu = [entry("也是", 100), entry("又是", 50)];
	const schema = { easy: {}, owners: { "y[": { word: "也是", cost: 2 } } };
	expect(reviewFirst(menu, "y", "s", schema)?.word).toBe("又是");
	expect(reviewFirst(menu.slice(0, 1), "y", "s", schema)?.word).toBe("也是");
});
test("默认追加不受普通归属让位，易记例外仍按现行协议生效", () => {
	const menu = [entry("也是", 100), entry("又是", 50)];
	expect(
		reviewFirst(
			menu,
			"y",
			"s",
			{ easy: {}, owners: { "y[": { word: "也是", cost: 2 } } },
			true,
		)?.word,
	).toBe("也是");
	expect(
		reviewFirst(menu, "y", "s", { easy: { 也是: "y[" }, owners: {} }, true)
			?.word,
	).toBe("也是");
});
test("重叠词不能重复累计省键；已有更短词时新连接没有增益", () => {
	const costs = new Map([
		["甲", 2],
		["乙", 2],
		["丙", 2],
		["甲乙", 3],
		["乙丙", 3],
	]);
	expect(reviewSegmentCost("甲乙丙", costs)).toBe(5);
	costs.set("甲乙丙", 4);
	expect(reviewSegmentCost("甲乙丙", costs)).toBe(4);
	expect(reviewSegmentCost("甲丁", costs)).toBeNull();
});
test("追加候选继承的固顶标记保护首选，但不能跨过已后置候选抢位", () => {
	const menu = [{ ...entry("不从", 0), pinned: true }, entry("别从", 0)];
	const schema = { owners: {}, easy: { 不从: "other" } };
	expect(reviewFirst(menu, "b", "c", schema, true)?.word).toBe("不从");
	expect(
		reviewFirst(
			[
				entry("不从", 0),
				{ ...entry("别从", 0), pinned: true },
				entry("本从", 0),
			],
			"b",
			"c",
			schema,
			true,
		)?.word,
	).toBe("本从");
});
test("邻域不重复字，默认字与匹配桶独立，零收益可保留原配置", () => {
	const variants = reviewNeighbours(key, ["是", "上", "来"], true);
	expect(
		variants.some(
			(v) =>
				JSON.stringify(v.buckets) === JSON.stringify([["是"], ["上"]]) &&
				v.default === "是",
		),
	).toBe(true);
	expect(
		variants.some(
			(v) => v.default === "来" && !v.roles.some((r) => r.char === "来"),
		),
	).toBe(true);
	for (const v of variants)
		expect(new Set(v.roles.map((r) => r.char)).size).toBe(v.roles.length);
});
