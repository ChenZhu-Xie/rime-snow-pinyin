import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./algebra";
import { allocateUnique } from "./shortcut-allocation";
import { compareFunctional } from "./shortcut-preference";
import { isCurrentGeneralFixedWord } from "./fixed-vocabulary";
import { rootPath } from "./paths";
import { readDictionary } from "../固顶编译器";

const characters = readDictionary(rootPath("snow_pinyin.dict.yaml"));
const frequencies = new Map(
	readFileSync(rootPath("scripts/data/shengbi-character-frequency.tsv"), "utf8")
		.split(/\r?\n/u)
		.filter((line) => !line.startsWith("#") && line.includes("\t"))
		.map((line) => {
			const [word, weight] = line.split("\t");
			return [word, Number(weight)] as const;
		}),
);
const maximum = new Map<string, number>();
for (const entry of characters)
	maximum.set(entry.word, Math.max(entry.weight, maximum.get(entry.word) ?? 0));

/** 当前读音按本字最高读音折算独立字频，稀有异读不能继承全字高频。 */
export function currentCharacterCandidates(algebra: SpellingAlgebra) {
	const sounds = new Map<string, string>();
	return characters.flatMap((entry) => {
		if (
			entry.weight <= 2 ||
			!/^\p{Script=Han}$/u.test(entry.word) ||
			!isCurrentGeneralFixedWord(entry.word) ||
			"的了".includes(entry.word)
		)
			return [];
		const reading = entry.syllables[0];
		let sound = sounds.get(reading);
		if (sound === undefined) {
			sound = algebra.apply(reading);
			sounds.set(reading, sound);
		}
		return [
			{
				word: entry.word,
				reading,
				sound,
				weight:
					((frequencies.get(entry.word) ?? entry.weight) * entry.weight) /
					maximum.get(entry.word)!,
			},
		];
	});
}

/** 一简先于标准两码；只使用本布局合法读音，不继承其他方案固定表。 */
export function selectCurrentCharacters(
	algebra: SpellingAlgebra,
	length: 1 | 2,
	reserved: Iterable<string> = [],
	locked: ReadonlyMap<string, string> = new Map(),
) {
	type Choice = ReturnType<typeof currentCharacterCandidates>[number];
	const pools = new Map<string, Choice[]>();
	for (const choice of currentCharacterCandidates(algebra)) {
		if (!/^[a-z]{2,3}$/u.test(choice.sound)) continue;
		const code = choice.sound.slice(0, length);
		if (locked.has(code)) continue;
		const pool = pools.get(code) ?? [];
		pool.push(choice);
		pools.set(code, pool);
	}
	return new Map([
		...locked,
		...[
			...allocateUnique(
				pools,
				() => length,
				compareFunctional,
				new Set([...reserved, ...locked.values()]),
			),
		].map(([code, entry]) => [code, entry.word] as const),
	]);
}
