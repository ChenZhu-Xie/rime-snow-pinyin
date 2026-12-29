import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./lib/algebra";
import { loadAuxiliarySemantics } from "./lib/auxiliary-semantics";
import { bracketCoveredUpperWords } from "./lib/bracket-shortcuts";
import {
	cheaperDirectWords,
	spellingAlphabet,
	shengbiOnePaths,
} from "./lib/direct-shortcuts";
import {
	isLiandaoSbbWord,
	fixedWordEligibility,
	isLiudaoSbbWord,
	isCurrentGeneralFixedWord,
	isGeneralFixedWord,
} from "./lib/fixed-vocabulary";
import {
	competitionFactor,
	reviewedCompetition,
	posteriorOrNominalLogicalWords,
	posteriorScopeWords,
} from "./lib/functional-vocabulary";
import { rootPath } from "./lib/paths";
import {
	effectiveWordWeight,
	shortcutPreference,
	shortcutScore,
} from "./lib/shortcut-preference";
import { isSsbFallbackEligible } from "./lib/ssb-fallback";
import { readDictionary, readShapeCodes, toneOf } from "./固顶编译器";

const supportedSchemas = [
	"snow_liandao",
	"snow_zhudao",
	"snow_zhupin",
	"snow_liudao",
	"snow_landao",
	"snow_lanpin",
	"snow_jiandao",
	"snow_sanpin",
] as const;

type SbbSchema = (typeof supportedSchemas)[number];

const shapeSchemas = new Set<SbbSchema>([
	"snow_liandao",
	"snow_zhudao",
	"snow_liudao",
	"snow_landao",
	"snow_jiandao",
]);

const highValueRivalFloor = 100_000;

export interface BucketEntry {
	word: string;
	weight: number;
	length: 2 | 4;
}

export interface CandidateMetrics {
	word: string;
	pinyin: string;
	weight: number;
	score: number;
	inWhitelist: boolean;
	ssbClean: boolean;
	preference: "logical" | "everyday" | "other";
	isPosteriorScope: boolean;
	isPosteriorNominal: boolean;
	stdCode: string;
	stdRank: number;
	suppressedBy: BucketEntry | undefined;
	highValueRivals: BucketEntry[];
	cheapPath: string | undefined;
	alreadyFixedAt: string | undefined;
}

export interface SlotAuditResult {
	schema: SbbSchema;
	code: string;
	current: CandidateMetrics | undefined;
	alternatives: Array<
		CandidateMetrics & { reasons: string[]; alertScore: number }
	>;
}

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

let cachedDictEntries: ReturnType<typeof readDictionary> | undefined;
function getDictEntries() {
	if (!cachedDictEntries) {
		cachedDictEntries = ["base", "ext", "user"].flatMap((name) =>
			readDictionary(rootPath(`snow_pinyin.${name}.dict.yaml`)),
		);
	}
	return cachedDictEntries;
}

function loadSchemaFixed(schema: SbbSchema) {
	const ones = new Map<string, string>();
	const shengbiChars = new Map<string, string>();
	const sbbWords = new Map<string, string>();
	const wordToCode = new Map<string, string>();
	let section = "";
	for (const line of readFileSync(
		rootPath(`${schema}.fixed.txt`),
		"utf8",
	).split(/\r?\n/u)) {
		if (line.startsWith("#")) {
			section = line.slice(1).trim();
			continue;
		}
		if (!line.includes("\t")) continue;
		const [code, text] = line.split("\t");
		const first = text.split(" ")[0];
		if (!wordToCode.has(first)) wordToCode.set(first, code);
		if (/^[a-z;/]$/u.test(code)) ones.set(code, first);
		if (section === "630" && code.length === 2) shengbiChars.set(code, first);
		if (section === "630" && code.length === 3) sbbWords.set(code, first);
	}
	return { ones, shengbiChars, sbbWords, wordToCode };
}

function buildCheapPaths(
	schema: SbbSchema,
	ones: ReadonlyMap<string, string>,
	shengbiChars: ReadonlyMap<string, string>,
) {
	const cheap = new Map<string, string>();
	for (const word of cheaperDirectWords(
		new Map([...ones, ...shengbiChars]),
		3,
		spellingAlphabet(schema),
	))
		cheap.set(word, "直出/尾字/叠字(<=3键)");
	for (const word of bracketCoveredUpperWords(schema))
		if (!cheap.has(word)) cheap.set(word, "单字[覆盖");
	for (const [word, code] of shengbiOnePaths(ones, shengbiChars))
		if (!cheap.has(word))
			cheap.set(
				word,
				`${code.slice(0, 2)}+${code.slice(2)}(声辅顶一简，末字可能需确认)`,
			);
	return cheap;
}

