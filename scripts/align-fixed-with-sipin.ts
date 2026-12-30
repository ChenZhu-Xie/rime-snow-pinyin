import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SpellingAlgebra } from "./lib/algebra";
import { loadAuxiliarySemantics } from "./lib/auxiliary-semantics";
import { bracketCoveredUpperWords } from "./lib/bracket-shortcuts";
import { characterReadingPriorities } from "./lib/character-reading-priorities";
import { connectorShortcutPlan } from "./lib/connector-shortcuts";
import { selectCurrentCharacters } from "./lib/current-fixed-characters";
import {
	liandaoReviewedThirds,
	reviewedShapeThirds,
	reviewedThirdReleases,
	reviewedToneReleases,
	schemaOneKeyOverrides,
	schemaShengbiOverrides,
	schemaSoftFilterOverrides,
} from "./lib/schema-character-overrides";
import { addNumberAliases, numeralReadings } from "./lib/fixed-number-aliases";
import {
	filterGeneralFixedContent,
	liandaoTwo,
	isExcludedShortcutCharacter,
	fixedWordEligibility,
	isCurrentGeneralFixedWord,
	normalizeFixedSections,
} from "./lib/fixed-vocabulary";
import {
	toneCharacters,
	firstStrokeKey,
	migrateShengbiFixed,
	shengbiAudit,
	shengbiCharacters,
} from "./lib/shengbi";
import { compareNonPoppingFunctional } from "./lib/shortcut-preference";
import {
	selectThreeKeyFixed,
	type ThreeKeyFixedCandidate,
} from "./lib/three-key-fixed";
import {
	mergeDictionaries,
	readDictionary,
	readShapeCodes,
	toneOf,
} from "./固顶编译器";
import { spellingAlphabet } from "./lib/direct-shortcuts";
import { isDirectlyComposableFixedWord } from "./固顶替代";

