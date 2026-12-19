import { generateAbbreviations } from "../固顶替代";
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import {
	ALL_BENCHMARK_SCHEMES,
	suffixOutputCodes,
	supportsStructuralAbbreviations,
	type BenchmarkScheme,
} from "./benchmark-schemes";
import { snowSelectionReplay } from "./benchmark-selection";
import { renderBenchmarkReplays } from "./benchmark-replay";
import { compileIndex, indexPath } from "./text-bench-index";

export const schemes = ALL_BENCHMARK_SCHEMES.map((s) => ({
	id: s.schemaId,
	name: s.shortName,
}));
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
export function confirms(code: string, key: string, qingyun: boolean) {
	if (!key || !/[!-/:-@\x5b-\x60{-~]/.test(key)) return false;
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
	keys: number;
	shifts: number;
	start: number;
};
type Path = {
	missing: number;
	selections: number;
	keys: number;
	count: number;
	step?: Step;
	next?: Path;
};
const empty: Path = { missing: 0, selections: 0, keys: 0, count: 0 };
function better(a: Path, b: Path) {
	return (
		(a.missing - b.missing ||
			a.selections - b.selections ||
			a.keys - b.keys ||
			a.count - b.count) < 0
	);
}
// A preceding code may pop only before a letter. Keep both successor classes.
export function solve(chars: string[], lookup: (word: string) => Route[]) {
	const suffix: Path[][] = [];
	suffix[chars.length] = [empty];
	for (let i = chars.length - 1; i >= 0; i--) {
		const best = new Map<boolean, Path>();
		let word = "";
		for (let j = i; j < Math.min(chars.length, i + 12); j++) {
			word += chars[j];
			const routes = lookup(word);
			if (!routes.length && j > i) continue;
			for (const r of routes.length
				? routes
				: [{ code: "□", mode: "i", rank: 0 }]) {
				const shifts = r.code.match(/[A-Z]/g)?.length ?? 0;
				const letter = /^[a-z]/.test(r.code);
				for (const next of suffix[j + 1]) {
					const space =
						r.mode !== "i" &&
						!(r.mode === "p" && /^[a-z]/.test(next.step?.code ?? ""));
					const keys = r.rank
						? r.code.length + shifts + Number(r.rank > 1) + Number(space)
						: 0;
					const path = {
						missing: next.missing + Number(!r.rank),
						selections: next.selections + Number(r.rank > 1),
						keys: next.keys + keys,
						count: next.count + 1,
						next,
						step: {
							word,
							code: r.code,
							rank: r.rank,
							space,
							shifts,
							keys,
							start: i,
						},
					};
					const prev = best.get(letter);
					if (!prev || better(path, prev)) best.set(letter, path);
				}
			}
		}
		suffix[i] = [...best.values()];
	}
	let p = suffix[0].reduce((a, b) => (better(b, a) ? b : a));
	const steps: Step[] = [];
	while (p.step) {
		steps.push(p.step);
		p = p.next!;
	}
	return steps;
}
const dbs = new Map<string, Database>();
async function open(s: BenchmarkScheme) {
	const path = indexPath(s);
	if (!existsSync(path)) {
		console.error("首次建立离线索引 · " + s.shortName);
		await compileIndex(s, path);
	}
	let db = dbs.get(path);
	if (!db) {
		db = new Database(path, { readonly: true });
		db.exec("PRAGMA mmap_size=268435456");
		dbs.set(path, db);
	}
	return db;
}
export function resolveSchemes(names: string[]) {
	if (!Array.isArray(names) || !names.length) throw Error("至少选择一个方案");
	return [
		...new Set(
			names.map((name) => {
				const scheme = ALL_BENCHMARK_SCHEMES.find(
					(s) =>
						s.schemaId === name ||
						s.shortName === name ||
						s.shortName.slice(2) === name,
				);
				if (!scheme) throw Error("未知方案 " + String(name).slice(0, 50));
				return scheme;
			}),
		),
	];
}

// Add only abbreviations that occur in this text. A tail may follow an abbreviation.
function withShortcuts(
	text: string,
	s: BenchmarkScheme,
	lookup: (word: string) => Route[],
) {
	const derived = new Map<string, Route[]>();
	const structural = supportsStructuralAbbreviations(s.id);
	const bases = new Set<string>();
	for (const match of text.matchAll(/\p{Script=Han}+/gu)) {
		const chars = [...match[0]];
		for (let i = 0; i < chars.length - 1; i++) {
			bases.add(chars[i]);
			if (!structural) continue;
			for (let n = 2; n <= 3 && i + n <= chars.length; n++) {
				bases.add(chars.slice(i, i + n).join(""));
				if (chars[i + 1] === "个")
					bases.add(chars[i] + chars.slice(i + 2, i + n + 1).join(""));
			}
			bases.add(chars[i + 1]);
		}
	}
	// Set membership avoids searching the full text for every generated form.
	const targets = new Set<string>();
	for (const match of text.matchAll(/\p{Script=Han}+/gu)) {
		const chars = [...match[0]];
		for (let i = 0; i < chars.length; i++) {
			let word = chars[i];
			for (
				let j = i + 1;
				j < Math.min(chars.length, i + (structural ? 8 : 2));
				j++
			) {
				word += chars[j];
				targets.add(word);
			}
		}
	}
	function append(routes: Route[], trigger: string): Route[] {
		return routes
			.filter((r) => r.rank === 1)
			.map((r) => ({
				code: r.code + trigger,
				rank: 1,
				mode: trigger === "[" && s.capacity.startsWith("21x2") ? "p" : "i",
			}));
	}
	for (const base of bases) {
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
	const tails = new Map(suffixOutputCodes(s.id));
	function regular(word: string) {
		const extra = derived.get(word);
		return extra ? [...lookup(word), ...extra] : lookup(word);
	}
	return (word: string) => {
		const trigger = tails.get(word.slice(-1));
		if (!trigger || word.length === 1) return regular(word);
		return [...regular(word), ...append(regular(word.slice(0, -1)), trigger)];
	};
}

export function analyze(
	text: string,
	s: BenchmarkScheme,
	lookup: (word: string) => Route[],
) {
	let keys = 0,
		spaces = 0,
		shifts = 0,
		selections = 0,
		removed = 0,
		extra = 0,
		extraShifts = 0,
		characters = 0,
		hanCount = 0;
	const missing = new Set<string>();
	const routes = withShortcuts(text, s, lookup);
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
				const shift = Number(shifted.test(key));
				const cost = Number(value !== "\n") + shift;
				extra += cost;
				extraShifts += shift;
				tokens.push({
					word: value,
					start: offset++,
					code:
						key === "\n" ? "↵" : key === " " ? "␣" : key === "\t" ? "⇥" : key,
					keys: 0,
					botKeys: cost,
					rank: 0,
					space: false,
					botSpace: false,
				});
				continue;
			}
			const run = [...value];
			hanCount += run.length;
			for (const t of solve(run, routes)) {
				const following = chars[offset + t.start + [...t.word].length];
				const drop =
					t.space &&
					!!following &&
					!han.test(following) &&
					confirms(
						t.code,
						punctuation[following] ?? following,
						s.id === "qingyun",
					);
				if (!t.rank) missing.add(t.word);
				keys += t.keys;
				spaces += Number(t.space);
				shifts += t.shifts;
				selections += Number(t.rank > 1);
				removed += Number(drop);
				tokens.push({
					...t,
					start: offset + t.start,
					code: t.code + (t.rank > 1 ? snowSelectionReplay(t.rank) : ""),
					botSpace: t.space && !drop,
					botKeys: t.keys - Number(drop),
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
		ours: metric(keys, hanCount, spaces, shifts),
		xiaozhu: {
			...metric(
				keys - removed + extra,
				characters,
				spaces - removed,
				shifts + extraShifts,
			),
			removed,
			extra,
		},
		sentences,
	};
}
export async function benchmark(
	text: string,
	names: string[],
	summary = false,
) {
	if (typeof text !== "string" || !han.test(text) || text.length > 100000)
		throw Error("请输入含汉字的赛文，最多 100000 个 UTF-16 单元");
	text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
	const results: ReturnType<typeof analyze>[] = [];
	for (const s of resolveSchemes(names)) {
		const db = await open(s);
		const query = db.query<Route, [string]>(
			"SELECT code,rank,mode FROM routes WHERE word=?",
		);
		const cache = new Map<string, Route[]>();
		results.push(
			db.transaction(() =>
				analyze(text, s, (word) => {
					const prior = cache.get(word);
					if (prior) return prior;
					const rows = query.all(word);
					if (rows.length || word.length <= 2) cache.set(word, rows);
					return rows;
				}),
			)(),
		);
	}
	const scores = results.map(({ sentences, ...score }) => score);
	const aligned = (bot: boolean) =>
		results[0].sentences
			.map(({ text }, i) =>
				text === "\n"
					? ""
					: renderBenchmarkReplays(
							text,
							results.map((r) => ({
								name: r.name,
								replay: r.sentences[i].tokens.map((t) => [
									t.start,
									t.code + ((bot ? t.botSpace : t.space) ? "_" : ""),
								]),
							})),
						),
			)
			.join("\n\n");
	return {
		model: "离线静态候选 · 优先无选重 · 小竹估算",
		scores,
		...(summary
			? {}
			: { results, ours: aligned(false), xiaozhu: aligned(true) }),
	};
}
