import { readFileSync } from "node:fs";
import { load } from "js-yaml";
import { plainSyllable, readShapeCodes, toneOf } from "./extra-dictionary";
import { SpellingAlgebra } from "./algebra";
import { rootPath } from "./paths";
import { extraStrokes, semantics } from "./extra-dictionary";
type Capacity = "21x21" | "21x26";
interface Scheme {
	id: SchemeId;
	schemaId: string;
	capacity: Capacity;
	auxiliaryMode: "shape" | "tone";
	auxiliaryOrder: string;
}
export type SchemeId =
	| "oc21-tone"
	| "oc21-shape"
	| "liandao"
	| "rc26-tone"
	| "rc26-shape"
	| "huandao";
interface Code {
	code: string;
	mainLength: number;
	auxiliaryLength: number;
}
const layouts: Scheme[] = [
	{
		id: "oc21-shape",
		schemaId: "snow_landao",
		capacity: "21x21",
		auxiliaryMode: "shape",
		auxiliaryOrder: "12/231/23",
	},
	{
		id: "oc21-tone",
		schemaId: "snow_lanpin",
		capacity: "21x21",
		auxiliaryMode: "tone",
		auxiliaryOrder: "12/213/21",
	},
	{
		id: "rc26-shape",
		schemaId: "snow_hedao",
		capacity: "21x26",
		auxiliaryMode: "shape",
		auxiliaryOrder: "12/12/24",
	},
	{
		id: "rc26-tone",
		schemaId: "snow_hepin",
		capacity: "21x26",
		auxiliaryMode: "tone",
		auxiliaryOrder: "21/12/21",
	},
	{
		id: "liandao",
		schemaId: "snow_liandao",
		capacity: "21x21",
		auxiliaryMode: "shape",
		auxiliaryOrder: "21/231/14",
	},
	{
		id: "huandao",
		schemaId: "snow_huandao",
		capacity: "21x26",
		auxiliaryMode: "shape",
		auxiliaryOrder: "21/12/42",
	},
];
const schemesById = new Map(layouts.map((s) => [s.id, s]));
const shengbiFixedCodes = new Map<string, Map<string, string>>();
const shortcutStrokeCodes: Record<string, Set<string>> = {
	snow_lanpin: new Set([
		"co",
		"eo",
		"fo",
		"go",
		"ho",
		"jo",
		"lo",
		"po",
		"qo",
		"ro",
		"so",
		"to",
		"wo",
		"xo",
		"zo",
	]),
};
const rc26Algebra = new SpellingAlgebra(
	rootPath("snow_shenyun_common.yaml"),
	"shenyun_algebra",
	{ derive: false },
);
const huandaoAlgebra = new SpellingAlgebra(
	rootPath("snow_huandao.schema.yaml"),
	"shenyun_algebra",
	{ derive: false },
);
const liandaoAlgebra = new SpellingAlgebra(
	rootPath("snow_liandao_common.yaml"),
	"jiandao_toned_algebra",
	{ derive: false },
);
const oc21Algebra = new SpellingAlgebra(
	rootPath("snow_lanpin.schema.yaml"),
	"sanpin_algebra",
	{ derive: false },
);

const shapeElementKeys = new Map<string, string>();
for (const line of readFileSync(
	rootPath("lua", "snow", "radical_jiandao.txt"),
	"utf8",
).split(/\r?\n/u)) {
	const [element, code] = line.split("\t");
	if (element && code) shapeElementKeys.set(element, code);
}
const activeShapeCodes = readShapeCodes(
	rootPath("snow_jiandao_chaifen.dict.yaml"),
	Object.fromEntries(shapeElementKeys),
);
const strokeDigits = new Map<string, string[]>(
	Object.entries(extraStrokes).map(([key, value]) => [key, [value]]),
);

for (const line of readFileSync(rootPath("snow_bihua.dict.yaml"), "utf8").split(
	/\r?\n/u,
)) {
	if (!line.includes("\t") || line.startsWith("#")) continue;
	const [character, taggedCode] = line.split("\t");
	const match = taggedCode?.match(/^(\d+)([A-Z]*)$/u);
	if (!character || [...character].length !== 1 || !match) continue;

	const [, digits, sources] = match;
	if (sources !== "" && !sources.includes("G")) continue;
	const values = strokeDigits.get(character) ?? [];
	if (!values.includes(digits)) values.push(digits);
	strokeDigits.set(character, values);
}

