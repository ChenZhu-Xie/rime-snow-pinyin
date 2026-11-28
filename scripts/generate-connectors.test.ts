import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
	connectionCodes,
	insertCandidate,
	legalCore,
} from "./generate-connectors";
test("21x26 connector grammar preserves long-word and SBS boundaries", () => {
	for (const q of [
		"x",
		"xn",
		"xna",
		"xnaaaa",
		"xs",
		"xsaa",
		"xns",
		"xas",
		"xxx",
	])
		expect(legalCore(q)).toBe(true);
	for (const q of ["", "a", "xnsx", "xasa", "xxxx", "xnaaaaa", "xJ", "x1"])
		expect(legalCore(q)).toBe(false);
});
test("single-core and pair/triple routes use actual current schemes", () => {
	expect(connectionCodes("rc26-shape", "常", ["chang2"])).toContain("xn");
	expect(connectionCodes("zhudao", "常", ["chang2"])).toContain("se");
	expect(connectionCodes("rc26-shape", "经常", ["jing1", "chang2"])).toContain(
		"jx",
	);
	expect(connectionCodes("rc26-shape", "经常", ["jing1", "chang2"])).toContain(
		"jqx",
	);
});
test("direction has no priority, but full core parse tier does", () => {
	let list = insertCandidate(
		[],
		{ word: "甲后", tier: 0, weight: 1, side: "post" },
		2,
	);
	list = insertCandidate(
		list,
		{ word: "前乙", tier: 0, weight: 9, side: "pre" },
		2,
	);
	list = insertCandidate(
		list,
		{ word: "丙丁后", tier: 1, weight: 999, side: "post" },
		2,
	);
	expect(list.map((x) => x.word)).toEqual(["前乙", "甲后", "丙丁后"]);
});
test("generated index agrees with frozen mixed trial key and reserves 的了是", () => {
	const config = JSON.parse(
		readFileSync("config/connector-trial.json", "utf8"),
	);
	for (const [schema, value] of Object.entries(config.schemas) as any) {
		expect(Object.keys(value.keys)).toHaveLength(21);
		for (const [key, c] of Object.entries(value.keys) as any) {
			expect("的了是她".includes(c.default)).toBe(false);
			const lines = readFileSync(
				`lua/snow/connectors/${schema}_${key}.txt`,
				"utf8",
			)
				.trim()
				.split("\n")
				.slice(1);
			const counts = new Map<string, number>();
			for (const line of lines) {
				const [q, tier, word, , side] = line.split("\t");
				expect(legalCore(q)).toBe(true);
				expect(
					c.roles.some(
						(r: any) =>
							r.side === side &&
							(side === "pre"
								? word.startsWith(r.char)
								: word.endsWith(r.char)),
					),
				).toBe(true);
				const id = q + ":" + tier;
				counts.set(id, (counts.get(id) ?? 0) + 1);
				expect(counts.get(id)!).toBeLessThanOrEqual(config.candidateLimit);
			}
		}
	}
});
