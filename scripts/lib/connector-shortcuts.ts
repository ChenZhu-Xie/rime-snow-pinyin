import { connectorFileKey, connectorUpper } from "./connector-keys";
import {
	competitionTracker,
	chandaoInitialPairs,
	chandaoRejectedFallbacks,
	chandaoReviewedSsb,
	reviewedCompetition,
	reviewedCollisionFactor,
} from "./functional-vocabulary";
import { allocateUnique } from "./shortcut-allocation";
import {
	allocateConnectorFirsts,
	exclusiveConnectorCode,
} from "./connector-allocation";
import { connectorFirstChoices } from "./connector-first-choices";
import { nonPoppingShortcutScore, shortcutScore } from "./shortcut-preference";
import { isCurrentGeneralFixedWord } from "./fixed-vocabulary";
import {
	isSsbFallbackEligible,
	ssbFallbackMinWeight,
	ssbFallbackWeightTiers,
} from "./ssb-fallback";
import { directShortcuts } from "./direct-shortcuts";
import { loadVacancyFallbackSyllables } from "./runtime-vacancy";
import { loadAuxiliarySemantics } from "./auxiliary-semantics";
import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./algebra";
import { initialPairCodes, type BenchmarkSchemeId } from "./benchmark-schemes";
import { rootPath } from "./paths";
import { readShapeCodes, toneOf } from "../固顶编译器";
import { isDirectlyComposableFixedWord } from "../固顶替代";
import { rejectedFixedWords } from "../固顶选优策略";

const semantics21 = loadAuxiliarySemantics("21x21");
const semantics26 = loadAuxiliarySemantics("21x26");
const shape21to26 = new Map(
	[...semantics21.shapeKeysByMeaning].map((k, i) => [
		k,
		semantics26.shapeKeysByMeaning[i],
	]),
);
const stroke26ByDigit = Object.fromEntries(
	["5", "1", "3", "2", "4"].map((d, i) => [
		d,
		semantics26.shapeKeysByMeaning[i],
	]),
);
let strokesCache: Map<string, string> | undefined;
function firstStroke26(ch: string): string | undefined {
	if (!strokesCache) {
		strokesCache = new Map<string, string>();
		for (const line of readFileSync(
			rootPath("snow_bihua.dict.yaml"),
			"utf8",
		).split(/\r?\n/u)) {
			const [word, code] = line.split("\t");
			if (!code || !/^\p{Script=Han}$/u.test(word)) continue;
			const tags = code.replace(/[1-5]/gu, "");
			if ((tags === "" || tags.includes("G")) && !strokesCache.has(word))
				strokesCache.set(word, code[0]);
		}
	}
	return stroke26ByDigit[strokesCache.get(ch) ?? ""];
}
let shape26Cache: Map<string, string> | undefined;
function firstShape26(ch: string): string | undefined {
	if (!shape26Cache) {
		const elem = Object.fromEntries(
			readFileSync(rootPath("lua/snow/radical_jiandao.txt"), "utf8")
				.trim()
				.split(/\r?\n/u)
				.map((l) => l.split("\t")),
		);
		shape26Cache = readShapeCodes(
			rootPath("snow_landao_chaifen.dict.yaml"),
			elem,
		);
	}
	const s = shape26Cache.get(ch)?.[0];
	return s ? shape21to26.get(s) : undefined;
}

function* dictionaryLines(file: string): Generator<string> {
	const text = readFileSync(rootPath(file), "utf8");
	for (const match of text.matchAll(/[^\r\n]+/gu)) yield match[0];
}

const initials = "bpmfdtnlgkhjqwvxrzcsy";
const schemaIds: Record<string, BenchmarkSchemeId> = {
	snow_hedao: "rc26-shape",
	snow_hepin: "rc26-tone",
	snow_huandao: "huandao",
	snow_chandao: "chandao",
};
const dictionaries = [
	"snow_pinyin.base.dict.yaml",
	"snow_pinyin.ext.dict.yaml",
	"snow_pinyin.tencent.dict.yaml",
	"snow_pinyin.user.dict.yaml",
];
export type Shortcut = {
	code: string;
	word: string;
	weight: number;
	route: "SS" | "SSB" | "SSBB" | "SBS" | "multi" | "connector" | "direct";
	rank?: number;
	cost: number;
};
export type ShortcutPlan = {
	covered: Map<string, string>;
	selected: Shortcut[];
	connectorFirsts: Map<string, Shortcut>;
	empty: string[];
	zeroGainSbs: number;
};

