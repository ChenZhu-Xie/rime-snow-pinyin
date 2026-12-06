import { test, expect } from "bun:test";
import { excludeOneKeyCharacters } from "./ckt61-single-policy";
test("one-key exclusion removes the text at all readings, leaves its words and paths intact", () => {
	const d: any = {
		targets: [0, 0, 1, 2],
		weights: [100, 2, 30, 50],
		taskLengths: [1, 1, 1, 2],
		taskFixed: [100, 0, 0, 0],
		taskOffsets: [0, 1, 2, 3, 4],
		routeIds: [0, 1, 0, 2],
		routeAux: [0, 0, 1, 0],
		signatureOffsets: [0, 2, 4, 8],
		competitorOffsets: [0, 2, 3, 4],
		competitorIds: [0, 1, 0, 2],
		fixed: [["d", 0]],
		standardFixed: [
			[[0, 26], 0],
			[[0, 27], 1],
		],
		taskHash: "old",
	};
	const stats = excludeOneKeyCharacters(d, ["的", "底", "的确"], {
		version: "toy",
		excludedCharacters: ["的"],
	});
	expect(d.targets).toEqual([1, 2]);
	expect(d.weights).toEqual([30, 50]);
	expect(d.taskOffsets).toEqual([0, 1, 2]);
	expect(d.routeIds).toEqual([0, 2]);
	expect(d.routeAux).toEqual([1, 0]);
	expect(d.competitorIds).toEqual([1, 2]);
	expect(d.competitorOffsets).toEqual([0, 1, 1, 2]);
	expect(d.fixed).toEqual([]);
	expect(d.standardFixed).toEqual([[[0, 27], 1]]);
	expect(stats.removedTasks).toBe(2);
	expect(stats.removedMass).toBe(102);
});
