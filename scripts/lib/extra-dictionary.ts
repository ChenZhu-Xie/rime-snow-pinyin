import { readFileSync } from "node:fs";
export interface DictionaryEntry {
	word: string;
	syllables: string[];
	weight: number;
}
export function readDictionary(path: string): DictionaryEntry[] {
	const entries: DictionaryEntry[] = [];
	for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
		if (!line.includes("\t") || line.startsWith("#")) continue;
		const [word, reading, weightText] = line.split("\t");
		if (!word || !reading || reading.startsWith("~")) continue;
		entries.push({
			word,
			syllables: reading.split(" "),
			weight: Number(weightText) || 0,
		});
	}
	return entries;
}

export function plainSyllable(syllable: string) {
	return syllable.replace(/[1-5]$/, "").toLowerCase();
}

export function toneOf(syllable: string) {
	return syllable.match(/[1-5]$/)?.[0] ?? null;
}

export function encodeShape(
	elements: string,
	shapeElementKeys: Readonly<Record<string, string>>,
) {
	let result = "";
	for (const element of elements) result += shapeElementKeys[element] ?? "";
	return result;
}

export function readShapeCodes(
	dictionaryPath: string,
	shapeElementKeys: Readonly<Record<string, string>>,
) {
	const result = new Map<string, string>();
	for (const line of readFileSync(dictionaryPath, "utf8").split(/\r?\n/)) {
		if (!line.includes("\t") || line.startsWith("#")) continue;
		const [character, elements] = line.split("\t");
		if (!character || !elements) continue;
		result.set(character, encodeShape(elements, shapeElementKeys));
	}
	return result;
}

// 与 lua/snow/auxiliary_semantics.lua 中的折横撇竖点、一二三四轻、横竖撇点折同序。
export const semantics = {
	"21x21": {
		shapeKeysByMeaning: "avuio",
		toneKeysByTone: "ivuao",
		strokeKeysByStroke: "viuoa",
	},
	"21x26": {
		shapeKeysByMeaning: "aeuio",
		toneKeysByTone: "ieuao",
		strokeKeysByStroke: "eiuoa",
	},
};

// 与番外笔画过滤器中的补充笔顺对应，不改动公共词典。
export const extraStrokes: Record<string, string> = {
	尖: "234134",
	尘: "234121",
	尜: "234134234",
};
