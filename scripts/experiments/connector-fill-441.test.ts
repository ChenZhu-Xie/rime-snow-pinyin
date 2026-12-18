import { expect, test } from "bun:test";
import { fillConnectorRoles } from "./connector-fill-441";
import type { FallbackPools } from "./connector-fallback-core";
const word = (text: string) => ({ word: text, weight: 100000, fallback: true });

test("允许同一键继续补字，直到目标槽位全部独立覆盖", () => {
	const base: FallbackPools = new Map([
		["bP", []],
		["pP", []],
		["nP", []],
	]);
	const roles = new Map<string, FallbackPools>([
		["p:品", new Map([["bP", [word("补品")]]])],
		["p:旁", new Map([["pP", [word("偏旁")]]])],
		["p:怕", new Map([["nP", [word("哪怕")]]])],
	]);
	const result = fillConnectorRoles(
		base,
		new Map(),
		roles,
		new Set(),
		new Set(),
		new Set(base.keys()),
	);
	expect(result.remaining).toEqual([]);
	expect(result.addedRoles.sort()).toEqual(["p:品", "p:怕", "p:旁"].sort());
	expect(
		new Set([...result.plan.selected.values()].map((row) => row.word)).size,
	).toBe(3);
});

test("已经选过的字不重复计数，[ 保留词不能让未解入口假覆盖", () => {
	const base: FallbackPools = new Map([["rV", []]]),
		roles = new Map<string, FallbackPools>([
			["v:是", new Map([["rV", [word("若是")]]])],
		]);
	const result = fillConnectorRoles(
		base,
		new Map(),
		roles,
		new Set(),
		new Set(["若是"]),
		new Set(["rV"]),
	);
	expect(result.remaining).toEqual(["rV"]);
	expect(result.addedRoles).toEqual([]);
});

test("到达可达覆盖上限时如实停止，不用不存在的新入口或弱词充数", () => {
	const base: FallbackPools = new Map([
		["rV", []],
		["fB", []],
	]);
	const roles = new Map<string, FallbackPools>([
		[
			"v:识",
			new Map([
				["rV", [word("认识")]],
				["newV", [word("另词")]],
			]),
		],
	]);
	const result = fillConnectorRoles(
		base,
		new Map(),
		roles,
		new Set(),
		new Set(),
		new Set(base.keys()),
	);
	expect(result.remaining).toEqual(["fB"]);
	expect(result.plan.selected.has("newV")).toBe(false);
});

test("固定 rV→认识 后，补缺链不能把它移走；可继续补齐其他入口", () => {
	const base: FallbackPools = new Map([
		["rV", []],
		["rnV", []],
	]);
	const initial: FallbackPools = new Map([
		["rV", [word("认识")]],
		["rnV", [word("认识")]],
	]);
	const roles = new Map<string, FallbackPools>([
		["v:水", new Map([["rV", [{ ...word("热水"), weight: 1e9 }]]])],
		["v:声", new Map([["rnV", [word("人声")]]])],
	]);
	const result = fillConnectorRoles(
		base,
		initial,
		roles,
		new Set(),
		new Set(),
		new Set(base.keys()),
		undefined,
		new Map([["rV", "认识"]]),
	);
	expect(result.remaining).toEqual([]);
	expect(result.plan.selected.get("rV")!.word).toBe("认识");
	expect(result.plan.selected.get("rnV")!.word).toBe("人声");
});
