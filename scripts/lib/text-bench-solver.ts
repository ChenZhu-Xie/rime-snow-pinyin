import { prefixBucket } from "./text-bench-lexicon";
import { benchCore, rustPath } from "./bench-core";
import { generateAbbreviations } from "../固顶替代";

import type { BenchmarkScheme } from "./benchmark-schemes";
import { snowSelectionReplay } from "./benchmark-selection";
export const strategies = {
	default: "优先无选重",
	shortest: "极限短码",
	fewest: "短码偏长词",
	longest: "最大匹配（实验）",
} as const;
export type Strategy = keyof typeof strategies;
const modes = { default: 0, shortest: 6, fewest: 7, longest: 8 } as const;
export function isStrategy(value: unknown): value is Strategy {
	return typeof value === "string" && Object.hasOwn(strategies, value);
}
export type SolverScheme = BenchmarkScheme & {
	strategy?: Strategy;
	structural: boolean;
	tails: ReadonlyArray<readonly [string, string]>;
};
const han = /\p{Script=Han}/u;
const punctuation: Record<string, string> = {
	"，": ",",
	"。": ".",
	"；": "|",
	"、": "\\",
	"！": "!",
	"？": "?",
	"：": ":",
	"《": "<",
	"》": ">",
	"“": '"',
	"”": '"',
	"（": "(",
	"）": ")",
	"‘": "'",
	"’": "'",
	"【": "[",
	"】": "]",
};
const shifted = /[A-Z~!@#$%^&*()_+{}|:"<>?]/;
export function confirms(
	code: string,
	key: string,
	scheme: boolean | BenchmarkScheme,
) {
	if (!key || !/[!-/:-@\x5b-\x60{-~]/.test(key)) return false;
	const qingyun =
		typeof scheme === "boolean" ? scheme : scheme.id === "qingyun";
	if (
		typeof scheme !== "boolean" &&
		["23x23", "23x30"].includes(scheme.capacity)
	) {
		// These keys can extend a sound code or invoke a connector. A static
		// estimate must retain confirmation when their effect is ambiguous.
		if (";/:?".includes(key)) return false;
		if (
			scheme.capacity === "23x30" &&
			",.".includes(key) &&
			/^[bcdfghjklmnpqrstvwxyz;/](?:[a-z;,./][bcdfghjklmnpqrstvwxyz;/])?$/u.test(
				code,
			)
		)
			return false;
	}
	if (!qingyun) return true;
	const long = /^[bpmfdtnlgkhjqxzcsrywv]{4,}$/.test(code);
	if (";,./".includes(key))
		return long || /^[bpmfdtnlgkhjqxzcsrywv]{1,3}[aoeiu;,./]$/.test(code);
	return !(
		":<>?".includes(key) &&
		(long || /^[bpmfdtnlgkhjqxzcsrywv]{2,}[aoeiu;,./]$/.test(code))
	);
}
export type Route = { code: string; rank: number; mode: "i" | "p" | "s" };
type Step = {
	word: string;
	code: string;
	rank: number;
	space: boolean;
	released: boolean;
	keys: number;
	shifts: number;
	start: number;
};
type Path = {
	missing: number;
	selections: number;
	keys: number;
	count: number;
	shortcuts: number;
	step?: Step;
	next?: Path;
};
const empty: Path = {
	missing: 0,
	selections: 0,
	keys: 0,
	count: 0,
	shortcuts: 0,
};
function better(a: Path, b: Path, strategy: Strategy = "default") {
	if (a.missing !== b.missing) return a.missing < b.missing;
	if (strategy !== "default" && a.keys !== b.keys) return a.keys < b.keys;
	if (strategy === "fewest" && a.count !== b.count) return a.count < b.count;
	return (
		(a.selections - b.selections ||
			a.keys - b.keys ||
			b.shortcuts - a.shortcuts ||
			a.count - b.count) < 0
	);
}
type Boundary = {
	strategy?: Strategy;
	maxLength?: (prefix: string) => number;
	canConfirm?: (code: string) => boolean;
	tails?: ReadonlyMap<string, string>;
	initialKeys?: string;
};
function firstClass(
	code: string,
	tails?: ReadonlyMap<string, string>,
	initialKeys = "abcdefghijklmnopqrstuvwxyz",
) {
	if (tails && (code === ";" || code === "/") && tails.size) return 2;
	return Number(!!code && initialKeys.includes(code[0]));
}
function rustSolve(
	kernel: NonNullable<ReturnType<typeof benchCore>>,
	chars: string[],
	lookup: (word: string) => Route[],
	boundary: Boundary,
) {
	const edges: number[] = [],
		steps: Step[] = [];
	for (let i = chars.length - 1; i >= 0; i--) {
		let word = "";
		const end =
			i + 2 < chars.length && boundary.maxLength
				? Math.min(
						chars.length,
						i + boundary.maxLength(chars[i] + chars[i + 1]),
					)
				: Math.min(chars.length, i + 12);
		for (let j = i; j < end; j++) {
			word += chars[j];
			const routes = lookup(word);
			if (!routes.length && j > i) continue;
			for (const r of routes.length
				? routes
				: [{ code: "□", mode: "i", rank: 0 }]) {
				const released =
					r.mode !== "i" &&
					j + 1 === chars.length &&
					!!boundary.canConfirm?.(r.code);
				const shortcut = Number(boundary.tails?.get(word) === r.code);
				const shifts = r.code.match(/[A-Z:?]/g)?.length ?? 0;
				const keys = r.rank
					? r.code.length +
						shifts +
						Number(r.rank > 1) +
						Math.floor((r.rank - 1) / 6)
					: 0;
				edges.push(
					i,
					j + 1,
					firstClass(r.code, boundary.tails, boundary.initialKeys),
					Number(r.mode !== "i" && !released),
					(r.mode === "p" ? 2 : 0) | 4,
					0,
					Number(!r.rank),
					Number(r.rank > 1),
					keys,
					0,
					shortcut,
					0,
				);
				steps.push({
					word,
					code: r.code,
					rank: r.rank,
					space: false,
					released,
					shifts,
					keys,
					start: i,
				});
			}
		}
	}
	return Array.from(
		rustPath(
			kernel,
			chars.length,
			edges,
			modes[boundary.strategy ?? "default"],
		),
		(packed) => {
			const step = steps[packed >>> 1];
			step.space = !!(packed & 1);
			step.keys += packed & 1;
			return step;
		},
	);
}
// A tail key can commit even a short preview. Keep it separate from letters and other keys.
export function solve(
	chars: string[],
	lookup: (word: string) => Route[],
	boundary: Boundary = {},
) {
	const kernel = benchCore();
	if (kernel) return rustSolve(kernel, chars, lookup, boundary);
	const suffix: Path[][] = [];
	suffix[chars.length] = [empty];
	for (let i = chars.length - 1; i >= 0; i--) {
		const best = new Map<number, Path>();
		let minMissing = Infinity,
			longestEnd = -1;
		let word = "";
		const end =
			i + 2 < chars.length && boundary.maxLength
				? Math.min(
						chars.length,
						i + boundary.maxLength(chars[i] + chars[i + 1]),
					)
				: Math.min(chars.length, i + 12);
		for (let j = i; j < end; j++) {
			word += chars[j];
			const routes = lookup(word);
			if (!routes.length && j > i) continue;
			for (const r of routes.length
				? routes
				: [{ code: "□", mode: "i", rank: 0 }]) {
				const released =
					r.mode !== "i" &&
					j + 1 === chars.length &&
					!!boundary.canConfirm?.(r.code);
				const shortcut = Number(boundary.tails?.get(word) === r.code);
				const shifts = r.code.match(/[A-Z:?]/g)?.length ?? 0;
				const letter = firstClass(r.code, boundary.tails, boundary.initialKeys);
				for (const next of suffix[j + 1]) {
					const space =
						r.mode !== "i" &&
						!released &&
						firstClass(
							next.step?.code ?? "",
							boundary.tails,
							boundary.initialKeys,
						) !== 2 &&
						!(
							r.mode === "p" &&
							firstClass(
								next.step?.code ?? "",
								boundary.tails,
								boundary.initialKeys,
							) === 1
						);
					const keys = r.rank
						? r.code.length +
							shifts +
							Number(r.rank > 1) +
							Math.floor((r.rank - 1) / 6) +
							Number(space)
						: 0;
					const path = {
						missing: next.missing + Number(!r.rank),
						selections: next.selections + Number(r.rank > 1),
						keys: next.keys + keys,
						count: next.count + 1,
						shortcuts: next.shortcuts + shortcut,
						next,
						step: {
							word,
							code: r.code,
							rank: r.rank,
							space,
							released,
							shifts,
							keys,
							start: i,
						},
					};
					if (boundary.strategy === "longest") {
						if (
							path.missing > minMissing ||
							(path.missing === minMissing && j < longestEnd)
						)
							continue;
						if (path.missing < minMissing || j > longestEnd) {
							best.clear();
							minMissing = path.missing;
							longestEnd = j;
						}
					}
					const prev = best.get(letter);
					if (!prev || better(path, prev, boundary.strategy))
						best.set(letter, path);
				}
			}
		}
		suffix[i] = [...best.values()];
	}
	let p = suffix[0].reduce((a, b) => (better(b, a, boundary.strategy) ? b : a));
	const steps: Step[] = [];
	while (p.step) {
		steps.push(p.step);
		p = p.next!;
	}
	return steps;
}
// Add only abbreviations that occur in this text. A tail may follow an abbreviation.
function withShortcuts(
	text: string,
	s: SolverScheme,
	lookup: (word: string) => Route[],
) {
	const derived = new Map<string, Route[]>();
	const structural = s.structural;
	const bases = new Set<string>();
	const possible = new Set<string>();
	const targets = new Set<string>();
	for (const match of text.matchAll(/\p{Script=Han}+/gu)) {
		const chars = [...match[0]];
		for (let i = 0; i < chars.length - 1; i++) {
			bases.add(chars[i]);
			if (chars[i + 1] === "是") targets.add(chars[i] + "是");
			if (!structural) continue;
			possible.add(chars[i]);
			possible.add(chars[i + 1]);
			// Every other generated form repeats a character within eight
			// positions, or inserts 个. Only try bases in those windows.
			let repeat = false,
				word = chars[i];
			for (let j = i + 1; j < Math.min(chars.length, i + 8); j++) {
				if (chars[j] === chars[i]) repeat = true;
				word += chars[j];
				if (repeat || chars[i + 1] === "个" || chars[j] === chars[j - 1])
					targets.add(word);
			}
			for (let n = 2; n <= 3 && i + n <= chars.length; n++) {
				const base = chars.slice(i, i + n).join("");
				bases.add(base);
				// Y/A/W/Q and insertions repeat the first character, I
				// doubles the last. E/T and J/P/N prepend one or two keys.
				if (
					repeat ||
					chars[i + n] === chars[i + n - 1] ||
					chars[i - 1] === chars[i + n - 1] ||
					chars[i - 1] === chars[i] ||
					chars[i - 2] === chars[i]
				)
					possible.add(base);
				if (chars[i + 1] === "个") {
					const joined = chars[i] + chars.slice(i + 2, i + n + 1).join("");
					bases.add(joined);
					possible.add(joined);
				}
			}
			bases.add(chars[i + 1]);
		}
	}
	function append(routes: Route[], trigger: string): Route[] {
		return routes
			.filter((r) => r.rank === 1)
			.map((r) => ({
				code: r.code + trigger,
				rank: 1,
				mode:
					trigger === "[" &&
					["21x21", "21x26", "23x23", "23x30"].includes(s.capacity)
						? "p"
						: "i",
			}));
	}
	for (const base of bases) {
		if (structural && !possible.has(base)) continue;
		for (const { word, trigger } of structural
			? generateAbbreviations(base)
			: [{ word: base + "是", trigger: "[" }]) {
			if (!targets.has(word)) continue;
			derived.set(word, [
				...(derived.get(word) ?? []),
				...append(lookup(base), trigger),
			]);
		}
	}
	const tails = new Map(s.tails);
	function regular(word: string) {
		const extra = derived.get(word);
		return extra ? [...lookup(word), ...extra] : lookup(word);
	}
	return {
		derived,
		routes: (word: string) => {
			const trigger = tails.get(word.slice(-1));
			if (!trigger || word.length === 1) return regular(word);
			return [...regular(word), ...append(regular(word.slice(0, -1)), trigger)];
		},
	};
}

export function analyze(
	text: string,
	s: SolverScheme,
	lookup: (word: string) => Route[],
	lengths?: Uint8Array,
	live?: Record<string, Route[]>,
) {
	let keys = 0,
		spaces = 0,
		shifts = 0,
		selections = 0,
		removed = 0,
		extra = 0,
		extraShifts = 0,
		literalSpaces = 0,
		characters = 0,
		hanCount = 0;
	const missing = new Set<string>();
	const { routes, derived } = withShortcuts(text, s, lookup);
	const dynamic = new Map<number, number>();
	if (lengths) {
		for (const word of [...derived.keys(), ...Object.keys(live ?? {})]) {
			if (word.length < 2) continue;
			const bucket = prefixBucket(word);
			dynamic.set(bucket, Math.max(dynamic.get(bucket) ?? 0, word.length));
		}
	}
	// Allow an additional tail after a dictionary word or structural shortcut.
	const maxLength = lengths
		? (prefix: string) => {
				const bucket = prefixBucket(prefix);
				return Math.min(
					12,
					1 + Math.max(1, lengths[bucket], dynamic.get(bucket) ?? 0),
				);
			}
		: undefined;
	const tails = new Map(s.tails);
	const lines =
		text.match(
			/[^。！？!?\n]+(?:[。！？!?]+[”’」』】）]*)?|[。！？!?]+[”’」』】）]*|\n/gu,
		) ?? [];
	const sentences = lines.map((line) => {
		const tokens = [];
		let offset = 0;
		const chars = [...line];
		characters += chars.length;
		for (const m of line.matchAll(/\p{Script=Han}+|[^\p{Script=Han}]/gu)) {
			const value = m[0];
			if (!han.test(value)) {
				const key = punctuation[value] ?? value;
				const shift = Number(shifted.test(key) && !/[A-Z]/.test(key));
				const cost = 1 + shift;
				literalSpaces += Number(value === " ");
				extra += cost;
				extraShifts += shift;
				tokens.push({
					word: value,
					start: offset++,
					code:
						key === "\n" ? "↵" : key === " " ? "␣" : key === "\t" ? "⇥" : key,
					keys: 0,
					botKeys: cost,
					konstantinKeys: Number(value !== " "),
					segmentSpace: false,
					segmentKeys: 0,
					rank: 0,
					space: false,
					botSpace: false,
				});
				continue;
			}
			const run = [...value];
			hanCount += run.length;
			const following = chars[offset + run.length];
			const nextKey = punctuation[following] ?? following;
			for (const t of solve(run, routes, {
				strategy: s.strategy,
				maxLength,
				tails,
				initialKeys:
					"abcdefghijklmnopqrstuvwxyz" +
					(["23x23", "23x30"].includes(s.capacity) ? ";/" : ""),
				canConfirm: (code) => !!following && confirms(code, nextKey, s),
			})) {
				if (!t.rank) missing.add(t.word);
				keys += t.keys;
				spaces += Number(t.space);
				shifts += t.shifts;
				selections += Number(t.rank > 1);
				removed += Number(t.released);
				tokens.push({
					...t,
					start: offset + t.start,
					code: t.code + (t.rank > 1 ? snowSelectionReplay(t.rank) : ""),
					segmentSpace: t.space || t.released,
					segmentKeys: t.keys + Number(t.released),
					botSpace: t.space,
					botKeys: t.keys - t.shifts,
					konstantinKeys: t.keys - t.shifts,
				});
			}
			offset += run.length;
		}
		return { text: line, tokens };
	});
	const metric = (n: number, d: number, space: number, shift: number) => ({
		keys: n,
		characters: d,
		mean: d && !missing.size ? n / d : null,
		spaces: space,
		shifts: shift,
	});
	return {
		id: s.schemaId,
		name: s.shortName,
		missing: [...missing],
		selections,
		ours: metric(keys + removed, hanCount, spaces + removed, shifts),
		continuous: metric(keys, hanCount, spaces, shifts),
		xiaozhu: {
			...metric(
				keys - shifts + extra,
				characters,
				spaces,
				extraShifts + (text.match(/——/g)?.length ?? 0),
			),
			removed,
			extra,
		},
		konstantin: {
			...metric(
				keys - shifts + characters - hanCount - literalSpaces,
				characters - literalSpaces,
				spaces,
				0,
			),
			extra: characters - hanCount - literalSpaces,
		},
		sentences,
	};
}
