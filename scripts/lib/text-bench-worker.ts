import { readRoutes, routeLookup } from "./text-bench-routes";
import { packSentences } from "./text-bench-transfer";
import { observedRoutes } from "./text-bench-evidence";
import type { Database } from "bun:sqlite";
import { analyze, type Route } from "./text-bench-solver";
import { planWords, type Evidence } from "./text-bench-audit";
import { possibleWord } from "./text-bench-lexicon";

// Keep one connection per worker. The OS shares mapped pages across threads.
let db: Database | undefined;
let current: string | undefined;
let query: (word: string) => Route[];
const cache = new Map<string, Route[]>();
const empty: Route[] = [];
self.onmessage = ({
	data: {
		text,
		s,
		path,
		summary,
		core,
		limit,
		live,
		bits,
		lengths,
		checked,
		stale,
	},
}) => {
	try {
		process.env.SNOW_BENCH_CORE = core;
		if (!db || path !== current) {
			db?.close();
			cache.clear();
			db = undefined;
			db = readRoutes(path);
			db.exec("PRAGMA mmap_size=268435456");
			query = routeLookup<Route>(db);
			current = path;
		}
		const evidence: Evidence = {};
		const lookup = (word: string) => {
			const observed = stale
				? undefined
				: (live?.[word] ?? observedRoutes(s.schemaId, word));
			if (observed) {
				evidence[word] = observed;
				return observed;
			}
			const prior = cache.get(word);
			if (prior) return prior;
			if (bits && !possibleWord(bits, word)) return empty;
			const rows = query(word);
			if (rows.length || word.length <= 2) {
				if (cache.size >= 65536) cache.clear();
				cache.set(word, rows);
			}
			return rows;
		};
		const result = db.transaction(() =>
			analyze(text, s, lookup, lengths, live),
		)();
		const { requests, eligible } =
			limit || checked?.length
				? planWords(
						result.sentences.flatMap((x) => x.tokens),
						limit,
						lookup,
						new Set<string>(checked),
					)
				: { requests: {}, eligible: 0 };
		const words = Object.keys(evidence).filter((word) => [...word].length > 1);
		const cached = words.filter((word) => live?.[word]).length;
		Object.assign(result, {
			audit: {
				words: words.length,
				live: 0,
				eligible,
				cached,
				frozen: words.length - cached,
				fresh: 0,
			},
		});
		// The parent discards provisional paths and solves again after verification.
		if (summary || Object.keys(requests).length) result.sentences = [];
		else if (Object.keys(evidence).length) Object.assign(result, { evidence });
		if (text.length >= 2048 && result.sentences.length) {
			const packed = packSentences(result.sentences);
			result.sentences = [];
			self.postMessage({ result, requests, packed }, [packed.data.buffer]);
		} else self.postMessage({ result, requests });
	} catch (e) {
		self.postMessage({ error: e instanceof Error ? e.message : "评测失败" });
	}
};
