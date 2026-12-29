import { suffixKeys } from "../固顶替代";
import { schemaSetting } from "./desktop-shortcuts";

export function spellingAlphabet(schema: string): string {
	return String(
		schemaSetting(schema + ".schema.yaml", "speller/alphabet") ?? "",
	);
}

// 声辅可被一简顶出，但最后一简仍可能需要确认。这里只计核心键。
export function shengbiOnePaths(
	ones: ReadonlyMap<string, string>,
	sb: ReadonlyMap<string, string>,
) {
	const paths = new Map<string, string>();
	for (const [left, a] of sb)
		for (const [right, b] of ones) paths.set(a + b, left + right);
	return paths;
}

export interface DirectShortcut {
	word: string;
	code: string;
	cost: number;
	mechanism: "tail" | "repeat";
}

/** 已确定首选核心的直接输出；标点键确认核心并输出，无需再计空格。 */
export function directShortcuts(
	cores: ReadonlyMap<string, string>,
	alphabet = "",
): DirectShortcut[] {
	const result: DirectShortcut[] = [];
	for (const [core, word] of cores) {
		if (!/^\p{Script=Han}+$/u.test(word)) continue;
		for (const [tail, key] of suffixKeys)
			if (!alphabet.includes(key))
				result.push({
					word: word + tail,
					code: core + key,
					cost: core.length + 1,
					mechanism: "tail",
				});
		if ([...word].length === 1) {
			result.push({
				word: word + word,
				code: core + "]",
				cost: core.length + 1,
				mechanism: "repeat",
			});
		}
	}
	return result;
}

export function cheaperDirectWords(
	cores: ReadonlyMap<string, string>,
	maximumCost: number,
	alphabet = "",
) {
	return new Set(
		directShortcuts(cores, alphabet)
			.filter((entry) => entry.cost <= maximumCost)
			.map((entry) => entry.word),
	);
}
