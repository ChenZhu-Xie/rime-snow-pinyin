import { SpellingAlgebra } from "./algebra";
import { allocateUnique } from "./shortcut-allocation";
import { compareFunctional } from "./shortcut-preference";
import { isCurrentGeneralFixedWord } from "./fixed-vocabulary";
import { rootPath } from "./paths";
import { readDictionary } from "../固顶编译器";

const characters = readDictionary(rootPath("snow_pinyin.dict.yaml"));

/** 使用上游词典中本字本读音的一字词权重，不混入外部单字参考频率。 */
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
				weight: entry.weight,
			},
		];
	});
}

/** 一简只比上游字音权重，其他简字可取有限功能偏好；不继承其他方案固定表。 */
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
				length === 1
					? (a, b) =>
							b.weight - a.weight ||
							(a.word < b.word ? -1 : a.word > b.word ? 1 : 0)
					: compareFunctional,
				new Set([...reserved, ...locked.values()]),
			),
		].map(([code, entry]) => [code, entry.word] as const),
	]);
}
