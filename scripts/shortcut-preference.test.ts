import { expect, test } from "bun:test";
import { compareFunctional } from "./lib/shortcut-preference";
test("functional character outranks domain frequency but rare character does not", () => {
	const pick = (
		a: { word: string; weight: number },
		b: { word: string; weight: number },
	) => [a, b].sort(compareFunctional)[0].word;
	expect(
		pick({ word: "股", weight: 1e12 }, { word: "给", weight: 10000 }),
	).toBe("给");
	expect(pick({ word: "股", weight: 1e12 }, { word: "给", weight: 9999 })).toBe(
		"股",
	);
	expect(
		pick({ word: "前", weight: 30000 }, { word: "后", weight: 20000 }),
	).toBe("前");
	expect(
		pick({ word: "创", weight: 30000 }, { word: "文", weight: 40000 }),
	).toBe("文");
});
