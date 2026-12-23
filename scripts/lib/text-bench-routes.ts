import { Database } from "bun:sqlite";
import { constants, copyFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Slot zero holds direct output and fixed codes. Keep later groups in emission
// order even if an earlier group changes length. SQLite stores no rows for gaps.
const stride = 2 ** 27;
const columns = "(word TEXT,code TEXT,rank INTEGER,mode TEXT)";
const createIndex = "CREATE INDEX by_word ON routes(word)";
type Range = { slot: number; digest: string; span: number };

function previous(
	directory: string,
	schema: string,
	digests: readonly string[],
) {
	const files = readdirSync(directory)
		.filter(
			(name) =>
				name.startsWith(schema + "-") &&
				/^[a-f0-9]{32}\.sqlite$/.test(name.slice(schema.length + 1)),
		)
		.map((name) => join(directory, name))
		.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
	for (const file of files) {
		try {
			const db = new Database(file, { readonly: true });
			try {
				if (
					!db
						.query(
							"SELECT 1 FROM sqlite_master WHERE type='index' AND name='by_word' AND tbl_name='routes'",
						)
						.get()
				)
					continue;
				const rows = db
					.query<Range, []>("SELECT slot,digest,span FROM shards ORDER BY slot")
					.all();
				if (
					!rows.length ||
					rows.some((r, i) => r.slot !== i || r.span < 0 || r.span > stride)
				)
					continue;
				// For widespread changes bulk indexing is cheaper than maintaining the tree.
				const matches = rows.filter(
					(r, i) => i > 0 && r.digest === digests[i],
				).length;
				if (matches > Math.max(rows.length - 1, digests.length - 1) / 2)
					return { file, rows };
			} finally {
				db.close();
			}
		} catch {
			continue;
		}
	}
}

type Insert = (
	word: string,
	code: string,
	rank: number,
	mode: string,
	position?: number,
) => void;
export function openRoutes(
	path: string,
	directory: string,
	schema: string,
	digests: readonly string[],
) {
	const prior = previous(directory, schema, digests);
	// Only published, closed, journal-free snapshots are eligible. On filesystems
	// without reflinks the OS can fall back to a normal copy. Never use hard links.
	if (prior)
		copyFileSync(
			prior.file,
			path,
			constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL,
		);
	const db = new Database(path, { create: true, readwrite: true });
	try {
		db.exec(
			"PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA temp_store=MEMORY",
		);
		let writes = 0;
		if (!prior)
			db.exec(
				"CREATE TABLE routes" +
					columns +
					"; CREATE TABLE shards(slot INTEGER PRIMARY KEY,digest TEXT,span INTEGER)",
			);
		else {
			db.exec("CREATE TEMP TABLE pending" + columns);
			if (prior.rows.length > digests.length) {
				writes += db.run("DELETE FROM routes WHERE rowid>?", [
					digests.length * stride,
				]).changes;
				db.run("DELETE FROM shards WHERE slot>=?", [digests.length]);
			}
		}
		const put = db.query(
			"INSERT INTO " +
				(prior ? "pending" : "routes") +
				"(rowid,word,code,rank,mode) VALUES(?,?,?,?,?)",
		);
		let next = 0;
		function write(slot: number, produce: (insert: Insert) => void) {
			if (slot !== next++ || slot >= digests.length)
				throw Error("索引分组顺序异常");
			const old = prior?.rows[slot];
			if (slot > 0 && old?.digest === digests[slot]) return false;
			const start = slot * stride;
			let size = 0,
				span = 0;
			db.exec("BEGIN");
			produce((word, code, rank, mode, position) => {
				// Leave room for alternate codes. Overflow spills forward without dropping routes.
				span = Math.max(
					span + 1,
					position === undefined ? 0 : position * 16 + 1,
				);
				size++;
				if (span > stride) throw Error("首键分组超出索引容量");
				put.run(start + span, word, code, rank, mode);
			});
			if (prior) {
				// Comparing the same slot position avoids touching the persistent B-tree
				// when reranking a group only changes the inputs, not its output.
				writes += db.run(
					"INSERT INTO routes(rowid,word,code,rank,mode) SELECT rowid,word,code,rank,mode FROM pending WHERE true ON CONFLICT(rowid) DO UPDATE SET word=excluded.word,code=excluded.code,rank=excluded.rank,mode=excluded.mode WHERE (routes.word,routes.code,routes.rank,routes.mode) IS NOT (excluded.word,excluded.code,excluded.rank,excluded.mode)",
				).changes;
				if (old)
					writes += db.run(
						"DELETE FROM routes WHERE rowid>? AND rowid<=? AND rowid NOT IN (SELECT rowid FROM pending)",
						[start, start + old.span],
					).changes;
				db.exec("DELETE FROM pending");
			} else writes += size;
			db.run("INSERT OR REPLACE INTO shards VALUES(?,?,?)", [
				slot,
				digests[slot],
				span,
			]);
			db.exec("COMMIT");
			return true;
		}
		return {
			write,
			incremental: !!prior,
			close: () => db.close(true),
			finish() {
				if (next !== digests.length) throw Error("索引分组不完整");
				if (!prior) {
					db.exec("PRAGMA temp_store=FILE");
					db.exec(createIndex);
				}
				return writes;
			},
		};
	} catch (error) {
		db.close();
		throw error;
	}
}
