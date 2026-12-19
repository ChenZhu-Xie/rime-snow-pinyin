import { observedRoutes } from "./text-bench-evidence";
import { Database } from "bun:sqlite";
import { analyze, type Route } from "./text-bench-solver";

// Keep one connection per worker. The OS shares mapped pages across threads.
let db: Database | undefined;
let current: string | undefined;
self.onmessage = ({ data: { text, s, path, summary, core } }) => {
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
		const result = db.transaction(() =>
			analyze(text, s, (word) => {
				const prior = cache.get(word);
				if (prior) return prior;
				const rows = observedRoutes(s.schemaId, word) ?? query.all(word);
				if (rows.length || word.length <= 2) cache.set(word, rows);
				return rows;
			}),
		)();
		if (summary) result.sentences = [];
		else {
			const evidence: Record<string, Route[]> = {};
			for (const sentence of result.sentences)
				for (const token of sentence.tokens) {
					if (token.word.length > 2 || evidence[token.word]) continue;
					const observed = observedRoutes(s.schemaId, token.word);
					if (observed) evidence[token.word] = observed;
				}
			if (Object.keys(evidence).length) Object.assign(result, { evidence });
		}
		self.postMessage({ result });
	} catch (e) {
		self.postMessage({ error: e instanceof Error ? e.message : "评测失败" });
	}
};
