import { test, expect } from "bun:test";
import { applySingleMain } from "./ckt61-single-main";
const { symbolic } = require("../research/ckt61-template.js");
function fixture() {
	const codes = ["bi", "bie", "pi", "pie", "khwi", "en"],
		tokens: number[] = [],
		offsets = [0];
	for (let i = 0; i < codes.length; i++) {
		for (const c of symbolic(codes[i], i === 4 ? 4 : 2, i === 4 ? 2 : 1))
			tokens.push(c.charCodeAt(0) - 256);
		offsets.push(tokens.length);
	}
	return {
		id: "rc26-shape",
		order: [0, 1, 2],
		lengths: [1, 2, 1],
		tokens,
		signatureOffsets: offsets,
		competitorIds: [0, 0, 0, 0, 1, 2],
		competitorOffsets: [0, 1, 2, 3, 4, 5, 6],
		targets: [0, 1, 2],
		weights: [129569, 100, 59754],
		taskLengths: [1, 2, 1],
		taskFixed: [0, 0, 0],
		taskOffsets: [0, 4, 5, 6],
		routeIds: [0, 1, 2, 3, 4, 5],
		routeAux: [0, 1, 0, 1, 0, 0],
		taskHash: "fixture",
	};
}
test("zero-frequency alternate cannot carry 比's entire mass; words stay identical", () => {
	const d = fixture();
	applySingleMain(d, ["比", "可以", "嗯"], {
		version: "test",
		readings: { 比: "bi3", 嗯: "ng4" },
		excludedNonSyllabic: ["嗯"],
	});
	expect(d.targets).toEqual([0, 1]);
	expect(d.weights).toEqual([129569, 100]);
	expect(d.routeIds).toContain(0);
	expect(d.routeIds).not.toContain(2);
	expect(d.routeIds).not.toContain(3);
	expect(d.routeIds.slice(d.taskOffsets[1], d.taskOffsets[2])).toEqual([4]);
	expect(d.competitorOffsets[3]).toBe(d.competitorOffsets[2]);
	expect(
		d.competitorIds.slice(d.competitorOffsets[4], d.competitorOffsets[5]),
	).toEqual([1]);
});
test("candidate priority uses reading frequency without changing scoring mass or word priority", () => {
	const d = fixture();
	applySingleMain(d, ["比", "可以", "嗯"], {
		version: "test",
		readings: { 比: "bi3", 嗯: "ng4" },
		excludedNonSyllabic: ["嗯"],
		competitionWeights: { 比: 10, 嗯: 20 },
	});
	expect(d.order).toEqual([2, 1, 0]);
	expect(d.weights).toEqual([129569, 100]);
});
test("missing main reading fails instead of silently choosing a cheaper reading", () => {
	const d = fixture();
	expect(() =>
		applySingleMain(d, ["比", "可以", "嗯"], {
			version: "test",
			readings: { 比: "missing1" },
			excludedNonSyllabic: ["嗯"],
		}),
	).toThrow("比");
});