export function eligibleIndexedConnector(
	word: string,
	weight: number,
): boolean {
	return (
		isCurrentGeneralFixedWord(word) && Number.isFinite(weight) && weight >= 1000
	);
}

// First visible uppercase results cost three physical keys (S + Shift + key).
// Bracket first choices cost two or three keys for one- or two-letter single cores.
// A nonempty higher parse tier blocks fallback too; never infer fallback from an empty tier 0 alone.
export function connectorCoverage(
	schema: string,
	ones: ReadonlyMap<string, string>,
): Map<string, string> {
	const initials =
		schema === "snow_chandao"
			? "bcdfghjklmnpqrstvwxyz;/"
			: "bpmfdtnlgkhjqwvxrzcsy";
	const config = JSON.parse(
		readFileSync(rootPath("config/connector-trial.json"), "utf8"),
	).schemas[schema];
	const covered = new Map<string, string>();
	for (const [key, setting] of Object.entries(config.keys) as [
		string,
		{ default: string },
	][]) {
		const bracket = key === "[";
		const first = new Map<string, string>();
		for (const line of readFileSync(
			rootPath(`lua/snow/connectors/${schema}_${connectorFileKey(key)}.txt`),
			"utf8",
		).split(/\r?\n/u)) {
			const [code, , word] = line.split("\t");
			if (
				(bracket
					? /^[a-z;,./]{1,2}$/u.test(code)
					: code?.length === 1 && initials.includes(code)) &&
				word &&
				!first.has(code)
			)
				first.set(code, word);
		}
		if (bracket) {
			for (const [code, word] of first) {
				if ([...word].length >= 2 && !covered.has(word))
					covered.set(word, code + "[");
			}
			continue;
		}
		for (const code of initials) {
			const base = ones.get(code);
			const word = first.get(code) ?? (base ? base + setting.default : "");
			if ([...word].length >= 2 && !covered.has(word))
				covered.set(word, `${code}${connectorUpper(key)}`);
		}
	}
	return covered;
}

export function allocateShortcuts(
	pools: ReadonlyMap<string, Shortcut[]>,
	covered: ReadonlySet<string>,
): Shortcut[] {
	return allocateShortcutRoutes(pools, covered).selected;
}

function ssbScore(entry: Shortcut, bonus: ReadonlySet<string>) {
	return (
		shortcutScore(entry.word, entry.weight) *
		(entry.route === "SSB" && bonus.has(entry.word)
			? reviewedCollisionFactor
			: 1)
	);
}
export function allocateShortcutRoutes(
	pools: ReadonlyMap<string, Shortcut[]>,
	covered: ReadonlySet<string>,
	preferred: ReadonlyMap<string, string> = new Map(),
	ssbBonus: ReadonlySet<string> = new Set(),
) {
	const byRoute = (connector: boolean) =>
		new Map(
			[...pools].filter(
				([, values]) => (values[0]?.route === "connector") === connector,
			),
		);
	const ordinary = byRoute(false);
	const connections = byRoute(true);
	const compare = (a: Shortcut, b: Shortcut) =>
		(a.rank !== undefined && b.rank !== undefined
			? a.rank - b.rank
			: shortcutScore(b.word, b.weight) - shortcutScore(a.word, a.weight)) ||
		b.weight - a.weight ||
		(a.word < b.word ? -1 : a.word > b.word ? 1 : 0);
	const { firsts: connectorFirsts } = allocateConnectorFirsts(
		connections,
		compare,
		(a, b) => connections.get(a)![0].cost - connections.get(b)![0].cost,
		preferred,
	);
	// 运行时允许无法拆开的连接别名，但普通简词必须避开每一个实际连接首选。
	const connected = new Map<string, Shortcut>();
	for (const entry of [...connectorFirsts.values()].sort(
		(a, b) => a.cost - b.cost || a.code.localeCompare(b.code),
	)) {
		if (
			exclusiveConnectorCode(entry.code) &&
			!covered.has(entry.word) &&
			!connected.has(entry.word) &&
			eligibleIndexedConnector(entry.word, entry.weight)
		)
			connected.set(entry.word, entry);
	}
	const reserved = new Set([
		...covered,
		...[...connectorFirsts.values()]
			.filter((entry) => exclusiveConnectorCode(entry.code))
			.map((entry) => entry.word),
	]);
	const ordinaryScore = (entry: Shortcut) =>
		entry.route === "SS"
			? nonPoppingShortcutScore(entry.word, entry.weight)
			: ssbScore(entry, ssbBonus);
	const selected = [
		...connected.values(),
		...allocateUnique(
			ordinary,
			(code) =>
				pools.get(code)![0].route === "SS" ? 2 : pools.get(code)![0].cost,
			(a, b) =>
				(a.rank !== undefined && b.rank !== undefined
					? a.rank - b.rank
					: ordinaryScore(b) - ordinaryScore(a)) ||
				b.weight - a.weight ||
				(a.word < b.word ? -1 : a.word > b.word ? 1 : 0),
			reserved,
			(a, b) =>
				Number(pools.get(b)![0].route === "connector") -
				Number(pools.get(a)![0].route === "connector"),
		).values(),
	].sort((a, b) => a.code.localeCompare(b.code));
	return { selected, connectorFirsts };
}

