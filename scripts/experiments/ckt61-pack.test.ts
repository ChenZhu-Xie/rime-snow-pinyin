import { test, expect } from "bun:test";
import { pack } from "./pack-ckt61";
const { symbolic, decode, ALPHABET } = require("../research/ckt61-template.js");
test("compact templates preserve routes, competitors, frequency priority and fixed owners", () => {
	const signatures = [
		symbolic("ab", 2, 1),
		symbolic("abci", 3, 3),
		symbolic("abcdEF", 6, 6),
	];
	const source = {
		version: 1,
		id: "toy",
		capacity: "21x26",
		signatures,
		competitors: [[0, 1], [1], [2]],
		names: ["甲", "乙", "甲乙丙丁戊己"],
		weights: [3, 7, 1],
		tasks: [
			{ target: 0, weight: 3, length: 1, routes: [[0, 0]], fixed: "a" },
			{ target: 1, weight: 7, length: 3, routes: [[1, 1]] },
			{ target: 2, weight: 1, length: 6, routes: [[2, 0]] },
		],
		fixed: [["a", 0]],
		sourceHashes: {},
		motorHashes: {},
		taskHash: "toy",
	};
	const compact = pack(source);
	expect([...compact.order]).toEqual([1, 0, 2]);
	expect([...compact.competitorIds]).toEqual([0, 1, 1, 2]);
	expect([...compact.competitorOffsets]).toEqual([0, 2, 3, 4]);
	expect([...compact.routeAux]).toEqual([0, 1, 0]);
	expect([...compact.taskFixed]).toEqual([97, 0, 0]);
	const lookup = ALPHABET.repeat(3) + ALPHABET.toUpperCase().repeat(3);
	for (let i = 0; i < signatures.length; i++) {
		const actual = [
			...compact.tokens.slice(
				compact.signatureOffsets[i],
				compact.signatureOffsets[i + 1],
			),
		]
			.map((t) => lookup[t])
			.join("");
		expect(actual).toBe(
			decode(signatures[i], { initial: ALPHABET, final: ALPHABET }),
		);
	}
});
