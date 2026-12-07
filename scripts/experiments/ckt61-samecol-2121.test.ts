import { test, expect } from "bun:test";
import { samecolContract } from "./ckt61-samecol-contract";
import { loadAuxiliarySemantics } from "../lib/auxiliary-semantics";

test("2121 historical tone rows and 231/14 order remain distinct from 2126", () => {
	const c = samecolContract("21x21");
	expect(c.toneRows).toEqual({ "1": 2, "2": 1, "3": 1, "4": 0, "5": 2 });
	expect(c.wordAuxiliaryOrder).toEqual({
		word2: "21",
		word3: "231",
		word4: "14",
	});
	const c26 = samecolContract("21x26");
	expect(c26.toneRows).toEqual({ "1": 2, "2": 0, "3": 0, "4": 1, "5": 2 });
	expect(c26.wordAuxiliaryOrder).toEqual({
		word2: "21",
		word3: "12",
		word4: "23",
	});
});

test("research contracts round trip production five-key semantics for both capacities", () => {
	for (const capacity of ["21x21", "21x26"] as const) {
		const c = samecolContract(capacity),
			production = loadAuxiliarySemantics(capacity);
		expect(c.shapeKeysByMeaning).toBe(production.shapeKeysByMeaning);
		expect(c.toneKeysByTone).toBe(production.toneKeysByTone);
		expect(
			[...c.shapeKeysByMeaning]
				.map((k) => "12345"[c.toneKeysByTone.indexOf(k)])
				.join("")
				.replace("5", "0"),
		).toBe("42310");
	}
});
