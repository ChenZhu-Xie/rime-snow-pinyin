import { allocateUnique } from "./shortcut-allocation";
import { shortcutScore } from "./shortcut-preference";
import { isCurrentGeneralFixedWord } from "./fixed-vocabulary";
import { directShortcuts } from "./direct-shortcuts";
import { loadVacancyFallbackSyllables } from "./runtime-vacancy";
import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./algebra";
import {
	initialPairCodes,
	sbsCodes,
	type BenchmarkSchemeId,
} from "./benchmark-schemes";
import { rootPath } from "./paths";
import { isDirectlyComposableFixedWord } from "../固顶替代";
import { rejectedFixedWords } from "../固顶选优策略";

function* dictionaryLines(file: string): Generator<string> {
	const text = readFileSync(rootPath(file), "utf8");
	for (const match of text.matchAll(/[^\r\n]+/gu)) yield match[0];
}

const initials = "bpmfdtnlgkhjqwvxrzcsy";
const schemaIds: Record<string, BenchmarkSchemeId> = {
	snow_hedao: "rc26-shape",
	snow_hepin: "rc26-tone",
	snow_huandao: "huandao",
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
			rootPath(`lua/snow/connectors/${schema}_${key}.txt`),
			"utf8",
		).split(/\r?\n/u)) {
			const [code, , word] = line.split("\t");
			if (
				(bracket
					? /^[a-z]{1,2}$/u.test(code)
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
				covered.set(word, `${code}${key.toUpperCase()}`);
		}
	}
	return covered;
}

export function allocateShortcuts(
	pools: ReadonlyMap<string, Shortcut[]>,
	covered: ReadonlySet<string>,
): Shortcut[] {
	const byRoute = (connector: boolean) =>
		new Map(
			[...pools].filter(
				([, values]) => (values[0]?.route === "connector") === connector,
			),
		);
	const ordinary = byRoute(false);
	const cheapest = new Map<string, number>();
	for (const values of ordinary.values())
		for (const entry of values)
			cheapest.set(
				entry.word,
				Math.min(entry.cost, cheapest.get(entry.word) ?? Infinity),
			);
	const connections = new Map(
		[...byRoute(true)]
			.map(
				([code, values]) =>
					[
						code,
						values.filter(
							(entry) => entry.cost <= (cheapest.get(entry.word) ?? Infinity),
						),
					] as const,
			)
			.filter(([, values]) => values.length > 0),
	);
	const compare = (a: Shortcut, b: Shortcut) =>
		(a.rank !== undefined && b.rank !== undefined
			? a.rank - b.rank
			: shortcutScore(b.word, b.weight) - shortcutScore(a.word, a.weight)) ||
		b.weight - a.weight ||
		(a.word < b.word ? -1 : a.word > b.word ? 1 : 0);
	const connected = allocateUnique(
		connections,
		(code) => connections.get(code)![0].cost,
		compare,
		covered,
	);
	const reserved = new Set([
		...covered,
		...[...connected.values()].map((entry) => entry.word),
	]);
	return [
		...connected.values(),
		...allocateUnique(
			ordinary,
			(code) => pools.get(code)![0].cost,
			(a, b) =>
				(a.rank !== undefined && b.rank !== undefined
					? a.rank - b.rank
					: shortcutScore(b.word, b.weight) -
						shortcutScore(a.word, a.weight)) ||
				b.weight - a.weight ||
				(a.word < b.word ? -1 : a.word > b.word ? 1 : 0),
			reserved,
			(a, b) =>
				Number(pools.get(b)![0].route === "connector") -
				Number(pools.get(a)![0].route === "connector"),
		).values(),
	].sort((a, b) => a.code.localeCompare(b.code));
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
	const id = schemaIds[schema];
	if (!id) throw new Error(`Unsupported connector shortcut schema: ${schema}`);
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
	const occupied = new Set<string>();
	const fallbacks = loadVacancyFallbackSyllables();
	for (const file of ["snow_pinyin.dict.yaml", ...dictionaries]) {
		for (const line of dictionaryLines(file)) {
			const [word, reading] = line.split("\t");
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
	const zeroGainSbs = new Set<string>();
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
		// 通用多字短路径也按实际确认成本竞争；标准词码不在此处改序。
		for (const line of dictionaryLines(file)) {
			const [word, reading, rawWeight] = line.split("\t");
			const weight = Number(rawWeight);
			if (
				!reading ||
				!isCurrentGeneralFixedWord(word) ||
				weight < 1000 ||
				!/^\p{Script=Han}{2,4}$/u.test(word) ||
				/[的了]$/u.test(word) ||
				isDirectlyComposableFixedWord(word) ||
				rejectedFixedWords.has(word)
			)
				continue;
			const syllables = reading.split(" ");
			if (syllables.length !== [...word].length) continue;
			const codes = syllables.map(encode);
			if (codes.some((code) => !/^[bpmfdtnlgkhjqwvxrzcsy][a-z]$/u.test(code)))
				continue;
			if (syllables.length > 2) {
				if (syllables.length === 3)
					add(codes.map((code) => code[0]).join(""), word, weight, "multi");
				for (const candidate of sbsCodes(id, word, syllables)) {
					if (candidate.code.length <= 3)
						add(candidate.code, word, weight, "multi");
				}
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
				add(codes[0] + codes[1][0], word, weight, "SBS");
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
		for (const line of dictionaryLines(
			`lua/snow/connectors/${schema}_${key}.txt`,
		)) {
			const [core, tier, word, rawWeight] = line.split("\t");
			if (!/^[a-z]{1,2}$/u.test(core)) continue;
			if (!tiers.has(core)) tiers.set(core, tier);
			if (
				tiers.get(core) !== tier ||
				[...word].length < 2 ||
				!eligibleIndexedConnector(word, Number(rawWeight))
			)
				continue;
			const code = core + key.toUpperCase();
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
		if (key !== "[")
			for (const core of initials) {
				if (tiers.has(core) || !ones.has(core)) continue;
				const code = core + key.toUpperCase(),
					word = ones.get(core)! + setting.default;
				if (!isCurrentGeneralFixedWord(word)) continue;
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
	const direct = directShortcuts(ones).filter((entry) =>
		isCurrentGeneralFixedWord(entry.word),
	);
	const directWords = new Set(direct.map((entry) => entry.word));
	const selected = [
		...direct.map((entry) => ({
			...entry,
			route: "direct" as const,
			weight: 0,
		})),
		...allocateShortcuts(
			new Map([...pools].map(([code, pool]) => [code, [...pool.values()]])),
			directWords,
		),
	].sort((a, b) => a.code.localeCompare(b.code));
	const used = new Set(selected.map((entry) => entry.code));
	const result = {
		covered,
		selected,
		empty: [...beneficial.keys()].filter((code) => !used.has(code)).sort(),
		zeroGainSbs: zeroGainSbs.size,
	};
	cache.set(cacheKey, result);
	return result;
}
