import { Database } from "bun:sqlite";
import { join } from "node:path";
import type { RimeCandidateOracle } from "./rime-candidate-oracle";
import { auditWords, type Requests } from "./text-bench-audit";

// Only the read-only race evaluator uses this cache. Formal corpus replay and
// the exhaustive probe collector must continue to observe their own sessions.
export function residentAudit(
	oracle: Pick<
		RimeCandidateOracle,
		"observe" | "committedText" | "boundaryMatches" | "cacheDirectory"
	>,
	schema: string,
	options: Record<string, boolean>,
) {
	const scope = JSON.stringify([schema, Object.entries(options).sort()]);
	const db = new Database(
		join(oracle.cacheDirectory(), "race-boundaries-v1.sqlite"),
		{ create: true },
	);
	db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS boundaries(scope TEXT,code TEXT,successor TEXT,word TEXT,matched INTEGER NOT NULL CHECK(matched IN (0,1)),PRIMARY KEY(scope,code,successor,word)) WITHOUT ROWID`);
	const find = db.query<{ matched: number }, [string, string, string, string]>(
		"SELECT matched FROM boundaries WHERE scope=? AND code=? AND successor=? AND word=?",
	);
	const insert = db.query(
		"INSERT OR REPLACE INTO boundaries VALUES(?,?,?,?,?)",
	);
	function save(rows: [string, string, string, number][]) {
		db.exec("BEGIN");
		try {
			for (const row of rows) insert.run(scope, ...row);
			db.exec("COMMIT");
		} catch (error) {
			db.exec("ROLLBACK");
			throw error;
		}
	}
	return {
		close() {
			find.finalize();
			insert.finalize();
			db.close(true);
		},
		query(requests: Requests) {
			const rows: [string, string, string, number][] = [];
			let checked = false;
			const result = auditWords(
				requests,
				{
					observe: (code) => oracle.observe(code),
					committedText: (code) => oracle.committedText(code),
					boundaryMatches(code, key, word) {
						const hit = find.get(scope, code, key, word);
						if (hit && checked) return !!hit.matched;
						const matched = oracle.boundaryMatches(code, key, word);
						if (hit) {
							if (matched !== !!hit.matched) {
								db.run("DELETE FROM boundaries WHERE scope=?", [scope]);
								throw Error(
									"顶屏缓存与实查不符，已清空该方案的顶屏记录，请重新核验",
								);
							}
							checked = true;
						} else rows.push([code, key, word, Number(matched)]);
						return matched;
					},
				},
				true,
			);
			if (rows.length) save(rows);
			return result.evidence;
		},
	};
}
