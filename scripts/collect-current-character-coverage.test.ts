import assert from "node:assert/strict";
import { test } from "bun:test";
import {
	boundedRoutes,
	completePlan,
} from "./collect-current-character-coverage";
import type { CharacterObservation } from "./lib/character-observed-choice";

test("已获短码首选只裁掉更长路径，未获首选字保留完整笔画补查", () => {
	const rows = new Map<string, CharacterObservation>(
		Array.from({ length: 6 }, (_, index): [string, CharacterObservation] => {
			const code = "abcdef".slice(0, index + 1);
			return [
				code,
				{
					code,
					commit: null,
					candidates: [{ text: index === 1 ? "甲" : "丙" }],
				},
			];
		}),
	);
	const result = completePlan(
		{
			codes: [...rows.keys()],
			targets: {
				甲: { routes: ["abcdefgh"], previousMinimum: "NA", rank: 1 },
				乙: { routes: ["abcdefghi"], previousMinimum: "NA", rank: 2 },
			},
		},
		rows,
	);
	assert.deepEqual(result.targets.甲.routes, ["ab"]);
	assert.deepEqual(result.targets.乙.routes, ["abcdefghi"]);
	assert.deepEqual(result.additional, ["abcdefg", "abcdefgh", "abcdefghi"]);
	assert.equal(result.unresolved, 1);
});

test("六码按物理键计 Shift，不把中途上屏后的尾段当首选", () => {
	assert.deepEqual(boundedRoutes(["abCdef"], 6), ["abCde"]);
	const rows = new Map([
		["a", { code: "a", commit: "甲", candidates: [] }],
		["ab", { code: "ab", commit: null, candidates: [{ text: "乙" }] }],
	]);
	const result = completePlan(
		{
			codes: ["a", "ab"],
			targets: { 乙: { routes: ["ab"], previousMinimum: "NA", rank: 1 } },
		},
		rows,
	);
	assert.equal(result.unresolved, 1);
	assert.deepEqual(result.additional, []);
});