function sbbCodeFor(
	schema: SbbSchema,
	applySyllable: (syllable: string) => string,
	word: string,
	syllables: readonly string[],
): string | undefined {
	const first = applySyllable(syllables[0])[0];
	if (!first) return undefined;
	if (shapeSchemas.has(schema)) {
		const suffix = shapes.get([...word][1])?.slice(0, 2);
		return suffix?.length === 2 ? first + suffix : undefined;
	}
	const toneKey = semantics.toneKeysByTone[Number(toneOf(syllables[1])) - 1];
	const strokeKey = strokeKeys[firstStrokes.get([...word][1]) ?? ""];
	return toneKey && strokeKey ? first + toneKey + strokeKey : undefined;
}

export function analyzeSchemaSbb(
	schema: SbbSchema,
	options: { minWeight?: number; code?: string } = {},
) {
	const minWeight = options.minWeight ?? 50_000;
	const algebra = new SpellingAlgebra(
		rootPath(`${schema}.schema.yaml`),
		"speller/algebra",
	);
	const syllableCache = new Map<string, string>();
	const applySyllable = (syllable: string) => {
		let mapped = syllableCache.get(syllable);
		if (mapped === undefined) {
			mapped = algebra.apply(syllable) ?? "";
			syllableCache.set(syllable, mapped);
		}
		return mapped;
	};
	const { ones, shengbiChars, sbbWords, wordToCode } = loadSchemaFixed(schema);
	const alphabet = spellingAlphabet(schema);
	const cheapPaths = buildCheapPaths(schema, ones, shengbiChars);
	const isCurrent =
		schema === "snow_liudao" ||
		schema === "snow_liandao" ||
		schema === "snow_zhudao" ||
		schema === "snow_zhupin" ||
		schema === "snow_landao" ||
		schema === "snow_lanpin";
	const whitelistCheck =
		schema === "snow_liandao"
			? isLiandaoSbbWord
			: schema.startsWith("snow_zhu")
				? fixedWordEligibility(schema + ".fixed.txt")
				: schema === "snow_liudao"
					? isLiudaoSbbWord
					: isCurrent
						? isCurrentGeneralFixedWord
						: isGeneralFixedWord;

	// 构建标准四码桶（同时包含二字词 SRSR 与四字词 SSSS，用于识别次选压制及同桶高价值竞品）。
	const stdBuckets = new Map<string, Map<string, BucketEntry>>();
	const twoCharBest = new Map<
		string,
		{ word: string; syllables: readonly string[]; weight: number }
	>();

	for (const entry of getDictEntries()) {
		const chars = [...entry.word];
		if (!/^\p{Script=Han}+$/u.test(entry.word)) continue;
		if (chars.length === 2 && entry.syllables.length === 2) {
			const prev = twoCharBest.get(entry.word);
			if (!prev || entry.weight > prev.weight) {
				twoCharBest.set(entry.word, {
					word: entry.word,
					syllables: entry.syllables,
					weight: entry.weight,
				});
			}
			const s1 = applySyllable(entry.syllables[0]);
			const s2 = applySyllable(entry.syllables[1]);
			if (s1.length >= 2 && s2.length >= 2) {
				const code = s1.slice(0, 2) + s2.slice(0, 2);
				const bucket = stdBuckets.get(code) ?? new Map<string, BucketEntry>();
				const old = bucket.get(entry.word);
				if (!old || entry.weight > old.weight)
					bucket.set(entry.word, {
						word: entry.word,
						weight: entry.weight,
						length: 2,
					});
				stdBuckets.set(code, bucket);
			}
		} else if (chars.length === 4 && entry.syllables.length === 4) {
			const initials = entry.syllables.map((s) => applySyllable(s)[0] ?? "");
			if (initials.every((ch) => ch.length === 1)) {
				const code = initials.join("");
				const bucket = stdBuckets.get(code) ?? new Map<string, BucketEntry>();
				const old = bucket.get(entry.word);
				if (!old || entry.weight > old.weight)
					bucket.set(entry.word, {
						word: entry.word,
						weight: entry.weight,
						length: 4,
					});
				stdBuckets.set(code, bucket);
			}
		}
	}

	const sortedBuckets = new Map<string, BucketEntry[]>();
	for (const [code, bucket] of stdBuckets) {
		sortedBuckets.set(
			code,
			[...bucket.values()].sort(
				(a, b) => b.weight - a.weight || a.word.localeCompare(b.word),
			),
		);
	}

	const slotPools = new Map<string, CandidateMetrics[]>();
	const buildMetrics = (entry: {
		word: string;
		syllables: readonly string[];
		weight: number;
	}): CandidateMetrics => {
		const s1 = applySyllable(entry.syllables[0]);
		const s2 = applySyllable(entry.syllables[1]);
		const stdCode = s1.slice(0, 2) + s2.slice(0, 2);
		const bucket = sortedBuckets.get(stdCode) ?? [];
		const rival = reviewedCompetition(schema, "SBB")?.get(entry.word);
		const factor =
			rival && bucket.some((item) => item.word === rival)
				? competitionFactor(schema, entry.word)
				: 1;
		const idx = bucket.findIndex((item) => item.word === entry.word);
		const stdRank = idx >= 0 ? idx + 1 : 1;
		const suppressedBy = stdRank > 1 ? bucket[0] : undefined;
		const highValueRivals = bucket
			.filter(
				(item) =>
					item.word !== entry.word && item.weight >= highValueRivalFloor,
			)
			.slice(0, 3);
		return {
			word: entry.word,
			pinyin: entry.syllables.join(" "),
			weight: entry.weight,
			score: Number(
				(shortcutScore(entry.word, entry.weight) * factor).toFixed(2),
			),
			inWhitelist: whitelistCheck(entry.word),
			ssbClean: isSsbFallbackEligible(entry.word, alphabet),
			preference: shortcutPreference(entry.word),
			isPosteriorScope: posteriorScopeWords.has(entry.word),
			isPosteriorNominal: posteriorOrNominalLogicalWords.has(entry.word),
			stdCode,
			stdRank,
			suppressedBy,
			highValueRivals,
			cheapPath: cheapPaths.get(entry.word),
			alreadyFixedAt: wordToCode.get(entry.word),
		};
	};

	for (const entry of twoCharBest.values()) {
		const code = sbbCodeFor(schema, applySyllable, entry.word, entry.syllables);
		if (!code) continue;
		if (options.code && code !== options.code) continue;
		const list = slotPools.get(code) ?? [];
		list.push(buildMetrics(entry));
		slotPools.set(code, list);
	}

	const codesToAudit = options.code
		? [options.code]
		: [...sbbWords.keys()].sort();
	const results: SlotAuditResult[] = [];

	for (const code of codesToAudit) {
		const pool = slotPools.get(code) ?? [];
		const currentWord = sbbWords.get(code);
		const current = currentWord
			? pool.find((item) => item.word === currentWord)
			: undefined;

		const alternatives: Array<
			CandidateMetrics & { reasons: string[]; alertScore: number }
		> = [];
		for (const item of pool) {
			if (item.word === currentWord) continue;
			if (!options.code) {
				if (item.weight < minWeight) continue;
				if (!item.ssbClean || item.cheapPath) continue;
				if (item.alreadyFixedAt && item.alreadyFixedAt !== code) continue;
			}
			const reasons: string[] = [];
			let alertScore = Math.sqrt(effectiveWordWeight(item.weight));
			if (!item.inWhitelist) reasons.push("未入白名单");
			if (item.stdRank >= 2 && item.suppressedBy) {
				reasons.push(
					`标准四码${item.stdCode}第${item.stdRank}(被「${item.suppressedBy.word}」${item.suppressedBy.weight}压制)`,
				);
				alertScore *= 1.45;
			} else if (item.highValueRivals.length > 0) {
				const rivalSummary = item.highValueRivals
					.map((r) => `「${r.word}」${r.length}字(${r.weight})`)
					.join("、");
				reasons.push(`标准四码${item.stdCode}同桶竞品:${rivalSummary}`);
				alertScore *= 1.15;
			}
			if (current?.isPosteriorScope) {
				reasons.push(`当前词「${current.word}」偏后置`);
				alertScore *= 1.25;
			} else if (
				current &&
				current.stdRank === 1 &&
				current.highValueRivals.length === 0
			) {
				if (item.stdRank >= 2 || item.highValueRivals.length > 0) {
					reasons.push(
						`当前词「${current.word}」标准四码${current.stdCode}无高价值重码`,
					);
					alertScore *= 1.15;
				}
			}
			if (current && item.weight > current.weight * 1.5) {
				reasons.push(`词频高于当前词(${item.weight} > ${current.weight})`);
				alertScore *= 1.15;
			}
			// 若当前词已是高分核心前置／常用词，降低提醒优先级，优先把偏弱或后置槽位排到前面。
			if (!options.code && current && current.score >= 50) {
				alertScore *= 0.55;
			}
			if (current?.cheapPath)
				reasons.push("当前词可拆打：" + current.cheapPath);
			if (item.cheapPath) reasons.push(`已有短路径:${item.cheapPath}`);
			if (!item.ssbClean) reasons.push("命中专名/领域/模板过滤");
			if (item.alreadyFixedAt && item.alreadyFixedAt !== code)
				reasons.push(`已固顶:${item.alreadyFixedAt}`);

			const shouldAlert =
				Boolean(options.code) ||
				(current?.cheapPath &&
					current.stdRank === 1 &&
					item.stdRank >= 2 &&
					item.score >= current.score / 2) ||
				(item.stdRank >= 2 &&
					(!current ||
						current.isPosteriorScope ||
						(current.stdRank === 1 &&
							current.highValueRivals.length === 0 &&
							item.weight >= Math.min(current.weight * 0.5, 150_000)))) ||
				(Boolean(current?.isPosteriorScope) && item.weight >= 150_000) ||
				(Boolean(current) &&
					current!.weight < 100_000 &&
					item.weight >= Math.max(150_000, current!.weight * 2));

			if (shouldAlert) {
				alternatives.push({
					...item,
					reasons,
					alertScore: Number(alertScore.toFixed(2)),
				});
			}
		}

		alternatives.sort(
			(a, b) =>
				b.alertScore - a.alertScore ||
				b.weight - a.weight ||
				a.word.localeCompare(b.word),
		);
		if (options.code || alternatives.length > 0) {
			results.push({
				schema,
				code,
				current,
				alternatives: options.code
					? alternatives.slice(0, 20)
					: alternatives.slice(0, 3),
			});
		}
	}

	if (!options.code) {
		results.sort(
			(a, b) =>
				(b.alternatives[0]?.alertScore ?? 0) -
					(a.alternatives[0]?.alertScore ?? 0) || a.code.localeCompare(b.code),
		);
	}
	return results;
}