function schemeById(id: SchemeId): Scheme {
	const scheme = schemesById.get(id);
	if (!scheme) throw new Error(`未知方案：${id}`);
	return scheme;
}

function soundCodes(scheme: Scheme, reading: string) {
	const syllable = reading.replace(/0$/u, "5");
	if (scheme.id.startsWith("oc21")) {
		return oc21Algebra
			.applyAll(syllable)
			.filter((s) => /^[a-z]{3}$/u.test(s))
			.map((s) => s.slice(0, 2));
	}
	const code =
		scheme.id === "liandao"
			? liandaoAlgebra.apply(syllable)
			: scheme.id === "huandao"
				? huandaoAlgebra.apply(syllable)
				: rc26Algebra.apply(plainSyllable(syllable) + "1");
	return /^[a-z]{2}$/u.test(code) ? [code] : [];
}
function remapShapeCode(code: string, capacity: "21x21" | "21x26"): string {
	const source = semantics["21x21"].shapeKeysByMeaning;
	const target = semantics[capacity].shapeKeysByMeaning;
	return [...code]
		.map((key) => {
			const index = source.indexOf(key);
			return index >= 0 ? target[index] : "";
		})
		.join("");
}

function shapeCode(character: string, scheme: Scheme): string {
	return remapShapeCode(activeShapeCodes.get(character) ?? "", scheme.capacity);
}

function strokeCodes(character: string, capacity: Capacity): string[] {
	const keys = semantics[capacity].strokeKeysByStroke;
	return (strokeDigits.get(character) ?? []).map((digits) =>
		[...digits].map((digit) => keys[Number(digit) - 1] ?? "").join(""),
	);
}

function auxiliaryPositions(scheme: Scheme, length: number): number[] {
	if (length < 2 || length > 4) return [];
	const policy =
		length === 2
			? standardWordOrder(scheme)
			: scheme.auxiliaryOrder.split("/")[length - 2];
	return policy ? [...policy].map(Number) : [];
}

const wordOrders = new Map<string, string>();
function standardWordOrder(scheme: Scheme): string {
	const cached = wordOrders.get(scheme.id);
	if (cached) return cached;
	const source = load(
		readFileSync(rootPath(`${scheme.schemaId}.schema.yaml`), "utf8"),
	) as {
		translator?: { word_auxiliary_order: string };
		patch?: Record<string, unknown>;
	};
	const order =
		source.translator?.word_auxiliary_order ??
		source.patch?.["translator/word_auxiliary_order"];
	if (order !== "12" && order !== "21")
		throw new Error(`${scheme.schemaId} 缺少标准二字词辅序`);
	wordOrders.set(scheme.id, order);
	return order;
}

function mainCode(scheme: Scheme, sounds: string[]): string | null {
	if (sounds.length === 0) return null;
	if (sounds.length === 1) return sounds[0];
	if (sounds.length === 2) return sounds.join("");
	if (scheme.capacity === "21x26") {
		if (sounds.length === 3)
			return sounds.map((code) => code[0]).join("") + sounds[2][1];
		if (sounds.length === 4) return sounds.map((code) => code[0]).join("");
		return sounds
			.map((code, index) => (index < 4 ? code[0] : code[0].toUpperCase()))
			.join("");
	}
	return sounds
		.map((code, index) =>
			index < 4 ? code[0].toLowerCase() : code[0].toUpperCase(),
		)
		.join("");
}

function mainCodes(scheme: Scheme, sounds: string[]): string[] {
	const base = mainCode(scheme, sounds);
	if (!base) return [];
	if (scheme.capacity === "21x26" && sounds.length >= 5)
		return Array.from({ length: base.length - 3 }, (_, i) =>
			base.slice(0, i + 4),
		);
	if (scheme.capacity !== "21x21" || sounds.length < 3) return [base];
	const result = new Set<string>();
	for (let mask = 0; mask < 1 << 3; mask += 1) {
		result.add(
			sounds
				.map((sound, index) => {
					const initial =
						index < 4 ? sound[0].toLowerCase() : sound[0].toUpperCase();
					return index < 3 && (mask & (1 << index)) !== 0
						? sound[0].toLowerCase() + sound[1].toUpperCase()
						: initial;
				})
				.join(""),
		);
	}
	return [...result];
}

