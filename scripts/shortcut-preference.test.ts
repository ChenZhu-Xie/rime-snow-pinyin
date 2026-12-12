import { expect, test } from "bun:test";
import {
	compareFunctional,
	shortcutScore,
	shortcutPreference,
	logicalCharacters,
} from "./lib/shortcut-preference";
import { functionalFixedWords } from "./lib/functional-vocabulary";
import { isCurrentGeneralFixedWord } from "./lib/fixed-vocabulary";

test("功能表达的资格与偏好来自同一份审阅数据，范围名词不一律取得最大偏好", () => {
	for (const word of functionalFixedWords)
		expect(isCurrentGeneralFixedWord(word)).toBe(true);
	for (const word of [
		"似乎",
		"与其",
		"就算",
		"难道",
		"果然",
		"简直",
		"恐怕",
		"宁愿",
		"可供",
	])
		expect(shortcutScore(word, 100000)).toBe(200000);
	expect(shortcutScore("似乎", 9999)).toBe(9999);
	for (const word of ["以上", "以内", "前者"])
		expect(shortcutScore(word, 100000)).toBe(125000);
	expect(shortcutScore("一旦", 500497)).toBeGreaterThan(
		shortcutScore("以上", 503078),
	);
	expect(shortcutScore("因此", 502317)).toBeGreaterThan(
		shortcutScore("以上", 503078),
	);
});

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

test("和作为高频连接字与会按相同倍率竞争，低频异读不继承加成", () => {
	expect(logicalCharacters.has("和")).toBe(true);
	expect(isCurrentGeneralFixedWord("和")).toBe(true);
	expect(shortcutScore("和", 2250796)).toBe(4501592);
	expect(shortcutScore("和", 2250796)).toBeGreaterThan(
		shortcutScore("会", 494735),
	);
	expect(shortcutScore("和", 9999)).toBe(9999);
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