const cache = new Map<string, ShortcutPlan>();
export function connectorShortcutPlan(
	schema: string,
	ones: ReadonlyMap<string, string>,
	reservedCodes: ReadonlySet<string>,
): ShortcutPlan {
	const cacheKey = JSON.stringify([
		schema,
		[...ones],
		[...reservedCodes].sort(),
	]);
	const previous = cache.get(cacheKey);
	if (previous) return previous;
	const initials =
		schema === "snow_chandao"
			? "bcdfghjklmnpqrstvwxyz;/"
			: "bpmfdtnlgkhjqwvxrzcsy";
	const id = schemaIds[schema];
	if (!id) throw new Error(`Unsupported connector shortcut schema: ${schema}`);
	const preferred = connectorFirstChoices(schema);
	const algebra = new SpellingAlgebra(
		rootPath(`${schema}.schema.yaml`),
		"speller/algebra",
		{ derive: false },
	);
	const sounds = new Map<string, string>();
	const encode = (reading: string) => {
		if (!sounds.has(reading)) sounds.set(reading, algebra.apply(reading));
		return sounds.get(reading)!;
	};
	const tracker = competitionTracker(
		reviewedCompetition(schema, "SSB") ?? new Map(),
	);
	const occupied = new Set<string>();
	const fallbacks = loadVacancyFallbackSyllables();
	for (const file of ["snow_pinyin.dict.yaml", ...dictionaries]) {
		for (const line of dictionaryLines(file)) {
			const [word, reading] = line.split("\t");
			if (reading && tracker.reviewed.has(word))
				tracker.add(word, reading.split(" ").map(encode).join(""));
			if (
				reading &&
				[...word].length === 1 &&
				!reading.startsWith("~") &&
				!fallbacks.has(reading.replace(/[0-9]$/u, ""))
			)
				occupied.add(encode(reading));
		}
	}
	const covered = connectorCoverage(schema, ones);
	const pools = new Map<string, Map<string, Shortcut>>();
	const ssbFallbackPools = new Map<string, Map<string, Shortcut>>();
	const ssbMultiFallbackPools = new Map<string, Map<string, Shortcut>>();
	const ssbStrokeFallbackPools = new Map<string, Map<string, Shortcut>>();
	const zeroGainSbs = new Set<string>();
	const addToPool = (
		target: Map<string, Map<string, Shortcut>>,
		code: string,
		word: string,
		weight: number,
	) => {
		if (reservedCodes.has(code)) return;
		if (
			id === "chandao" &&
			chandaoReviewedSsb.has(code) &&
			chandaoReviewedSsb.get(code) !== word
		)
			return;
		const pool = target.get(code) ?? new Map<string, Shortcut>();
		const old = pool.get(word);
		if (!old || weight > old.weight)
			pool.set(word, { code, word, weight, route: "SSB", cost: 3 });
		target.set(code, pool);
	};
	const addFallbackSsb = (code: string, word: string, weight: number) =>
		addToPool(ssbFallbackPools, code, word, weight);
	const add = (
		code: string,
		word: string,
		weight: number,
		route: Shortcut["route"],
	) => {
		if (reservedCodes.has(code)) return;
		if (route === "SBS") zeroGainSbs.add(code);
		const pool = pools.get(code) ?? new Map<string, Shortcut>();
		const old = pool.get(word);
		if (!old || weight > old.weight)
			pool.set(word, {
				code,
				word,
				weight,
				route,
				cost: route === "SSBB" || route === "SBS" || route === "multi" ? 4 : 3,
			});
		pools.set(code, pool);
	};
	for (const file of dictionaries) {
		const isBase = file === "snow_pinyin.base.dict.yaml";
		// 通用多字短路径也按实际确认成本竞争；标准词码不在此处改序。
		for (const line of dictionaryLines(file)) {
			const [word, reading, rawWeight] = line.split("\t");
			const weight = Number(rawWeight);
			if (
				!reading ||
				weight < 1000 ||
				!/^\p{Script=Han}{2,4}$/u.test(word) ||
				/[的了]$/u.test(word) ||
				isDirectlyComposableFixedWord(
					word,
					schema === "snow_chandao" ? ";/" : "",
				) ||
				rejectedFixedWords.has(word)
			)
				continue;
			if (id === "chandao" && chandaoRejectedFallbacks.has(word)) continue;
			const inWhitelist =
				isCurrentGeneralFixedWord(word) ||
				(id === "chandao" && chandaoInitialPairs.has(word));
			const ssbFallbackOk =
				isBase &&
				!inWhitelist &&
				weight >= ssbFallbackMinWeight &&
				isSsbFallbackEligible(word);
			if (!inWhitelist && !ssbFallbackOk) continue;
			const syllables = reading.split(" ");
			if (syllables.length !== [...word].length) continue;
			const codes = syllables.map(encode);
			if (
				codes.some(
					(code) => !/^[bpmfdtnlgkhjqwvxrzcsy;/][a-z;,./]$/u.test(code),
				)
			)
				continue;
			if (
				isBase &&
				weight >= ssbFallbackMinWeight &&
				isSsbFallbackEligible(word)
			) {
				const ss = codes[0][0] + codes[1][0];
				if (!occupied.has(ss)) {
					if (syllables.length === 2) {
						if (!inWhitelist) {
							for (const candidate of initialPairCodes(
								id,
								word,
								syllables,
								undefined,
								occupied,
							)) {
								if (candidate.code.length === 3)
									addFallbackSsb(candidate.code, word, weight);
							}
						}
						if (id === "rc26-tone") {
							const st1 = firstStroke26([...word][0]);
							const st2 = firstStroke26([...word][1]);
							if (st1)
								addToPool(ssbStrokeFallbackPools, ss + st1, word, weight);
							if (st2)
								addToPool(ssbStrokeFallbackPools, ss + st2, word, weight);
						}
					} else if (syllables.length >= 3 && syllables.length <= 4) {
						const auxKey =
							id === "rc26-tone"
								? semantics26.toneKeysByTone[Number(toneOf(syllables[2])) - 1]
								: firstShape26([...word][2]);
						if (auxKey)
							addToPool(ssbMultiFallbackPools, ss + auxKey, word, weight);
					}
				}
			}
			if (!inWhitelist) continue;
			if (syllables.length > 2) {
				if (syllables.length === 3)
					add(codes.map((code) => code[0]).join(""), word, weight, "multi");
				// SBS 与 ABA 混合入口共用物理前缀，沿用自然词频与动态后置。
				continue;
			}
			const ss = codes[0][0] + codes[1][0];
			if (!occupied.has(ss)) {
				for (const candidate of initialPairCodes(
					id,
					word,
					syllables,
					undefined,
					occupied,
				)) {
					if (candidate.code.length <= 4)
						add(
							candidate.code,
							word,
							weight,
							candidate.code.length === 2
								? "SS"
								: candidate.code.length === 3
									? "SSB"
									: "SSBB",
						);
				}
			}
			if ("aeuio".includes(codes[0][1]))
				zeroGainSbs.add(codes[0] + codes[1][0]);
		}
	}
	// Connections participate at their real physical cost. Respect the existing hard tier wall.
	const settings = JSON.parse(
		readFileSync(rootPath("config/connector-trial.json"), "utf8"),
	).schemas[schema];
	for (const [key, setting] of Object.entries(settings.keys) as [
		string,
		{ default: string },
	][]) {
		const tiers = new Map<string, string>();
		const natural = new Map<string, Shortcut>();
		for (const line of dictionaryLines(
			`lua/snow/connectors/${schema}_${connectorFileKey(key)}.txt`,
		)) {
			const [core, tier, word, rawWeight] = line.split("\t");
			if (!/^[a-z;,./]{1,2}$/u.test(core)) continue;
			if (!tiers.has(core)) tiers.set(core, tier);
			if (tiers.get(core) !== tier || [...word].length < 2) continue;
			const naturalCode = core + connectorUpper(key);
			if (!natural.has(naturalCode))
				natural.set(naturalCode, {
					code: naturalCode,
					word,
					weight: Number(rawWeight),
					route: "connector",
					cost: core.length + (key === "[" ? 1 : 2),
					rank: 0,
				});
			if (!exclusiveConnectorCode(naturalCode)) continue;
			if (
				tiers.get(core) !== tier ||
				[...word].length < 2 ||
				(!eligibleIndexedConnector(word, Number(rawWeight)) &&
					preferred.get(core + connectorUpper(key)) !== word)
			)
				continue;
			const code = core + connectorUpper(key);
			const pool = pools.get(code) ?? new Map<string, Shortcut>();
			if (!pool.has(word))
				pool.set(word, {
					code,
					word,
					weight: Number(rawWeight),
					route: "connector",
					cost: core.length + (key === "[" ? 1 : 2),
					rank: pool.size,
				});
			pools.set(code, pool);
		}
		for (const [code, entry] of natural) {
			if (!pools.has(code)) pools.set(code, new Map([[entry.word, entry]]));
		}
		if (key !== "[")
			for (const core of initials) {
				if (tiers.has(core) || !ones.has(core)) continue;
				const code = core + connectorUpper(key),
					word = ones.get(core)! + setting.default;
				pools.set(
					code,
					new Map([
						[
							word,
							{ code, word, weight: 0, route: "connector", cost: 3, rank: 0 },
						],
					]),
				);
			}
	}
	const beneficial = pools;
	const direct = directShortcuts(
		ones,
		schema === "snow_chandao" ? ";/" : "",
	).filter((entry) => isCurrentGeneralFixedWord(entry.word));
	const directWords = new Set(direct.map((entry) => entry.word));
	const ssbBonus = tracker.bonus();
	const routes = allocateShortcutRoutes(
		new Map([...pools].map(([code, pool]) => [code, [...pool.values()]])),
		directWords,
		preferred,
		ssbBonus,
	);
	const selectedBase = [
		...direct.map((entry) => ({
			...entry,
			route: "direct" as const,
			weight: 0,
		})),
		...routes.selected,
	];
	// 白名单分完后，剩余空 SSB 槽从 snow_pinyin.base 通用词（w≥10000）严格去重补满。
	const usedCodes = new Set(selectedBase.map((entry) => entry.code));
	const usedWords = new Set([
		...selectedBase.map((entry) => entry.word),
		...[...routes.connectorFirsts.values()]
			.filter((entry) => exclusiveConnectorCode(entry.code))
			.map((entry) => entry.word),
	]);
	const compareSsb = (a: Shortcut, b: Shortcut) =>
		ssbScore(b, ssbBonus) - ssbScore(a, ssbBonus) ||
		b.weight - a.weight ||
		(a.word < b.word ? -1 : a.word > b.word ? 1 : 0);
	const fillStage = (
		source: Map<string, Map<string, Shortcut>>,
		minWeight: number,
	) => {
		const remaining = new Map<string, Shortcut[]>(
			[...source]
				.filter(([code]) => !usedCodes.has(code))
				.map(
					([code, pool]) =>
						[
							code,
							[...pool.values()].filter((item) => item.weight >= minWeight),
						] as const,
				)
				.filter(([, list]) => list.length > 0),
		);
		const picked = [
			...allocateUnique(remaining, () => 3, compareSsb, usedWords).values(),
		];
		for (const item of picked) {
			usedCodes.add(item.code);
			usedWords.add(item.word);
		}
		return picked;
	};
	// 按阶梯门槛（10,000 → 5,000 → 1,000）依次以「二字常规 → 三四字常规 →（鹤拼）二字首笔」补满空 SSB。
	const fallbackSelected: Shortcut[] = [];
	for (const minWeight of ssbFallbackWeightTiers) {
		fallbackSelected.push(...fillStage(ssbFallbackPools, minWeight));
		fallbackSelected.push(...fillStage(ssbMultiFallbackPools, minWeight));
		if (id === "rc26-tone")
			fallbackSelected.push(...fillStage(ssbStrokeFallbackPools, minWeight));
	}
	const selected = [...selectedBase, ...fallbackSelected].sort((a, b) =>
		a.code.localeCompare(b.code),
	);
	const used = new Set(selected.map((entry) => entry.code));
	const result = {
		covered,
		selected,
		connectorFirsts: routes.connectorFirsts,
		empty: [...beneficial.keys()]
			.filter((code) => !used.has(code) && !routes.connectorFirsts.has(code))
			.sort(),
		zeroGainSbs: zeroGainSbs.size,
	};
	cache.set(cacheKey, result);
	return result;
}