function auxiliarySequences(
	scheme: Scheme,
	word: string,
	syllables: string[],
	singleAuxiliaryLimit = 4,
): string[][] {
	const capacity = scheme.capacity;
	if (syllables.length === 1) {
		if (scheme.auxiliaryMode === "shape") {
			const shape = shapeCode(word, scheme);
			const completed =
				shape.length > 0 && shape.length < 4 ? shape + shape.at(-1) : shape;
			return [[...completed].slice(0, singleAuxiliaryLimit)];
		}
		const tone = toneOf(syllables[0]);
		const toneKey = tone
			? semantics[capacity].toneKeysByTone[Number(tone) - 1]
			: undefined;
		if (!toneKey) return [[]];
		const strokes = strokeCodes(word, capacity);
		return strokes.length > 0
			? strokes.map((stroke) =>
					[toneKey, ...stroke].slice(0, singleAuxiliaryLimit),
				)
			: [[toneKey]];
	}
	const positions = auxiliaryPositions(scheme, syllables.length);
	if (scheme.auxiliaryMode === "shape") {
		return [
			positions.map(
				(position) => shapeCode([...word][position - 1] ?? "", scheme)[0] ?? "",
			),
		];
	}
	return [
		positions.map((position) => {
			const tone = toneOf(syllables[position - 1] ?? "");
			if (!tone) return "";
			return semantics[capacity].toneKeysByTone[Number(tone) - 1] ?? "";
		}),
	];
}

// 声声空桶使用各方案标准二字词辅序的反序，每字连续取两辅。
// 仅生成实际空桶；字母保留码仍由方案 recognizer/processor 决定，不能当作可用筛选码。
export function initialPairCodes(
	id: SchemeId,
	word: string,
	syllables: string[],
	standardOrder?: string,
	occupiedOverride?: ReadonlySet<string>,
): Code[] {
	const scheme = schemeById(id);
	if (syllables.length !== 2 || [...word].length !== 2) return [];
	const sounds = syllables.map((spelling) => soundCodes(scheme, spelling)[0]);
	if (sounds.some((code) => !code)) return [];
	const main = sounds.map((code) => code[0]).join("");
	const initialKeys =
		scheme.capacity === "21x26"
			? "bpmfdtnlgkhjqwvxrzcsy"
			: "bpmfdtnlgkhjqxzcsrwye";
	if (
		![...main].every((key) => initialKeys.includes(key)) ||
		occupiedOverride?.has(main)
	)
		return [];
	const order = standardOrder ?? standardWordOrder(scheme);
	if (order !== "12" && order !== "21")
		throw new Error(`无效二字词辅序：${order}`);
	const options = [...word].map((character, index) =>
		scheme.auxiliaryMode === "shape"
			? [shapeCode(character, scheme).slice(0, 2)]
			: auxiliarySequences(scheme, character, [syllables[index]]).map(
					(sequence) => sequence.slice(0, 2).join(""),
				),
	);
	let codes = [""];
	for (const [index, position] of [...order].reverse().map(Number).entries()) {
		codes = codes.flatMap((prefix) =>
			prefix.length < index * 2
				? [prefix]
				: options[position - 1].map((suffix) => prefix + suffix),
		);
	}
	const result = new Map<string, Code>();
	for (const suffix of codes) {
		for (let length = 0; length <= suffix.length; length += 1) {
			const code = main + suffix.slice(0, length);
			result.set(code, { code, mainLength: 2, auxiliaryLength: length });
		}
	}
	return [...result.values()];
}

/** 21×26 新增 SBS 混合入口；重复字位继续同一字的下一辅，缺辅即止。 */
export function sbsCodes(
	id: SchemeId,
	word: string,
	syllables: string[],
): Code[] {
	const scheme = schemeById(id);
	const length = syllables.length;
	if (
		scheme.capacity !== "21x26" ||
		length < 2 ||
		length > 4 ||
		[...word].length !== length
	)
		return [];
	const sounds = syllables.map((p) => soundCodes(scheme, p)[0]);
	if (sounds.some((code) => !code)) return [];
	if (length === 2) {
		if (!semantics["21x26"].shapeKeysByMeaning.includes(sounds[0][1]))
			return [];
		return [
			{ code: sounds[0] + sounds[1][0], mainLength: 3, auxiliaryLength: 0 },
		];
	}
	const options = [...word].map((c, i) =>
		scheme.auxiliaryMode === "shape"
			? [shapeCode(c, scheme)]
			: auxiliarySequences(scheme, c, [syllables[i]]).map((v) => v.join("")),
	);
	let combinations: string[][] = [[]];
	for (const values of options) {
		combinations = combinations.flatMap((prefix) =>
			values.map((v) => [...prefix, v]),
		);
	}
	const result = new Map<string, Code>();
	for (const combination of combinations) {
		const used = [0, 0, 0, 0];
		let aux = "";
		const positions = length === 3 ? [2, 1, 2, 3] : [2, 1, 4];
		for (const [index, position] of positions.entries()) {
			const key = combination[position - 1][used[position - 1]++];
			if (!key) break;
			aux += key;
			const main =
				sounds[0][0] +
				aux[0] +
				sounds[2][0] +
				(length === 4 ? sounds[3][0] : "");
			const code = main + aux.slice(1);
			result.set(code, {
				code,
				mainLength: main.length,
				auxiliaryLength: index,
			});
		}
	}
	return [...result.values()];
}

