import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rootPath } from "./lib/paths";
import {
	highestWeightShortAssignment,
	minimumShortRoleCover,
	optimizeShortConnectorRoles,
	type ShortConnectorWord,
} from "./lib/connector-short-optimization";
const row = (
	word: string,
	weight: number,
	role = word,
): ShortConnectorWord => ({ word, weight, role });

test("生产441短首选逐槽不低于原生产与短入口基准，长入口不再配置独占首选", () => {
	const reference = JSON.parse(
		readFileSync(rootPath("config/connector-short-baseline.json"), "utf8"),
	);
	const config = JSON.parse(
		readFileSync(rootPath("config/connector-first-choices.json"), "utf8"),
	);
	for (const schema of ["snow_hedao", "snow_hepin", "snow_huandao"]) {
		const actual = new Map<string, { word: string; weight: number }>();
		for (const key of "bpmfdtnlgkhjqwvxrzcsy")
			for (const line of readFileSync(
				rootPath(`lua/snow/connectors/${schema}_${key}.txt`),
				"utf8",
			).split(/\r?\n/u)) {
				const [core, , word, weight] = line.split("\t");
				if (
					/^[a-z]$/u.test(core) &&
					word &&
					!actual.has(core + key.toUpperCase())
				)
					actual.set(core + key.toUpperCase(), {
						word,
						weight: Number(weight),
					});
			}
		expect(actual.size).toBe(441);
		expect(new Set([...actual.values()].map((row) => row.word)).size).toBe(441);
		for (const [code, row] of actual) {
			expect(row.word).toBe(config.schemas[schema].firsts[code]);
			expect(row.weight).toBeGreaterThanOrEqual(
				Math.max(
					50000,
					reference.schemas[schema].baseline[code].weight,
					reference.schemas[schema].previousFirsts[code].weight,
				),
			);
		}
		expect(
			Object.keys(config.schemas[schema].firsts).some((code) =>
				/^[a-z]{2}[A-Z]$/u.test(code),
			),
		).toBe(false);
	}
});

test("词频最优分配能挪开贪心占词，先保证覆盖再最大化权重", () => {
	const pools = new Map([
		["aA", [row("甲", 100), row("乙", 99)]],
		["bB", [row("甲", 98), row("乙", 1)]],
	]);
	expect(
		Object.fromEntries(
			[...highestWeightShortAssignment(pools)].map(([code, r]) => [
				code,
				r.word,
			]),
		),
	).toEqual({ aA: "乙", bB: "甲" });
	expect(
		highestWeightShortAssignment(
			new Map([
				["aA", [row("甲", 100), row("乙", 1)]],
				["bB", [row("甲", 2)]],
			]),
		).size,
	).toBe(2);
});

test("穷举三槽三词全部图，与暴力解的最大覆盖和词频和一致", () => {
	for (let mask = 0; mask < 512; mask++) {
		const pools = new Map(
			Array.from({ length: 3 }, (_, i) => [
				String(i),
				Array.from({ length: 3 }, (_, j) =>
					row(String(j), 7 + (i + 1) * (j + 2)),
				).filter((_, j) => mask & (1 << (i * 3 + j))),
			]),
		);
		let best = [0, 0];
		const visit = (
			i: number,
			used: Set<string>,
			count: number,
			weight: number,
		) => {
			if (i === 3) {
				if (count > best[0] || (count === best[0] && weight > best[1]))
					best = [count, weight];
				return;
			}
			visit(i + 1, used, count, weight);
			for (const r of pools.get(String(i))!)
				if (!used.has(r.word))
					visit(
						i + 1,
						new Set([...used, r.word]),
						count + 1,
						weight + r.weight,
					);
		};
		visit(0, new Set(), 0, 0);
		const selected = highestWeightShortAssignment(pools);
		expect([
			selected.size,
			[...selected.values()].reduce((n, r) => n + r.weight, 0),
		]).toEqual(best);
	}
});

test("后备字覆盖不会被一次覆盖最多槽的贪心选择困住", () => {
	const sets = { A: [0, 1, 2, 3], B: [0, 1, 4], C: [2, 3, 5], D: [4], E: [5] };
	const pools = new Map(
		Array.from({ length: 6 }, (_, i) => [
			String(i),
			Object.entries(sets)
				.filter(([, slots]) => slots.includes(i))
				.map(([role]) => row(String(i), 100, role)),
		]),
	);
	expect([...minimumShortRoleCover(pools, new Set())].sort()).toEqual([
		"B",
		"C",
	]);
});

test("逐槽词频底线优先，不能为少一个字降低首选质量", () => {
	const a = row("甲", 100, "a"),
		b = row("乙", 100, "b");
	const pools = new Map([
		["aA", [a, row("丙", 99, "shared")]],
		["bA", [b, row("丁", 99, "shared")]],
	]);
	const plan = optimizeShortConnectorRoles(
		pools,
		new Map([
			["aA", a],
			["bA", b],
		]),
		new Set(),
	);
	expect([...plan.selectedRoles].sort()).toEqual(["a", "b"]);
	const equal = new Map([
		["aA", [a, row("丙", 100, "shared")]],
		["bA", [b, row("丁", 100, "shared")]],
	]);
	expect([
		...optimizeShortConnectorRoles(
			equal,
			new Map([
				["aA", a],
				["bA", b],
			]),
			new Set(),
		).selectedRoles,
	]).toEqual(["shared"]);
});

test("原匹配字不增加记忆，多音词跨键争用仍需全局唯一", () => {
	const a = row("甲", 100, "z:a"),
		b = row("乙", 100, "z:b");
	const pools = new Map([
		["aA", [a, row("同词", 100, "a:shared")]],
		["bB", [b, row("同词", 100, "b:shared")]],
	]);
	const plan = optimizeShortConnectorRoles(
		pools,
		new Map([
			["aA", a],
			["bB", b],
		]),
		new Set(),
	);
	expect(plan.selected.size).toBe(2);
	expect(new Set([...plan.selected.values()].map((r) => r.word)).size).toBe(2);
	const free = optimizeShortConnectorRoles(
		new Map([["aA", [a]]]),
		new Map([["aA", a]]),
		new Set(["z:a"]),
	);
	expect([...free.selectedRoles]).toEqual(["z:a"]);
	expect(() =>
		optimizeShortConnectorRoles(
			new Map([["abA", [a]]]),
			new Map([["abA", a]]),
			new Set(),
		),
	).toThrow("只允许");
});