interface Target {
	schema: string;
	fixed: string;
	kind: "21x21" | "21x26";
	auxiliary: "shape" | "tone";
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const targets: Target[] = [
	{
		schema: "snow_chandao.schema.yaml",
		fixed: "snow_chandao.fixed.txt",
		kind: "21x26",
		auxiliary: "shape",
	},
	{
		schema: "snow_liudao.schema.yaml",
		fixed: "snow_liudao.fixed.txt",
		kind: "21x21",
		auxiliary: "shape",
	},
	{
		schema: "snow_huandao.schema.yaml",
		fixed: "snow_huandao.fixed.txt",
		kind: "21x26",
		auxiliary: "shape",
	},
	{
		schema: "snow_zhudao.schema.yaml",
		fixed: "snow_zhudao.fixed.txt",
		kind: "21x21",
		auxiliary: "shape",
	},
	{
		schema: "snow_zhupin.schema.yaml",
		fixed: "snow_zhupin.fixed.txt",
		kind: "21x21",
		auxiliary: "tone",
	},
	{
		schema: "snow_landao.schema.yaml",
		fixed: "snow_landao.fixed.txt",
		kind: "21x21",
		auxiliary: "shape",
	},
	{
		schema: "snow_lanpin.schema.yaml",
		fixed: "snow_lanpin.fixed.txt",
		kind: "21x21",
		auxiliary: "tone",
	},
	{
		schema: "snow_jiandao.schema.yaml",
		fixed: "snow_jiandao.fixed.txt",
		kind: "21x21",
		auxiliary: "shape",
	},
	{
		schema: "snow_sanpin.schema.yaml",
		fixed: "snow_sanpin.fixed.txt",
		kind: "21x21",
		auxiliary: "tone",
	},
	{
		schema: "snow_hedao.schema.yaml",
		fixed: "snow_hedao.fixed.txt",
		kind: "21x26",
		auxiliary: "shape",
	},
	{
		schema: "snow_hepin.schema.yaml",
		fixed: "snow_hepin.fixed.txt",
		kind: "21x26",
		auxiliary: "tone",
	},
	{
		schema: "snow_liandao.schema.yaml",
		fixed: "snow_liandao.fixed.txt",
		kind: "21x21",
		auxiliary: "shape",
	},
];

function read(path: string): string {
	return readFileSync(resolve(root, path), "utf8").replace(/\r\n/gu, "\n");
}

const readingPriorities = characterReadingPriorities(
	read("scripts/data/tygf-pinyin.tsv"),
);

const dictionaryFiles = [
	"snow_pinyin.dict.yaml",
	"snow_pinyin.base.dict.yaml",
	"snow_pinyin.ext.dict.yaml",
	"snow_pinyin.tencent.dict.yaml",
	"snow_pinyin.user.dict.yaml",
];
let dictionary_entries_cache: ReturnType<typeof mergeDictionaries> | undefined;
function replacementDictionaryEntries() {
	if (!dictionary_entries_cache) {
		dictionary_entries_cache = mergeDictionaries(
			dictionaryFiles.flatMap((file) => readDictionary(resolve(root, file))),
		);
	}
	return dictionary_entries_cache;
}

let shape_codes_cache: ReturnType<typeof readShapeCodes> | undefined;
function replacementShapeCodes() {
	if (!shape_codes_cache) {
		const shape_element_keys: Record<string, string> = {};
		for (const line of read("lua/snow/radical_jiandao.txt").split("\n")) {
			const [element, code] = line.split("\t");
			if (element && code) shape_element_keys[element] = code;
		}
		shape_codes_cache = readShapeCodes(
			resolve(root, "snow_landao_chaifen.dict.yaml"),
			shape_element_keys,
		);
	}
	return shape_codes_cache;
}

const shenyunLetters = JSON.parse(
	read("config/shenyun-21x26-letter-buckets.json"),
) as {
	letters: Array<{
		letter: string;
		code: string;
		naturalTop3: Array<{ text: string }>;
	}>;
};
const keytaoLetterByCode = new Map(
	[
		...[..."bpmfdtnlgkhjqxzcsrwye"].map((letter) => ({
			letter,
			code: `${letter}c`,
		})),
		...[
			{ letter: "v", code: "xg" },
			{ letter: "i", code: "xl" },
			{ letter: "u", code: "xh" },
			{ letter: "o", code: "xd" },
			{ letter: "a", code: "xw" },
		],
	].map((entry) => [entry.code, entry.letter]),
);

function oneKeyReferences(
	targetAlgebra: SpellingAlgebra,
	schema: string,
): Map<string, string> {
	return selectCurrentCharacters(
		targetAlgebra,
		1,
		[],
		schemaOneKeyOverrides(schema),
		undefined,
		undefined,
		// 23×23 方案的分号和斜杠编码声韵，「的」「了」按本读音权重竞争一简。
		!["snow_liudao", "snow_zhudao", "snow_zhupin", "snow_chandao"].includes(
			schema,
		),
	);
}

function baseReferences(
	targetAlgebra: SpellingAlgebra,
	reservedWords: Iterable<string>,
	schema: string,
	locked = new Map<string, string>(),
): Map<string, string> {
	const { exemptions, additions } = schemaSoftFilterOverrides(schema);
	const reserved = new Set(reservedWords);
	const result = selectCurrentCharacters(
		targetAlgebra,
		2,
		reserved,
		locked,
		exemptions,
		additions,
	);
	if (schema === "snow_liandao") {
		const used = new Set([...reserved, ...result.values()]);
		for (const { word, reading, weight } of readingPriorities
			.filter((e) => liandaoTwo.has(e.word))
			.sort((a, b) => b.weight - a.weight)) {
			if (weight <= 2 || used.has(word) || isExcludedShortcutCharacter(word))
				continue;
			const code = targetAlgebra.apply(reading);
			if (code.length !== 2 || result.has(code)) continue;
			result.set(code, word);
			used.add(word);
		}
	}
	return result;
}

// 同一读音取全部发布词典中的最高单字权重。字母伪音节不参与占桶。
let readingWeights: Map<string, number> | undefined;
function soundBuckets(schema: string) {
	if (!readingWeights) {
		readingWeights = new Map();
		for (const filename of dictionaryFiles) {
			for (const line of read(filename).split("\n")) {
				const [text, spelling, rawWeight] = line.split("\t");
				if (
					!/^\p{Script=Han}$/u.test(text) ||
					!spelling ||
					spelling.startsWith("~")
				)
					continue;
				readingWeights.set(
					spelling,
					Math.max(readingWeights.get(spelling) ?? 0, Number(rawWeight) || 0),
				);
			}
		}
	}
	const algebra = new SpellingAlgebra(
		resolve(root, `${schema}.schema.yaml`),
		"vacancy/canonical_format",
	);
	const occupied = new Set<string>();
	const marginal = new Set<string>();
	const derived = new Set<string>();
	// 鹤拼把第三码声调直接写入主码。只有该调确有单字，1 才能从简词导航转交部首。
	const toneKeys =
		schema === "snow_hepin"
			? loadAuxiliarySemantics("21x26").toneKeysByTone
			: undefined;
	const toned = new Set<string>();
	for (const [reading, weight] of readingWeights) {
		const spellings = algebra.applyAll(reading);
		for (const spelling of spellings) {
			const code = spelling.slice(0, 2);
			if (!/^[a-z;,./]{2}$/u.test(code)) continue;
			(weight > 1 ? occupied : marginal).add(code);
			if (weight > 1 && spellings.length > 1) derived.add(code);
			const key = toneKeys?.[Number(reading.at(-1)) - 1];
			if (key && weight <= 1) toned.add(code + key);
		}
	}
	for (const code of occupied) marginal.delete(code);
	for (const code of toned) {
		if (marginal.has(code.slice(0, 2))) marginal.add(code);
	}
	return { occupied, marginal, derived };
}

function renderSoundBuckets() {
	const classic = soundBuckets("snow_sanpin");
	const keys = (codes: Iterable<string>) =>
		[...codes]
			.sort()
			.map((code) => `["${code}"] = true`)
			.join(", ");
	return [
		"-- 由 scripts/align-fixed-with-sipin.ts 生成。经典两套共用声韵，派生分支也占桶。",
		"return {",
		`  classic_derived = { ${keys(classic.derived)} },`,
		...["snow_sanpin", "snow_lanpin", "snow_zhupin", "snow_hepin"].map(
			(schema) => `  ${schema} = { ${keys(soundBuckets(schema).marginal)} },`,
		),
		"}",
		"",
	].join("\n");
}

function phraseReferences(
	targetAlgebra: SpellingAlgebra,
	schema: string,
): Map<string, string> {
	// 经典两套的声母飞键和 uang 双拼写均占桶；分配简词声母仍用规范拼写。
	const { occupied } = soundBuckets(schema);
	const alphabet = spellingAlphabet(schema);
	const bracketUpper = bracketCoveredUpperWords(schema);
	const result = new Map<string, string>();
	const used = new Set<string>();
	for (const entry of replacementDictionaryEntries()
		.filter(
			(entry) =>
				entry.syllables.length === 2 &&
				/^\p{Script=Han}{2}$/u.test(entry.word) &&
				isCurrentGeneralFixedWord(entry.word) &&
				!isDirectlyComposableFixedWord(entry.word, alphabet) &&
				!bracketUpper.has(entry.word) &&
				entry.weight >= 1000,
		)
		.sort(compareNonPoppingFunctional)) {
		const code = entry.syllables
			.map((reading) => targetAlgebra.apply(reading)[0])
			.join("");
		if (
			code.length === 2 &&
			!occupied.has(code) &&
			!result.has(code) &&
			!used.has(entry.word)
		) {
			result.set(code, entry.word);
			used.add(entry.word);
		}
	}
	return result;
}

function mergeFirst(candidates: string, word: string): string {
	const suffixes = candidates
		.split(" ")
		.filter(
			(value) => value && value !== "∅" && !/^\p{Script=Han}+$/u.test(value),
		);
	return [word, ...suffixes].join(" ");
}

function threeKeyShapeReferences(
	algebra: SpellingAlgebra,
	reservedWords: Iterable<string>,
	kind: Target["kind"],
	schema: string,
): Map<string, string> {
	const fillLiandao = schema === "snow_liandao";
	const sourceSemantics = loadAuxiliarySemantics("21x21");
	const targetSemantics = loadAuxiliarySemantics(kind);
	const shapeKeyMap = new Map(
		[...sourceSemantics.shapeKeysByMeaning].map((key, index) => [
			key,
			targetSemantics.shapeKeysByMeaning[index],
		]),
	);
	const shapes = replacementShapeCodes();
	const candidates: ThreeKeyFixedCandidate[] = [];
	const soundByReading = new Map<string, string>();
	for (const { word, reading, weight } of readingPriorities) {
		let sound = soundByReading.get(reading);
		if (sound === undefined) {
			sound = algebra.apply(reading);
			soundByReading.set(reading, sound);
		}
		const shape = shapes.get(word);
		const firstShape = shape && shapeKeyMap.get(shape[0]);
		if (
			sound.length !== 2 ||
			!firstShape ||
			(!isCurrentGeneralFixedWord(word) &&
				!(
					fillLiandao && liandaoReviewedThirds.get(word) === sound + firstShape
				))
		)
			continue;
		candidates.push({
			code: sound + firstShape,
			word,
			reading,
			weight,
		});
	}
	const reserved = new Set(reservedWords);
	const chosen = selectThreeKeyFixed(candidates, reserved, 10_000);
	// 「已」仍走 yfav，给原本须四键的「以」保留首形入口。
	if (
		schema === "snow_zhudao" &&
		chosen.get("yfa") === "已" &&
		!reserved.has("以") &&
		candidates.some(
			(c) => c.word === "以" && c.reading === "yi3" && c.code === "yfa",
		)
	)
		chosen.set("yfa", "以");
	for (const {
		code,
		original,
		alternative,
		alternativeReading,
		replacement,
		reading,
	} of reviewedThirdReleases[schema] ?? []) {
		if (
			chosen.get(code) !== original ||
			reserved.has(replacement) ||
			[...chosen.values()].includes(replacement) ||
			chosen.has(alternative)
		)
			continue;
		if (
			candidates.some(
				(c) =>
					c.word === original &&
					c.code === alternative &&
					c.reading === alternativeReading,
			) &&
			candidates.some(
				(c) =>
					c.word === replacement &&
					c.code === code &&
					c.reading === reading &&
					c.weight >= 10000,
			)
		)
			chosen.set(code, replacement);
	}
	if (fillLiandao) {
		// 原有一万档先分完；补位只看空码。本轮八千档之外仅补双内核实测的「甜」。
		const extra = selectThreeKeyFixed(
			candidates.filter(
				(c) =>
					!chosen.has(c.code) &&
					(c.weight >= 8000 ||
						(c.word === "甜" && c.reading === "tian2" && c.code === "tfu")),
			),
			[...reserved, ...chosen.values()],
			5000,
		);
		for (const [code, word] of extra) chosen.set(code, word);
	}
	if (schema === "snow_chandao") {
		// 先锁住高频字，后两轮只补仍空的声韵形码，且不重复占用简字。
		for (const threshold of [8000, 5000]) {
			const extra = selectThreeKeyFixed(
				candidates.filter((c) => !chosen.has(c.code)),
				[...reserved, ...chosen.values()],
				threshold,
			);
			for (const [code, word] of extra) chosen.set(code, word);
			console.log("蝉道三码补空", threshold, extra.size);
		}
	}
	const reviewed = fillLiandao
		? liandaoReviewedThirds
		: reviewedShapeThirds[schema];
	if (reviewed) {
		// 不挤占已选字。审阅记录只允许本布局的指定音形组合参加末轮。
		const used = new Set([...reserved, ...chosen.values()]);
		for (const { word, code, weight } of candidates) {
			if (
				reviewed.get(word) !== code ||
				weight < 200 ||
				isExcludedShortcutCharacter(word) ||
				used.has(word) ||
				chosen.has(code)
			)
				continue;
			chosen.set(code, word);
			used.add(word);
		}
	}
	return chosen;
}

function refreshShapeThirds(
	source: string,
	target: Target,
	algebra: SpellingAlgebra,
): string {
	if (target.kind !== "21x21" || target.auxiliary !== "shape") return source;
	const rows = source.trimEnd().split("\n");
	const reserved = new Set<string>();
	const protectedCodes = new Set<string>();
	const isThird = (code: string) => /^[a-z;/][^aviuo][aviuo]$/u.test(code);
	for (const row of rows) {
		if (row.startsWith("#") || !row.includes("\t")) continue;
		const [code, text] = row.split("\t");
		if (isThird(code) && /[A-Za-z0-9]/u.test(text)) protectedCodes.add(code);
		if (code.length <= 2 || (isThird(code) && /[A-Za-z0-9]/u.test(text)))
			for (const word of text.split(" "))
				if (/^\p{Script=Han}$/u.test(word)) reserved.add(word);
	}
	const chosen = threeKeyShapeReferences(
		algebra,
		reserved,
		"21x21",
		target.schema.replace(".schema.yaml", ""),
	);
	for (const code of protectedCodes) chosen.delete(code);
	const promoted = new Set(chosen.values());
	const output: string[] = [];
	for (const row of rows) {
		if (row.startsWith("#") || !row.includes("\t")) {
			output.push(row);
			continue;
		}
		const [code, text] = row.split("\t");
		if (
			isThird(code) &&
			!/[A-Za-z0-9]/u.test(text) &&
			text.split(" ").every((w) => /^\p{Script=Han}$/u.test(w))
		)
			continue;
		if (code.length > 3) {
			const values = text.split(" ").filter((w) => !promoted.has(w));
			if (values.length) output.push(`${code}\t${values.join(" ")}`);
		} else output.push(row);
	}
	while (output.at(-1) === "# 单字" || output.at(-1) === "") output.pop();
	return (
		output
			.concat(
				"# 单字",
				[...chosen].sort().map(([code, word]) => `${code}\t${word}`),
			)
			.join("\n") + "\n"
	);
}

// 调辅方案没有通用的三级单字固顶层。仅在已审阅的同音竞争仍成立时补位。
function addReviewedToneSingles(
	source: string,
	target: Target,
	algebra: SpellingAlgebra,
) {
	const schema = target.schema.replace(".schema.yaml", "");
	if (target.auxiliary !== "tone") return source;
	const slots = reviewedToneReleases(schema);
	if (!slots.length) return source;
	const keys = loadAuxiliarySemantics(target.kind);
	const rows = source.split("\n");
	const used = new Set<string>(),
		occupied = new Set<string>();
	for (const line of rows) {
		if (line.startsWith("#") || !line.includes("\t")) continue;
		const [code, text] = line.split("\t");
		occupied.add(code);
		used.add(text.split(" ")[0]);
	}
	const weight = (word: string, reading: string) =>
		readingPriorities.find((r) => r.word === word && r.reading === reading)
			?.weight ?? 0;
	const extra: string[] = [];
	for (const { word, code, original, reading, keep, keepCode } of slots) {
		const sound = algebra.apply(reading);
		const tone = keys.toneKeysByTone[Number(toneOf(reading)) - 1];
		const main = sound.slice(0, 2) + tone;
		const stroke = firstStrokeKey(word, keys);
		const retained =
			algebra.apply(keep).slice(0, 2) +
			keys.toneKeysByTone[Number(toneOf(keep)) - 1];
		if (
			!tone ||
			!main.startsWith(sound) ||
			!retained.startsWith(keepCode) ||
			(occupied.has(keepCode) &&
				!rows.some(
					(line) => line.split(" ")[0] === keepCode + "\t" + original,
				)) ||
			sound.length < 2 ||
			(code !== main &&
				!(
					stroke &&
					stroke === firstStrokeKey(original, keys) &&
					code === main + stroke
				)) ||
			weight(word, reading) < 200 ||
			!weight(original, reading) ||
			weight(original, keep) <= weight(original, reading) ||
			!isCurrentGeneralFixedWord(word) ||
			isExcludedShortcutCharacter(word) ||
			used.has(word) ||
			occupied.has(code)
		)
			throw new Error(schema + " 多音字补位需复核：" + code + " " + word);
		extra.push(code + "\t" + word);
		used.add(word);
		occupied.add(code);
	}
	const section = rows.indexOf("# 单字");
	if (section < 0) throw new Error(schema + " 缺少单字段");
	rows.splice(section + 1, 0, ...extra.sort());
	return rows.join("\n");
}

function render21x26(
	schema: string,
	source: string,
	ones: Map<string, string>,
	bases: Map<string, string>,
	phrases: Map<string, string>,
	targetAlgebra: SpellingAlgebra,
	auxiliary: Target["auxiliary"],
	letters = shenyunLetters,
): string {
	const letterByCode = new Map(
		letters.letters.map((entry) => [entry.code, entry]),
	);
	const original = new Map<string, string>();
	for (const line of source.split("\n")) {
		if (!line.startsWith("#") && line.includes("\t")) {
			const [code, candidates] = line.split("\t");
			// 旧布局的字母后缀不能随汉字行继续迁移；只由当前字母桶表重建。
			original.set(
				code,
				candidates
					.split(" ")
					.filter((value) => !/^[A-Za-z]$/u.test(value))
					.join(" "),
			);
		}
	}
	const letterCodes = new Set(letterByCode.keys());
	const mergeOriginal = (code: string, word: string): string =>
		original.has(code) ? mergeFirst(original.get(code) ?? "", word) : word;
	const sanKey = targetAlgebra.apply("san1").slice(0, 1);
	if (sanKey && !ones.has(sanKey)) ones.set(sanKey, "三");
	const reservedWords = new Set([...ones.values(), ...bases.values()]);
	for (const { code, naturalTop3 } of letters.letters) {
		reservedWords.add(bases.get(code) ?? naturalTop3[0]?.text ?? "");
	}
	const threeKeySingles =
		auxiliary === "shape"
			? threeKeyShapeReferences(targetAlgebra, reservedWords, "21x26", schema)
			: new Map<string, string>();
	const plan = connectorShortcutPlan(
		schema,
		ones,
		new Set([...bases.keys(), ...threeKeySingles.keys(), ...letterCodes]),
	);
	phrases = new Map(
		plan.selected
			.filter((entry) => entry.route === "SS")
			.map((entry) => [entry.code, entry.word]),
	);
	const output = [
		schema === "snow_chandao"
			? "# 冰雪蝉道 23×30 固顶候选，声声空桶与大写连接联合去重。"
			: "# 冰雪神韵 21×26 固顶候选；按当前布局、通用字词与频率选字，二字词短码与大写连接联合去重。",
		"# 一级简码只固定首选；二简词只占用无单字音节的空槽；字母保持大写第 2、小写第 3。",
		schema === "snow_chandao"
			? "# 声调并入韵码，形辅序 21/21/13。"
			: "# 五辅扩展位继续由冰雪鹤道、冰雪鹤拼各自的形辅／声调语义决定。",
		...(auxiliary === "shape"
			? [
					"# 三级单字取两码主码＋第一形辅；按当前读音常用度与有限搭配偏好选择，低频桶不强填，详见 docs/fixed-candidates.md。",
				]
			: []),
		"# 一级简码",
		...[...ones]
			.sort()
			.map(([code, word]) => `${code}\t${mergeOriginal(code, word)}`),
		"# 单字",
		...[...bases, ...threeKeySingles]
			.filter(([code]) => !letterCodes.has(code))
			.sort()
			.map(([code, word]) => `${code}\t${mergeOriginal(code, word)}`),
		"# 二简词",
		...[...phrases].sort().map(([code, word]) => `${code}\t${word}`),
		"# 声声辅简词",
		...plan.selected
			.filter((entry) => entry.route === "SSB")
			.map((entry) => `${entry.code}\t${entry.word}`),
		"# 字母",
		...letters.letters.map(({ code }) => {
			const entry = letterByCode.get(code);
			const word = bases.get(code) ?? "∅";
			return `${code}\t${word} ${entry?.letter.toUpperCase()} ${entry?.letter}`;
		}),
	];
	return `${output.join("\n")}\n`;
}

export function alignFixedContent(fixed: string, _source = ""): string {
	return normalizeFixedSections(
		filterGeneralFixedContent(
			alignEligibleFixedContent(fixed),
			fixedWordEligibility(fixed),
		),
	);
}

function alignEligibleFixedContent(fixed: string): string {
	const target = targets.find((entry) => entry.fixed === fixed);
	if (!target) throw new Error(`不支持对齐固顶文件：${fixed}`);
	const algebra = new SpellingAlgebra(
		resolve(root, target.schema),
		"speller/algebra",
		{ derive: false },
	);
	const schema = target.schema.replace(".schema.yaml", "");
	if (target.kind === "21x21") {
		const classic =
			fixed === "snow_jiandao.fixed.txt" || fixed === "snow_sanpin.fixed.txt";
		const ones = oneKeyReferences(algebra, schema);
		const shengbiLocked = schemaShengbiOverrides(schema);
		const toneSelection =
			target.auxiliary === "tone"
				? toneCharacters(
						algebra,
						[...ones.values(), "的", "了"],
						true,
						shengbiLocked,
						schema,
					)
				: undefined;
		const short =
			toneSelection?.short ??
			shengbiCharacters(
				algebra,
				[...ones.values(), "的", "了"],
				"shape",
				"",
				true,
				shengbiLocked,
				["snow_liudao", "snow_zhudao"].includes(schema) ? schema : "",
			);
		const bases = baseReferences(
			algebra,
			[...ones.values(), ...short.values()],
			schema,
		);
		const letters = new Map(
			[...keytaoLetterByCode].map(([code, letter]) => [
				target.auxiliary === "tone" ? `${code}o` : code,
				letter,
			]),
		);
		const classicPhrases = classic
			? phraseReferences(algebra, schema)
			: new Map<string, string>();
		const content =
			[
				classic
					? "# 按当前布局、通用字词与频率独立生成；单字选字与现行布局统一，经典二简先行，声辅 105 个单字，声辅辅 525 个槽允许留空。"
					: "# 按当前布局、通用字词与频率独立生成；一简、声辅、声辅辅先行，声声简词避让。",
				"# 单字",
				...[...ones, ...bases]
					.filter(([code]) => !letters.has(code))
					.sort()
					.map(([code, word]) => `${code}\t${word}`),
				"# 二简词",
				...[...classicPhrases].sort().map(([code, word]) => {
					const letter = letters.get(code);
					return letter
						? `${code}\t${word} ${letter.toUpperCase()} ${letter}`
						: `${code}\t${word}`;
				}),
				"# 630",
				"# 字母",
				...[...letters]
					.filter(([code]) => !classicPhrases.has(code))
					.sort()
					.map(
						([code, letter]) =>
							`${code}\t${bases.get(code) ?? "∅"} ${letter.toUpperCase()} ${letter}`,
					),
			].join("\n") + "\n";
		let generated = refreshShapeThirds(
			migrateShengbiFixed(
				content,
				algebra,
				target.auxiliary,
				target.schema.replace(".schema.yaml", ""),
			),
			target,
			algebra,
		);
		const shortByWord = new Map([...short].map(([code, word]) => [word, code]));
		generated = numberAliases(target, generated, shortByWord).content;
		return addReviewedToneSingles(generated, target, algebra);
	}
	const ones = oneKeyReferences(algebra, schema);
	const bases = baseReferences(algebra, ones.values(), schema);
	let generated = render21x26(
		target.schema.replace(".schema.yaml", ""),
		"",
		ones,
		bases,
		new Map(),
		algebra,
		target.auxiliary,
		target.fixed === "snow_chandao.fixed.txt"
			? JSON.parse(read("config/snow-chandao-letter-buckets.json"))
			: target.fixed === "snow_huandao.fixed.txt"
				? JSON.parse(read("config/snow-huandao-letter-buckets.json"))
				: shenyunLetters,
	);
	generated = numberAliases(target, generated).content;
	return addReviewedToneSingles(generated, target, algebra);
}

function numberAliases(
	target: Target,
	source: string,
	shortByWord?: ReadonlyMap<string, string>,
) {
	const semantics = loadAuxiliarySemantics(target.kind);
	const sourceShapeKeys = loadAuxiliarySemantics("21x21").shapeKeysByMeaning;
	return addNumberAliases(
		source,
		new SpellingAlgebra(resolve(root, target.schema), "speller/algebra", {
			derive: false,
		}),
		target.auxiliary,
		replacementShapeCodes(),
		new Map(
			[...sourceShapeKeys].map((key, i) => [
				key,
				semantics.shapeKeysByMeaning[i],
			]),
		),
		semantics.toneKeysByTone,
		shortByWord,
	);
}

export function syncStrokeHints(
	schemas: Record<string, { strokeCodes?: string[] }>,
) {
	const hintsPath = "lua/snow/short_character_strokes.lua";
	const hints = [
		"-- Generated by align-fixed-with-sipin.ts",
		"return {",
		...Object.entries(schemas)
			.filter(([, data]) => data.strokeCodes)
			.sort()
			.map(
				([schema, data]) =>
					`  ${schema} = { ${data.strokeCodes!.map((code) => `${/^[a-z]+$/u.test(code) ? code : "[" + JSON.stringify(code) + "]"} = true`).join(", ")} },`,
			),
		"}",
		"",
	].join("\n");
	if (process.argv.includes("--check")) {
		if (read(hintsPath) !== hints) throw new Error(`${hintsPath} 未同步`);
	} else writeFileSync(resolve(root, hintsPath), hints);
}

function main() {
	let stale = false;
	const only = process.argv
		.find((arg) => arg.startsWith("--schema="))
		?.slice(9);
	if (
		only &&
		![
			"snow_liandao",
			"snow_huandao",
			"snow_chandao",
			"snow_liudao",
			"snow_zhudao",
			"snow_zhupin",
		].includes(only)
	)
		throw new Error(
			"定向生成目前仅支持 snow_liandao、snow_huandao、snow_chandao、snow_liudao、snow_zhudao、snow_zhupin",
		);
	const numberCodes = new Map<string, string[]>();
	for (const target of targets.filter(
		(target) => !only || target.schema === `${only}.schema.yaml`,
	)) {
		// Release transient dictionary expansions before the next independent schema.
		if (typeof Bun !== "undefined") Bun.gc(true);
		const source = read(target.fixed);
		const rendered = alignFixedContent(target.fixed, source);
		if (target.kind === "21x26")
			numberCodes.set(
				target.schema.replace(".schema.yaml", ""),
				numberAliases(target, rendered).codes,
			);
		if (process.argv.includes("--check")) {
			if (source !== rendered) {
				console.error(`${target.fixed} 未与当前固顶生成规则同步`);
				stale = true;
			}
		} else {
			writeFileSync(resolve(root, target.fixed), rendered, "utf8");
			console.log(`已更新 ${target.fixed}`);
		}
	}
	if (only) {
		if (only === "snow_chandao") {
			if (stale) process.exitCode = 1;
			return;
		}
		if (only === "snow_huandao") {
			const path = "config/shenyun-21x26-number-codes.json";
			const config = JSON.parse(read(path));
			for (const [index, row] of config.numbers.entries())
				row.tonedShapeCode = numberCodes.get(only)![index];
			const serialized = `${JSON.stringify(config, null, 2)}\n`;
			if (process.argv.includes("--check")) {
				if (read(path) !== serialized) {
					console.error(`${path} 的鹮道数字未同步`);
					stale = true;
				}
			} else writeFileSync(resolve(root, path), serialized);
			if (stale) process.exitCode = 1;
			return;
		}
		const auditPath = "config/shengbi-shortcuts.json";
		const audit = JSON.parse(read(auditPath));
		audit.schemas[only] = shengbiAudit.get(only);
		audit.schemas = Object.fromEntries(Object.entries(audit.schemas).sort());
		syncStrokeHints(audit.schemas);
		const serialized = `${JSON.stringify(audit, null, 2)}\n`;
		if (process.argv.includes("--check")) {
			if (read(auditPath) !== serialized) {
				console.error(`${auditPath} 的莲道审计未同步`);
				stale = true;
			}
		} else writeFileSync(resolve(root, auditPath), serialized);
		if (stale) process.exitCode = 1;
		return;
	}
	const bucketPath = "lua/snow/sound_buckets.lua";
	const buckets = renderSoundBuckets();
	if (process.argv.includes("--check")) {
		if (read(bucketPath) !== buckets) {
			console.error(`${bucketPath} 未同步`);
			stale = true;
		}
	} else writeFileSync(resolve(root, bucketPath), buckets, "utf8");
	const path = "config/shenyun-21x26-number-codes.json";
	const config = {
		id: "SNOW-SHENYUN-21X26-NUMBER-CODES-V1",
		status: "enabled",
		schemes: {
			shape: "snow_hedao",
			tone: "snow_hepin",
			tonedShape: "snow_huandao",
		},
		contract: {
			source: "shortest-fixed-numeral-otherwise-first-auxiliary",
			candidateOrder: "preserve-existing-then-digit",
			vacantBucketsUsed: 0,
			preservedNamespaces: { ABA: 2205, AAB: "unchanged", AAAB: "unchanged" },
		},
		numbers: numeralReadings.map(([han, pinyin], i) => ({
			digit: String(i),
			han,
			pinyin,
			shapeCode: numberCodes.get("snow_hedao")![i],
			toneCode: numberCodes.get("snow_hepin")![i],
			tonedShapeCode: numberCodes.get("snow_huandao")![i],
		})),
	};
	const serialized = `${JSON.stringify(config, null, 2)}\n`;
	if (process.argv.includes("--check")) {
		if (read(path) !== serialized) {
			console.error(`${path} 未同步`);
			stale = true;
		}
	} else writeFileSync(resolve(root, path), serialized, "utf8");
	const auditPath = "config/shengbi-shortcuts.json";
	const audit = `${JSON.stringify({ id: "SNOW-21X21-SHENGBI-V1", strokeKeysByDigit: { 1: "v", 2: "i", 3: "u", 4: "o", 5: "a" }, schemas: Object.fromEntries([...shengbiAudit].sort()) }, null, 2)}\n`;
	const auditOutput = process.argv
		.find((value) => value.startsWith("--audit-output="))
		?.slice("--audit-output=".length);
	if (auditOutput) {
		const destination = resolve(auditOutput);
		mkdirSync(dirname(destination), { recursive: true });
		writeFileSync(destination, audit, "utf8");
	}
	if (process.argv.includes("--check")) {
		if (read(auditPath) !== audit) {
			console.error(`${auditPath} 未同步`);
			stale = true;
		}
	} else writeFileSync(resolve(root, auditPath), audit, "utf8");

	syncStrokeHints(Object.fromEntries(shengbiAudit));
	if (stale) process.exitCode = 1;
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
	main();