export function pronunciationCodes(
	id: SchemeId,
	word: string,
	syllables: string[],
	options: { singleAuxiliaryLimit?: number } = {},
): Code[] {
	if ([...word].length !== syllables.length || syllables.length === 0)
		return [];
	const scheme = schemeById(id);
	const result = new Map<string, Code>();
	if (scheme.capacity === "21x21") {
		let shortcuts = shengbiFixedCodes.get(scheme.schemaId);
		if (!shortcuts) {
			shortcuts = new Map(
				readFileSync(rootPath(scheme.schemaId + ".fixed.txt"), "utf8")
					.split(/\r?\n/u)
					.filter((line) =>
						/^[bpmfdtnlgkhjqxzcsrywe][aviuo]{1,2}\t/u.test(line),
					)
					.map((line) => {
						const [code, text] = line.split("\t");
						return [text.split(" ")[0], code];
					}),
			);
			shengbiFixedCodes.set(scheme.schemaId, shortcuts);
		}
		const code = shortcuts.get(word);
		if (
			code &&
			syllables.length >= 3 &&
			syllables.length <= 4 &&
			scheme.auxiliaryMode === "tone" &&
			code[1] ===
				semantics["21x21"].toneKeysByTone[Number(toneOf(syllables[1])) - 1] &&
			code[2] ===
				semantics["21x21"].toneKeysByTone[Number(toneOf(syllables[2])) - 1] &&
			soundCodes(scheme, syllables[0]).some((sound) => sound[0] === code[0])
		)
			result.set(code, { code, mainLength: 1, auxiliaryLength: 2 });
		const usesTone =
			code &&
			syllables.length === 1 &&
			scheme.auxiliaryMode === "tone" &&
			!shortcutStrokeCodes[scheme.schemaId]?.has(code);
		if (
			code &&
			syllables.length === 1 &&
			(!usesTone ||
				code[1] ===
					semantics["21x21"].toneKeysByTone[
						Number(toneOf(syllables[0])) - 1
					]) &&
			soundCodes(scheme, syllables[0]).some((sound) => sound[0] === code[0])
		)
			result.set(code, {
				code,
				mainLength: 1,
				auxiliaryLength: code.length - 1,
			});
	}
	let soundCombinations: string[][] = [[]];
	for (const syllable of syllables) {
		const alternatives = soundCodes(scheme, syllable);
		if (alternatives.length === 0) return [];
		soundCombinations = soundCombinations.flatMap((prefix) =>
			alternatives.map((code) => [...prefix, code]),
		);
	}
	for (const sounds of soundCombinations) {
		for (const main of mainCodes(scheme, sounds)) {
			if (syllables.length === 1) {
				result.set(main.slice(0, 1), {
					code: main.slice(0, 1),
					mainLength: 1,
					auxiliaryLength: 0,
				});
			}
			if (scheme.capacity === "21x26" && syllables.length === 3) {
				result.set(main.slice(0, 3), {
					code: main.slice(0, 3),
					mainLength: 3,
					auxiliaryLength: 0,
				});
			}
			result.set(main, {
				code: main,
				mainLength: main.length,
				auxiliaryLength: 0,
			});
			for (const sequence of auxiliarySequences(
				scheme,
				word,
				syllables,
				options.singleAuxiliaryLimit,
			)) {
				let code = main;
				for (const auxiliary of sequence) {
					if (!auxiliary) break;
					code += auxiliary;
					result.set(code, {
						code,
						mainLength: main.length,
						auxiliaryLength: code.length - main.length,
					});
				}
			}
		}
	}
	for (const code of sbsCodes(id, word, syllables)) result.set(code.code, code);
	return [...result.values()];
}
