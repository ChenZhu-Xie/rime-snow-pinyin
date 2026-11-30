import { expect, test } from "bun:test";
import {
	compareFunctional,
	shortcutScore,
	shortcutPreference,
	logicalCharacters,
} from "./lib/shortcut-preference";

test("broadly combinable expressions outrank an equal-weight everyday operation", () => {
	for (const word of ["因为", "关于", "既然", "作为", "用于", "只是", "那么"]) {
		expect(shortcutPreference(word)).toBe("logical");
		expect(shortcutScore(word, 100000)).toBe(200000);
	}
	expect(shortcutScore("保存", 100000)).toBe(125000);
	expect(shortcutScore("条件", 100000)).toBe(125000);
	expect(shortcutScore("证券", 100000)).toBe(100000);
	for (const word of ["故而", "倘若", "遂"])
		expect(shortcutScore(word, 9999)).toBe(9999);
	for (const word of [..."得着到起里过等跟像凭趁连用"])
		expect(logicalCharacters.has(word)).toBe(true);
});
test("functional character preference is bounded by frequency", () => {
	const pick = (
		a: { word: string; weight: number },
		b: { word: string; weight: number },
	) => [a, b].sort(compareFunctional)[0].word;
	expect(
		pick({ word: "股", weight: 1e12 }, { word: "给", weight: 10000 }),
	).toBe("股");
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

test("real character frequencies retain common 用 over 愈 and 送 over 遂", () => {
	const pick = (
		a: { word: string; weight: number },
		b: { word: string; weight: number },
	) => [a, b].sort(compareFunctional)[0].word;
	expect(
		pick({ word: "用", weight: 1132529 }, { word: "愈", weight: 81924 }),
	).toBe("用");
	expect(
		pick({ word: "送", weight: 218939 }, { word: "遂", weight: 32210 }),
	).toBe("送");
	expect(
		pick({ word: "证券", weight: 500000 }, { word: "因为", weight: 400000 }),
	).toBe("因为");
	expect(
		pick({ word: "文化", weight: 500000 }, { word: "故而", weight: 20000 }),
	).toBe("文化");
});
