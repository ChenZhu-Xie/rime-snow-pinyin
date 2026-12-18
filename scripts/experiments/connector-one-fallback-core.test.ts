import { expect, test } from "bun:test";
import {
	allocateGoodThenFallback,
	acceptableFallbackWord,
} from "./connector-one-fallback-core";
import type { FallbackPools } from "./connector-fallback-core";
const word = (text: string, weight = 100000) => ({
	word: text,
	weight,
	fallback: false,
});
const words = (result: ReturnType<typeof allocateGoodThenFallback>) =>
	Object.fromEntries(
		[...result.selected].map(([code, row]) => [code, row.word]),
	);

test("r[ 已有若是时，原池与 fallback 都排除它；rV 可分配认识", () => {
	const result = allocateGoodThenFallback(
		new Map([["rV", [word("若是"), word("入时", 5165)]]]),
		new Map([["rV", [word("若是", 1e9), word("认识", 500696)]]]),
		new Set(["若是"]),
	);
	expect(words(result)).toEqual({ rV: "认识" });
	expect(result.baseline.size).toBe(0);
});

test("分别区别先分，禁止请别泣别凑槽，后备字补不足", () => {
	const base: FallbackPools = new Map([
		[
			"fB",
			[
				word("分别", 500859),
				word("区别", 500278),
				word("请别", 21515),
				word("泣别", 305),
			],
		],
		["fdB", [word("分别", 500859)]],
		["fpB", [word("区别", 500278)]],
	]);
	const result = allocateGoodThenFallback(
		base,
		new Map([["fB", [word("方便", 400000)]]]),
	);
	expect(words(result)).toEqual({ fB: "方便", fdB: "分别", fpB: "区别" });
	expect([...result.baseline.values()].map((row) => row.word).sort()).toEqual(
		["分别", "区别"].sort(),
	);
	expect(result.unresolved).toEqual([]);
});

test("先前好词可以沿挪词链换位，数量和词集合保留，不影响链外入口", () => {
	const base: FallbackPools = new Map([
		["fB", [word("分别")]],
		["fdB", [word("分别")]],
		["rV", [word("认识")]],
	]);
	const result = allocateGoodThenFallback(
		base,
		new Map([
			["fB", [word("方便")]],
			["newB", [word("另词")]],
		]),
	);
	expect(words(result)).toEqual({ fB: "方便", fdB: "分别", rV: "认识" });
	expect(result.baseline.get("rV")!.word).toBe(result.selected.get("rV")!.word);
	expect(result.selected.has("newB")).toBe(false);
});

test("已有好词不被更高频 fallback 抢占，无解如实返回且不修改输入池", () => {
	const base: FallbackPools = new Map([
		["fB", [word("分别")]],
		["rV", []],
	]);
	const extra: FallbackPools = new Map([
		["fB", [word("方便", 1e9)]],
		["rV", [word("请别", 1e9)]],
	]);
	const result = allocateGoodThenFallback(base, extra);
	expect(words(result)).toEqual({ fB: "分别" });
	expect(result.unresolved).toEqual(["rV"]);
	expect(extra.get("fB")![0].fallback).toBe(false);
});

test("质量资格独立于权重，明确弱词和专名片段不因高权重放行", () => {
	for (const text of ["请别", "泣别", "斯特", "斯坦", "索尼", "米高", "起板"])
		expect(acceptableFallbackWord(word(text, 1e9))).toBe(false);
	expect(acceptableFallbackWord(word("分别", 50000))).toBe(true);
	expect(acceptableFallbackWord(word("认识", 49999))).toBe(false);
	for (const [text, weight] of [
		["三头", 10005],
		["福报", 12425],
	] as const)
		expect(acceptableFallbackWord(word(text, weight))).toBe(false);
});

test("穷举三入口三词原池与三种补边，最终匹配达最大且保留全部初始好词", () => {
	for (let mask = 0; mask < 512; mask++) {
		const vocabulary = ["分别", "区别", "方便"];
		const base: FallbackPools = new Map(
			Array.from({ length: 3 }, (_, i) => [
				String(i),
				vocabulary
					.filter((_, j) => mask & (1 << (i * 3 + j)))
					.map((text) => word(text)),
			]),
		);
		for (let extra = 0; extra < 3; extra++) {
			const additions: FallbackPools = new Map([
				[String(extra), [word(vocabulary[(extra + 1) % 3])]],
			]);
			const result = allocateGoodThenFallback(base, additions);
			const combined = Array.from(
				{ length: 3 },
				(_, i) =>
					new Set(
						[
							...(base.get(String(i)) ?? []),
							...(additions.get(String(i)) ?? []),
						].map((row) => row.word),
					),
			);
			const brute = (i: number, used: Set<string>): number =>
				i === 3
					? used.size
					: Math.max(
							brute(i + 1, used),
							...[...combined[i]]
								.filter((text) => !used.has(text))
								.map((text) => brute(i + 1, new Set([...used, text]))),
						);
			expect(result.selected.size).toBe(brute(0, new Set()));
			const actual = new Set(
				[...result.selected.values()].map((row) => row.word),
			);
			for (const [code, row] of result.baseline) {
				expect(result.selected.has(code)).toBe(true);
				expect(actual.has(row.word)).toBe(true);
			}
		}
	}
});
