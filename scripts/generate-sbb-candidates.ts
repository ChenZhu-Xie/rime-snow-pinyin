import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SpellingAlgebra } from "./lib/algebra";
import { loadAuxiliarySemantics } from "./lib/auxiliary-semantics";
import { rootPath } from "./lib/paths";
import { readDictionary, readShapeCodes, toneOf } from "./固顶编译器";

export const sbbSchemas = [
	"snow_landao",
	"snow_lanpin",
	"snow_liandao",
	"snow_zhudao",
	"snow_zhupin",
	"snow_liudao",
	"snow_jiandao",
	"snow_sanpin",
] as const;

export type SbbSchema = (typeof sbbSchemas)[number];

export const SBB_BUCKET_LIMIT = 40;

const shapeSchemas = new Set<SbbSchema>([
	"snow_landao",
	"snow_liandao",
	"snow_zhudao",
	"snow_liudao",
	"snow_jiandao",
]);

const semantics = loadAuxiliarySemantics("21x21");
const strokeKeys = Object.fromEntries(
	["5", "1", "3", "2", "4"].map((digit, i) => [
		digit,
		semantics.shapeKeysByMeaning[i],
	]),
);

function loadFirstStrokes() {
	const strokes = new Map<string, string>();
	for (const line of readFileSync(
		rootPath("snow_bihua.dict.yaml"),
		"utf8",
	).split(/\r?\n/u)) {
		const [word, code] = line.split("\t");
		if (!code || !/^\p{Script=Han}$/u.test(word)) continue;
		const tags = code.replace(/[1-5]/gu, "");
		if ((tags === "" || tags.includes("G")) && !strokes.has(word))
			strokes.set(word, code[0]);
	}
	return strokes;
}

const firstStrokes = loadFirstStrokes();
const elementKeys = Object.fromEntries(
	readFileSync(rootPath("lua/snow/radical_jiandao.txt"), "utf8")
		.trim()
		.split(/\r?\n/u)
		.map((line) => line.split("\t")),
);
const shapes = readShapeCodes(
	rootPath("snow_landao_chaifen.dict.yaml"),
	elementKeys,
);

interface WordItem {
	word: string;
	syllables: readonly string[];
	weight: number;
	length: 2 | 3 | 4;
}

let cachedWords: WordItem[] | undefined;
function loadCandidateWords(): WordItem[] {
	if (cachedWords) return cachedWords;
	const best = new Map<string, WordItem>();
	for (const name of ["base", "ext", "user"]) {
		for (const entry of readDictionary(
			rootPath(`snow_pinyin.${name}.dict.yaml`),
		)) {
			const chars = [...entry.word];
			const length = chars.length;
			if (
				length < 2 ||
				length > 4 ||
				entry.syllables.length !== length ||
				!/^\p{Script=Han}+$/u.test(entry.word)
			)
				continue;
			const prev = best.get(entry.word);
			if (!prev || entry.weight > prev.weight) {
				best.set(entry.word, {
					word: entry.word,
					syllables: entry.syllables,
					weight: entry.weight,
					length: length as 2 | 3 | 4,
				});
			}
		}
	}
	cachedWords = [...best.values()];
	return cachedWords;
}

export function generateSbbBucketText(schema: SbbSchema): string {
	const algebra = new SpellingAlgebra(
		rootPath(`${schema}.schema.yaml`),
		"speller/algebra",
	);
	const initialCache = new Map<string, string>();
	const firstInitial = (syllable: string) => {
		let initial = initialCache.get(syllable);
		if (initial === undefined) {
			const mapped = algebra.apply(syllable) ?? "";
			initial = /^[bpmfdtnlgkhjqxzcsrywe;/]/u.test(mapped) ? mapped[0] : "";
			initialCache.set(syllable, initial);
		}
		return initial;
	};

	const isShape = shapeSchemas.has(schema);
	// 每个槽按词长 2 -> 3 -> 4 分层收集，层内按词频降序，最后统一截断到 SBB_BUCKET_LIMIT。
	const buckets = new Map<
		string,
		{ 2: WordItem[]; 3: WordItem[]; 4: WordItem[] }
	>();

	for (const item of loadCandidateWords()) {
		const initial = firstInitial(item.syllables[0]);
		if (!initial) continue;
		let suffix: string | undefined;
		if (isShape) {
			const chars = [...item.word];
			const lastShape = shapes.get(chars[chars.length - 1])?.slice(0, 2);
			if (lastShape?.length === 2) suffix = lastShape;
		} else if (item.length === 2) {
			const chars = [...item.word];
			const toneKey =
				semantics.toneKeysByTone[Number(toneOf(item.syllables[1])) - 1];
			const strokeKey = strokeKeys[firstStrokes.get(chars[1]) ?? ""];
			if (toneKey && strokeKey) suffix = toneKey + strokeKey;
		} else {
			const t2 =
				semantics.toneKeysByTone[Number(toneOf(item.syllables[1])) - 1];
			const t3 =
				semantics.toneKeysByTone[Number(toneOf(item.syllables[2])) - 1];
			if (t2 && t3) suffix = t2 + t3;
		}
		if (!suffix) continue;
		const code = initial + suffix;
		let group = buckets.get(code);
		if (!group) {
			group = { 2: [], 3: [], 4: [] };
			buckets.set(code, group);
		}
		group[item.length].push(item);
	}

	const compareItem = (a: WordItem, b: WordItem) =>
		b.weight - a.weight || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0);

	const lines: string[] = [];
	for (const code of [...buckets.keys()].sort()) {
		const group = buckets.get(code)!;
		group[2].sort(compareItem);
		group[3].sort(compareItem);
		group[4].sort(compareItem);
		const selected: string[] = [];
		for (const tier of [group[2], group[3], group[4]]) {
			for (const entry of tier) {
				selected.push(entry.word);
				if (selected.length >= SBB_BUCKET_LIMIT) break;
			}
			if (selected.length >= SBB_BUCKET_LIMIT) break;
		}
		if (selected.length > 0) lines.push(`${code}\t${selected.join(" ")}`);
	}
	return `${lines.join("\n")}\n`;
}

if (import.meta.main) {
	const check = process.argv.includes("--check");
	const requested = process.argv
		.find((arg) => arg.startsWith("--schema="))
		?.slice(9);
	const targets: SbbSchema[] = requested
		? sbbSchemas.includes(requested as SbbSchema)
			? [requested as SbbSchema]
			: (() => {
					throw new Error(`不支持的 SBB 方案：${requested}`);
				})()
		: [...sbbSchemas];

	const directory = rootPath("lua/snow/sbb_candidates");
	if (!check) mkdirSync(directory, { recursive: true });
	for (const schema of targets) {
		const output = generateSbbBucketText(schema);
		const file = rootPath(`lua/snow/sbb_candidates/${schema}.txt`);
		if (check) {
			const actual = readFileSync(file, "utf8").replace(/\r\n/gu, "\n");
			if (actual !== output)
				throw new Error(
					`声辅辅候选索引未同步：lua/snow/sbb_candidates/${schema}.txt`,
				);
		} else {
			writeFileSync(file, output, "utf8");
		}
		const bucketCount = output.trimEnd().split("\n").length;
		console.log(
			`${schema}: ${bucketCount} SBB buckets (limit ${SBB_BUCKET_LIMIT})`,
		);
	}
}
