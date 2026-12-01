import { allocateUnique } from "./shortcut-allocation";
import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./algebra";
import { loadAuxiliarySemantics } from "./auxiliary-semantics";
import { rootPath } from "./paths";
import { loadVacancyFallbackSyllables } from "./runtime-vacancy";
import { compareFunctional } from "./shortcut-preference";
import { isGeneralFixedWord } from "./fixed-vocabulary";
import { readDictionary, readShapeCodes, toneOf } from "../固顶编译器";
import { isDirectlyComposableFixedWord } from "../固顶替代";
import { rejectedFixedWords } from "../固顶选优策略";

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const read = (file: string) => readFileSync(rootPath(file), "utf8");
const semantics = loadAuxiliarySemantics("21x21");
const strokeKeys = Object.fromEntries(
	["5", "1", "3", "2", "4"].map((digit, i) => [
		digit,
		semantics.shapeKeysByMeaning[i],
	]),
);
const characters = readDictionary(rootPath("snow_pinyin.dict.yaml"));
const characterFrequency = new Map(
	read("scripts/data/shengbi-character-frequency.tsv")
		.split(/\r?\n/u)
		.filter((line) => !line.startsWith("#") && line.includes("\t"))
		.map((line) => {
			const [word, weight] = line.split("\t");
			return [word, Number(weight)];
		}),
);
const strokes = new Map<string, string>();
for (const line of read("snow_bihua.dict.yaml").split(/\r?\n/u)) {
	const [word, code] = line.split("\t");
	if (!code || !/^\p{Script=Han}$/u.test(word)) continue;
	const tags = code.replace(/[1-5]/gu, "");
	if ((tags === "" || tags.includes("G")) && !strokes.has(word))
		strokes.set(word, code[0]);
}
const elementKeys = Object.fromEntries(
	read("lua/snow/radical_jiandao.txt")
		.trim()
		.split(/\r?\n/u)
		.map((line) => line.split("\t")),
);
const shapes = readShapeCodes(
	rootPath("snow_landao_chaifen.dict.yaml"),
	elementKeys,
);
const allWords = ["base", "ext", "user"]
	.flatMap((name) => readDictionary(rootPath(`snow_pinyin.${name}.dict.yaml`)))
	.filter(
		(entry) =>
			/^\p{Script=Han}{2}$/u.test(entry.word) &&
			entry.syllables.length === 2 &&
			!rejectedFixedWords.has(entry.word) &&
			!isDirectlyComposableFixedWord(entry.word),
	);
const words = allWords.filter((entry) => isGeneralFixedWord(entry.word));
// 空桶首选必须覆盖全部发布词典；候选选词仍优先基本、扩展与用户词库。
const coverageWords = [
	...allWords,
	...readDictionary(rootPath("snow_pinyin.tencent.dict.yaml")).filter(
		(entry) =>
			/^\p{Script=Han}{2}$/u.test(entry.word) &&
			entry.syllables.length === 2 &&
			!isDirectlyComposableFixedWord(entry.word),
	),
];

export const shengbiAudit = new Map<
	string,
	{
		characters: Record<string, string>;
		words: Record<string, string>;
		coveredWithinThreeKeys: Record<string, string>;
		vacantWordCodes: string[];
	}
>();