function formatCurrent(current: CandidateMetrics | undefined) {
	if (!current) return "（空槽）";
	const tags: string[] = [];
	if (current.isPosteriorScope) tags.push("后置范围");
	else if (current.isPosteriorNominal) tags.push("偏后置/名词化");
	else if (current.preference === "logical") tags.push("前置逻辑");
	if (current.stdRank >= 2 && current.suppressedBy)
		tags.push(
			`标准${current.stdCode}第${current.stdRank}被「${current.suppressedBy.word}」压制`,
		);
	else if (current.highValueRivals.length > 0)
		tags.push(
			`标准${current.stdCode}首位(竞品:${current.highValueRivals.map((r) => r.word).join("、")})`,
		);
	else tags.push(`标准${current.stdCode}无高价值重码首位`);
	return `「${current.word}」权重=${current.weight} 分=${current.score} [${tags.join("；")}]`;
}

if (import.meta.main) {
	const args = process.argv.slice(2);
	const flag = (prefix: string) =>
		args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
	const all = args.includes("--all");
	const json = args.includes("--json");
	const code = flag("--code=");
	const limit = Number(flag("--limit=") ?? (code ? 20 : 25));
	const minWeight = Number(flag("--min-weight=") ?? 50_000);
	const requested = flag("--schema=") ?? "snow_liandao";
	const targets: SbbSchema[] = all
		? [...supportedSchemas]
		: supportedSchemas.includes(requested as SbbSchema)
			? [requested as SbbSchema]
			: (() => {
					throw new Error(
						`不支持的方案 ${requested}；可选：${supportedSchemas.join("、")}`,
					);
				})();

	const allResults = targets.flatMap((schema) =>
		analyzeSchemaSbb(schema, { minWeight, code }),
	);
	if (json) {
		console.log(JSON.stringify(allResults.slice(0, limit), null, 2));
	} else {
		for (const schema of targets) {
			const rows = allResults
				.filter((row) => row.schema === schema)
				.slice(0, limit);
			console.log(
				`=== ${schema} 声辅辅（SBB）候选审阅提醒（显示 ${rows.length} 槽，minWeight=${minWeight}）===`,
			);
			for (const row of rows) {
				console.log(`\n[${row.code}] 当前：${formatCurrent(row.current)}`);
				for (const alt of row.alternatives) {
					const status = alt.inWhitelist ? "白名单内" : "待审补入";
					console.log(
						`  -> 「${alt.word}」(${alt.pinyin}) 权重=${alt.weight} 提醒分=${alt.alertScore} [${status}] ${alt.reasons.join("；")}`,
					);
				}
			}
		}
	}
}
