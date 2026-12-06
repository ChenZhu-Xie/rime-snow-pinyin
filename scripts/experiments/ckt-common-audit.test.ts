import { test, expect } from "bun:test";
import { progressive, stageChoice } from "./ckt-common-audit";
const { symbolic } = require("../research/ckt61-template.js");
const { pack } = require("./pack-ckt61");
test("fixed ranks isolate terminal-stage rule from competition changes", () => {
	const d = pack({
		version: 1,
		id: "toy",
		capacity: "21x21",
		names: ["甲乙", "丙丁"],
		weights: [2, 1],
		signatures: [symbolic("abcd", 4, 2), symbolic("abcde", 4, 2)],
		competitors: [
			[0, 1],
			[0, 1],
		],
		tasks: [
			{
				target: 0,
				weight: 2,
				length: 2,
				routes: [
					[0, 0],
					[1, 1],
				],
			},
			{
				target: 1,
				weight: 1,
				length: 2,
				routes: [
					[0, 0],
					[1, 1],
				],
			},
		],
		fixed: [],
		taskHash: "toy",
	});
	const same = progressive(d, () => 0, Uint32Array.from([1, 1, 2, 2]));
	expect(same.map((r) => [r[0], r[1], r[3]])).toEqual([
		["abcd", 1, 5],
		["abcde", 2, 6],
	]);
	const removal = progressive(d, () => 0);
	expect(removal.map((r) => [r[0], r[1]])).toEqual([
		["abcd", 1],
		["abcde", 1],
	]);
});
test("same-stage progressive choice prioritizes rank before motor", () => {
	const p = stageChoice(
		[
			{ code: "ab", rank: 3, aux: 0 },
			{ code: "ac", rank: 2, aux: 0 },
		],
		(c: string) => (c === "AC" ? 100 : 0),
	);
	expect(p[0]).toBe("ac");
	expect(p[1]).toBe(2);
});
test("finishing one reading group does not remove a text's unresolved group", () => {
	const d = pack({
		version: 1,
		id: "toy",
		capacity: "21x21",
		names: ["甲乙", "丙丁"],
		weights: [2, 1],
		signatures: [
			symbolic("ab", 2, 1),
			symbolic("cd", 2, 1),
			symbolic("cde", 2, 1),
		],
		competitors: [[0], [0, 1], [0, 1]],
		tasks: [
			{ target: 0, weight: 1, length: 2, routes: [[0, 0]] },
			{
				target: 0,
				weight: 1,
				length: 2,
				routes: [
					[1, 0],
					[2, 1],
				],
			},
			{
				target: 1,
				weight: 1,
				length: 2,
				routes: [
					[1, 0],
					[2, 1],
				],
			},
		],
		fixed: [],
		taskHash: "toy",
	});
	const result = progressive(d, () => 0);
	expect(result.map((r) => [r[0], r[1]])).toEqual([
		["ab", 1],
		["cd", 1],
		["cde", 1],
	]);
});
