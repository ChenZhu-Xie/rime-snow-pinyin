import { observedRoutes } from "./text-bench-evidence";
import { Database } from "bun:sqlite";
import { analyze, type Route } from "./text-bench-solver";
import { planWords, type Evidence } from "./text-bench-audit";

// Keep one connection per worker. The OS shares mapped pages across threads.
let db: Database | undefined;
let current: string | undefined;
self.onmessage = ({ data: { text, s, path, summary, core, limit, live } }) => {
	try {
		process.env.SNOW_BENCH_CORE = core;
		if (!db || path !== current) {
			db?.close();
			db = undefined;
			db = new Database(path, { readonly: true });
			db.exec("PRAGMA mmap_size=268435456");
			current = path;
		}
		const query = db.query<Route, [string]>(
			"SELECT code,rank,mode FROM routes WHERE word=?",
		);
		const cache = new Map<string, Route[]>();
		const evidence: Evidence = {};
		const lookup = (word: string) => {
			const prior = cache.get(word);
			if (prior) return prior;
			const observed = live?.[word] ?? observedRoutes(s.schemaId, word);
			if (observed) evidence[word] = observed;
			const rows = observed ?? query.all(word);
			if (rows.length || word.length <= 2) cache.set(word, rows);
			return rows;
		};
		const result = db.transaction(() => analyze(text, s, lookup))();
		const { requests, eligible } = limit
			? planWords(
					result.sentences.flatMap((x) => x.tokens),
					limit,
					lookup,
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
		if (summary) result.sentences = [];
		else if (Object.keys(evidence).length) Object.assign(result, { evidence });
		self.postMessage({ result, requests });
	} catch (e) {
		self.postMessage({ error: e instanceof Error ? e.message : "评测失败" });
	}
};