export function shengbiCharacters(
	algebra: SpellingAlgebra,
	reserved: Iterable<string>,
	auxiliary: "shape" | "tone",
) {
	const used = new Set(reserved);
	type Choice = { word: string; weight: number };
	const strokePools = new Map<string, Choice[]>();
	const tones = new Map<string, Choice[]>();
	const maxReadingWeight = new Map<string, number>();
	if (auxiliary === "tone") {
		for (const entry of characters)
			maxReadingWeight.set(
				entry.word,
				Math.max(entry.weight, maxReadingWeight.get(entry.word) ?? 0),
			);
	}
	for (const entry of characters) {
		if (
			entry.weight <= 2 ||
			!isGeneralFixedWord(entry.word) ||
			used.has(entry.word) ||
			!/^\p{Script=Han}$/u.test(entry.word)
		)
			continue;
		const stroke = strokes.get(entry.word);
		const first = algebra.apply(entry.syllables[0])[0];
		if (!first) continue;
		const weight = characterFrequency.get(entry.word) ?? entry.weight;
		const tone = toneOf(entry.syllables[0]);
		if (auxiliary === "tone" && tone && Number(tone) <= 4) {
			const code = first + semantics.toneKeysByTone[Number(tone) - 1];
			const values = tones.get(code) ?? [];
			values.push({
				word: entry.word,
				weight: weight * (entry.weight / maxReadingWeight.get(entry.word)!),
			});
			tones.set(code, values);
		}
		if (!stroke) continue;
		const code = first + strokeKeys[stroke];
		const values = strokePools.get(code) ?? [];
		values.push({
			word: entry.word,
			weight,
		});
		strokePools.set(code, values);
	}
	const result = new Map<string, string>();
	for (const pool of [tones, strokePools]) {
		for (const code of [...pool.keys()].sort(
			(a, b) => pool.get(a)!.length - pool.get(b)!.length || a.localeCompare(b),
		)) {
			if (result.has(code)) continue;
			const selected = pool
				.get(code)!
				.sort(compareFunctional)
				.find((entry) => !used.has(entry.word));
			if (!selected) continue;
			result.set(code, selected.word);
			used.add(selected.word);
		}
	}
	if (result.size !== 105)
		throw new Error(
			`声笔码必须覆盖 105 桶，实际 ${result.size}；空桶：${[
				..."bpmfdtnlgkhjqxzcsrywe",
			]
				.flatMap((initial) =>
					[...semantics.shapeKeysByMeaning].map((key) => initial + key),
				)
				.filter((code) => !result.has(code))
				.join("、")}`,
		);
	return result;
}

