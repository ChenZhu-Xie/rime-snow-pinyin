import { expect, test } from "bun:test";
import {
	deficiencyComponents,
	fallbackPlan,
	mergeFallbackPools,
	type FallbackPools,
} from "./connector-fallback-core";
const word = (text: string, fallback = false) => ({
	word: text,
	weight: 10000,
	fallback,
});
test("硬回退不会越过已有弱匹配，质量回退可以补上合格词", () => {
	const base: FallbackPools = new Map([["rV", []]]),
		extra: FallbackPools = new Map([["rV", [word("认识")]]]);
	expect(
		fallbackPlan(mergeFallbackPools(base, extra, new Set(["rV"]))).oneCovered,
	).toBe(0);
	expect(fallbackPlan(mergeFallbackPools(base, extra)).oneCovered).toBe(1);
});
test("增补字在原有入口中消除 M<N，不凭空增设入口虚增覆盖", () => {
	const base: FallbackPools = new Map([
		["fB", [word("分别"), word("区别")]],
		["fdB", [word("分别")]],
		["fpB", [word("区别")]],
	]);
	expect(deficiencyComponents(base)[0].missing).toBe(1);
	const improved = mergeFallbackPools(
		base,
		new Map([
			["fB", [word("请别")]],
			["newB", [word("另词")]],
		]),
	);
	expect(fallbackPlan(improved).distinct).toBe(3);
	expect(improved.has("newB")).toBe(false);
	expect(deficiencyComponents(improved)).toEqual([]);
});
test("fallback 不覆盖已有同词原始候选，反复合并幂等", () => {
	const base: FallbackPools = new Map([["fB", [word("分别")]]]);
	const extra: FallbackPools = new Map([["fB", [word("分别"), word("区别")]]]);
	const once = mergeFallbackPools(base, extra);
	expect(mergeFallbackPools(once, extra)).toEqual(once);
	expect(once.get("fB")![0].fallback).toBe(false);
});

test("原有合格词空闲时，新增高权重 fallback 也不抢占首选", () => {
	const base: FallbackPools = new Map([["rV", [word("若是")]]]);
	const extra: FallbackPools = new Map([
		["rV", [{ word: "认识", weight: 1e9, fallback: true }]],
	]);
	expect(
		fallbackPlan(mergeFallbackPools(base, extra)).selected.get("rV")!.word,
	).toBe("若是");
});
