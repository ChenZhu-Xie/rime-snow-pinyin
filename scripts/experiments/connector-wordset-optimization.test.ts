import { expect, test } from "bun:test";
import {
	optimizeConnectorWordSets,
	wordSetMetrics,
} from "./connector-wordset-optimization";
import type { FallbackPools } from "./connector-fallback-core";
const word = (text: string, weight: number) => ({
	word: text,
	weight,
	fallback: true,
});

test("整批词评分按词去重，同词不同路径或读音取最高参考权重，不以目标首选代替词集", () => {
	const pools: FallbackPools = new Map([
		["aB", [word("分别", 100000), word("区别", 200000)]],
		["abB", [word("分别", 300000), word("区别", 200000), word("请别", 1e9)]],
	]);
	expect(wordSetMetrics(pools, new Set(["区别"]))).toEqual({
		words: 1,
		weightSum: 300000,
		atLeast100k: 1,
		atLeast300k: 1,
	});
});

test("目标首选同频，仍优先选择能构成更多高频二字词的后备字，不增加字数", () => {
	const base: FallbackPools = new Map([["aB", []]]);
	const roles = new Map<string, FallbackPools>([
		["b:别", new Map([["aB", [word("分别", 100000)]]])],
		[
			"b:边",
			new Map([
				["aB", [word("前边", 100000), word("旁边", 400000)]],
				["newB", [word("里边", 300000)]],
			]),
		],
	]);
	const result = optimizeConnectorWordSets(
		base,
		new Map(),
		roles,
		new Set(["b:别"]),
		new Set(),
		new Set(),
		new Set(["aB"]),
	);
	expect(result.selectedRoles).toEqual(["b:边"]);
	expect(result.after).toEqual({
		words: 3,
		weightSum: 800000,
		atLeast100k: 3,
		atLeast300k: 2,
	});
	expect(result.plan.selected.has("newB")).toBe(false);
	expect(result.perKey[0].gainedExamples).toEqual([
		{ word: "旁边", weight: 400000 },
		{ word: "里边", weight: 300000 },
		{ word: "前边", weight: 100000 },
	]);
	expect(result.perKey[0].lostExamples).toEqual([
		{ word: "分别", weight: 100000 },
	]);
	const repeated = optimizeConnectorWordSets(
		base,
		new Map(),
		roles,
		new Set(result.selectedRoles),
		new Set(),
		new Set(),
		new Set(["aB"]),
	);
	expect(repeated.selectedRoles).toEqual(result.selectedRoles);
	expect(repeated.after).toEqual(result.after);
	expect(repeated.steps).toEqual([]);
	expect(repeated.converged).toBe(true);
});

test("整批词收益再高也不能牺牲 441 目标或将 [ 已占词算入收益", () => {
	const base: FallbackPools = new Map([
		["aB", []],
		["cB", []],
	]);
	const roles = new Map<string, FallbackPools>([
		[
			"b:别",
			new Map([
				["aB", [word("分别", 100000)]],
				["cB", [word("区别", 100000)]],
			]),
		],
		["b:边", new Map([["aB", [word("旁边", 1000000), word("若是", 1e9)]]])],
	]);
	const result = optimizeConnectorWordSets(
		base,
		new Map(),
		roles,
		new Set(["b:别"]),
		new Set(),
		new Set(["若是"]),
		new Set(base.keys()),
	);
	expect(result.selectedRoles).toEqual(["b:别"]);
	expect(result.after.weightSum).toBe(200000);
});

test("锁定 rV 认识和受保护后备字识，其他键可以替换且预算逐键不变", () => {
	const base: FallbackPools = new Map([
		["rV", []],
		["fB", []],
	]);
	const roles = new Map<string, FallbackPools>([
		["v:识", new Map([["rV", [word("认识", 500696)]]])],
		["v:水", new Map([["rV", [word("热水", 1e9)]]])],
		["b:别", new Map([["fB", [word("分别", 100000)]]])],
		["b:边", new Map([["fB", [word("前边", 200000)]]])],
	]);
	const result = optimizeConnectorWordSets(
		base,
		new Map(),
		roles,
		new Set(["v:识", "b:别"]),
		new Set(["v:识"]),
		new Set(),
		new Set(base.keys()),
		new Map([["rV", "认识"]]),
	);
	expect(result.selectedRoles.sort()).toEqual(["v:识", "b:边"].sort());
	expect(result.plan.selected.get("rV")!.word).toBe("认识");
});