// 所有布局从语义重新生成，不把上一次产物当作选词偏好。
export function migrateShengbiFixed(
	source: string,
	algebra: SpellingAlgebra,
	auxiliary: "shape" | "tone",
	schema: string,
) {
	const lines = source.trimEnd().split("\n");
	const ones = new Map(
		lines
			.filter((line) => /^[a-z]\t/u.test(line))
			.map((line) => {
				const [code, text] = line.split("\t");
				return [code, text.split(" ")[0]];
			}),
	);
	const shengbi = shengbiCharacters(
		algebra,
		[...ones.values(), "的", "了"],
		auxiliary,
	);
	const shortWords = new Set([...ones.values(), ...shengbi.values()]);
	const used = new Set<string>();
	const covered = new Map<string, string>();
	let section = "";
	for (const line of lines) {
		if (line.startsWith("#")) {
			section = line.slice(1).trim();
			continue;
		}
		if (section === "二简词" && line.includes("\t"))
			used.add(line.split("\t")[1].split(" ")[0]);
		if (section !== "630" && line.includes("\t")) {
			const [code, text] = line.split("\t");
			if (code.length <= 3 && /^\p{Script=Han}{2}$/u.test(text.split(" ")[0]))
				covered.set(text.split(" ")[0], code);
		}
	}
	// 空桶的 SS 与 SSB 也是简词入口：按原生词频确定首选，显式固顶优先；
	// 补辅时让出 SS 首选，不能把同一词的另一条路径重复计作收益。
	const pairPools = new Map<string, Map<string, number>>();
	const reservedPattern = read(`${schema}.schema.yaml`).match(
		/reserved_initial_pair_pattern:\s*"([^"]+)"/u,
	)?.[1];
	const reservedPairs = reservedPattern
		? new RegExp(reservedPattern)
		: undefined;
	const fallback = loadVacancyFallbackSyllables();
	// Rime Projection 逐项改写 derive；规范占桶取最终分支，不能把只接受
	// 旧拼写的其他分支也算作占桶。词语查询则必须覆盖所有 derive 声母。
	const projection = new SpellingAlgebra(
		rootPath(`${schema}.schema.yaml`),
		"vacancy/canonical_format",
	);
	const spellings = new SpellingAlgebra(
		rootPath(`${schema}.schema.yaml`),
		"speller/algebra",
	);
	const initialOptions = new Map<string, string[]>();
	const initialsFor = (reading: string) => {
		let options = initialOptions.get(reading);
		if (!options) {
			options = [
				...new Set(
					spellings
						.applyAll(reading)
						.filter((code) => /^[bpmfdtnlgkhjqxzcsrywe][a-z]+$/u.test(code))
						.map((code) => code[0]),
				),
			];
			initialOptions.set(reading, options);
		}
		return options;
	};
	const occupied = new Set(
		characters
			.filter(
				(entry) => !fallback.has(entry.syllables[0].replace(/[1-5]$/u, "")),
			)
			.map((entry) => projection.apply(entry.syllables[0]).slice(0, 2)),
	);
	const firstAuxiliaryPosition = schema === "snow_liandao" ? 0 : 1;
	for (const entry of coverageWords) {
		const firstAuxiliary =
			auxiliary === "shape"
				? shapes.get([...entry.word][firstAuxiliaryPosition])?.[0]
				: semantics.toneKeysByTone[
						Number(toneOf(entry.syllables[firstAuxiliaryPosition])) - 1
					];
		for (const first of initialsFor(entry.syllables[0])) {
			for (const second of initialsFor(entry.syllables[1])) {
				const main = first + second;
				if (occupied.has(main) || reservedPairs?.test(main)) continue;
				for (const code of firstAuxiliary
					? [main, main + firstAuxiliary]
					: [main]) {
					const pool = pairPools.get(code) ?? new Map<string, number>();
					pool.set(
						entry.word,
						Math.max(pool.get(entry.word) ?? 0, entry.weight),
					);
					pairPools.set(code, pool);
				}
			}
		}
	}
	const fixedRows = new Map(
		lines
			.filter((line) => !line.startsWith("#") && line.includes("\t"))
			.map((line) => {
				const [code, text] = line.split("\t");
				return [code, text.split(" ")[0]];
			}),
	);
	for (const [code, pool] of [...pairPools].sort(
		([a], [b]) => a.length - b.length || a.localeCompare(b),
	)) {
		// 空桶路径在 shape_filter 中只保留二字词；旧兼容音码上的单字固顶
		// 也会被过滤，不能把它当作拦住简词的首选。
		const fixed = fixedRows.get(code);
		const choice =
			(fixed && /^\p{Script=Han}{2}$/u.test(fixed) ? fixed : undefined) ??
			[...pool]
				.sort((a, b) => b[1] - a[1] || compareText(a[0], b[0]))
				.find(
					([word]) =>
						code.length === 2 || covered.get(word) !== code.slice(0, 2),
				)?.[0];
		if (choice && /^\p{Script=Han}{2}$/u.test(choice))
			covered.set(choice, code);
	}
	for (const word of covered.keys()) used.add(word);
	const soundCache = new Map<string, string>();
	const initial = (reading: string) => {
		if (!soundCache.has(reading))
			soundCache.set(reading, algebra.apply(reading)[0] ?? "");
		return soundCache.get(reading)!;
	};
	const pools = new Map<string, Array<{ word: string; weight: number }>>();
	for (const entry of words) {
		// 不为填槽采用「啊嗷／吧务」等低频项；沿用原调辅简词的千频门槛。
		if (used.has(entry.word) || entry.weight < 1_000) continue;
		const first = initial(entry.syllables[0]);
		const suffix =
			auxiliary === "shape"
				? shapes.get([...entry.word][1])?.slice(0, 2)
				: [toneOf(entry.syllables[1]), toneOf(entry.syllables[0])]
						.map((tone) => tone && semantics.toneKeysByTone[Number(tone) - 1])
						.join("");
		if (!first || suffix?.length !== 2) continue;
		const code = first + suffix;
		const values = pools.get(code) ?? [];
		values.push({
			word: entry.word,
			weight: entry.weight,
		});
		pools.set(code, values);
	}
	const shortcuts = new Map(shengbi);
	for (const [code, candidate] of allocateUnique(
		pools,
		() => 3,
		compareFunctional,
		used,
	)) {
		shortcuts.set(code, candidate.word);
		used.add(candidate.word);
	}
	const initials = "bpmfdtnlgkhjqxzcsrywe";
	shengbiAudit.set(schema, {
		characters: Object.fromEntries([...shengbi].sort()),
		words: Object.fromEntries(
			[...shortcuts].filter(([code]) => code.length === 3).sort(),
		),
		coveredWithinThreeKeys: Object.fromEntries(
			[...covered].sort(([a], [b]) => compareText(a, b)),
		),
		vacantWordCodes: [...initials]
			.flatMap((first) =>
				[...semantics.shapeKeysByMeaning].flatMap((second) =>
					[...semantics.shapeKeysByMeaning].map(
						(third) => first + second + third,
					),
				),
			)
			.filter((code) => !shortcuts.has(code))
			.sort(),
	});
	// 固顶全码不再占用简码字；其他真实单字按词典读音权重递补，英数别名保留。
	const assignedSingles = new Set(
		lines
			.filter((line) => !line.startsWith("#") && line.includes("\t"))
			.flatMap((line) => {
				const [code, text] = line.split("\t");
				return code.length >= 2 &&
					/^[a-z]{2}[aviuo]*$/u.test(code) &&
					!/[aviuo]/u.test(code[1])
					? text
							.split(" ")
							.filter(
								(word) =>
									/^\p{Script=Han}$/u.test(word) && !shortWords.has(word),
							)
					: [];
			}),
	);
	const singles = new Map<string, Array<{ word: string; weight: number }>>();
	for (const entry of characters) {
		if (
			!isGeneralFixedWord(entry.word) ||
			shortWords.has(entry.word) ||
			!/^\p{Script=Han}$/u.test(entry.word)
		)
			continue;
		const sound = algebra.apply(entry.syllables[0]).slice(0, 2);
		if (sound.length !== 2) continue;
		const pool = singles.get(sound) ?? [];
		pool.push({ word: entry.word, weight: entry.weight });
		singles.set(sound, pool);
	}
	for (const pool of singles.values())
		pool.sort((a, b) => b.weight - a.weight || compareText(a.word, b.word));
	section = "";
	const output: string[] = [];
	for (const line of lines) {
		if (line.startsWith("#")) {
			section = line.slice(1).trim();
			output.push(line);
			if (section === "630")
				output.push(
					...[...shortcuts].sort().map(([code, word]) => `${code}\t${word}`),
				);
			continue;
		}
		if (section === "630") continue;
		if (!line.includes("\t")) {
			output.push(line);
			continue;
		}
		const [code, text] = line.split("\t");
		if (code.length <= 1) {
			output.push(line);
			continue;
		}
		const values = text.split(" ").filter((word) => !shortWords.has(word));
		if (
			values.length !== text.split(" ").length &&
			!values.some((word) => /^\p{Script=Han}$/u.test(word))
		) {
			const replacement = singles.get(code.slice(0, 2))?.find((entry) => {
				if (assignedSingles.has(entry.word)) return false;
				if (code.length === 2) return true;
				if (auxiliary === "shape")
					return shapes.get(entry.word)?.startsWith(code.slice(2));
				return characters.some(
					(c) =>
						c.word === entry.word && algebra.apply(c.syllables[0]) === code,
				);
			});
			if (replacement) {
				values.unshift(replacement.word);
				assignedSingles.add(replacement.word);
			} else if (values.length) values.unshift("∅");
		}
		if (values.length) output.push(`${code}\t${values.join(" ")}`);
	}
	return `${output.join("\n")}\n`;
}
