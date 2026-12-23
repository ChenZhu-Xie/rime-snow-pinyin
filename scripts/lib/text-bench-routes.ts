import { Database } from "bun:sqlite";
import {
	constants,
	copyFileSync,
	existsSync,
	readdirSync,
	statSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

// Slot zero holds direct output and fixed codes. Keep later groups in emission
// order even if an earlier group changes length. SQLite stores no rows for gaps.
const stride = 2 ** 27;
const columns = "(word TEXT,code TEXT,rank INTEGER,mode TEXT)";
const createIndex = "CREATE INDEX by_word ON routes(word)";
type Range = { slot: number; digest: string; span: number };

// A snapshot is either self-contained, or contains one flat patch against
// a self-contained snapshot in the same directory. NULL words mask removed rows.
function basePath(db: Database, path: string) {
	if (
		!db
			.query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='origin'")
			.get()
	)
		return;
	const name = db
		.query<{ file: string }, []>("SELECT file FROM origin")
		.get()?.file;
	const prefix = basename(path).split("-")[0] + "-";
	if (
		!name?.startsWith(prefix) ||
		!/^[a-f0-9]{32}\.sqlite$/.test(name.slice(prefix.length))
	)
		throw Error("索引基库名称无效");
	const base = join(dirname(path), name);
	if (base === path || !existsSync(base)) throw Error("缺少索引基库 " + name);
	const root = new Database(base, { readonly: true });
	try {
		if (root.query("SELECT 1 FROM sqlite_master WHERE name='origin'").get())
			throw Error("不可串联差异库");
	} finally {
		root.close();
	}
	return base;
}

const dependencies = new Map<string, string | undefined>();
export function routesReady(path: string) {
	if (!existsSync(path)) {
		dependencies.delete(path);
		return false;
	}
	if (!dependencies.has(path)) {
		const db = new Database(path, { readonly: true });
		try {
			dependencies.set(path, basePath(db, path));
		} catch {
			return false;
		} finally {
			db.close();
		}
	}
	const base = dependencies.get(path);
	if (base && !existsSync(base)) {
		dependencies.delete(path);
		return false;
	}
	return true;
}

export function readRoutes(path: string) {
	const db = new Database(path, { readonly: true });
	try {
		const base = basePath(db, path);
		if (base) {
			db.run("ATTACH DATABASE ? AS baseline", [base]);
			db.exec("PRAGMA baseline.mmap_size=268435456");
			db.exec(`CREATE TEMP VIEW routes AS
 SELECT rowid AS rowid,word,code,rank,mode FROM main.routes WHERE word IS NOT NULL
 UNION ALL
 SELECT b.rowid,b.word,b.code,b.rank,b.mode FROM baseline.routes b
 WHERE NOT EXISTS (SELECT 1 FROM main.routes d WHERE d.rowid=b.rowid)`);
		}
		return db;
	} catch (error) {
		db.close();
		throw error;
	}
}

// Small patches normally touch very few words. Keep unchanged lookups on the
// original one-index query, including when a row was deleted or renamed.
export function routeLookup<T>(db: Database) {
	const select = (source: string) =>
		db.query<T, [string]>(
			"SELECT code,rank,mode FROM " + source + " WHERE word=? ORDER BY rowid",
		);
	const all = select("routes");
	if (
		!db.query("SELECT 1 FROM sqlite_temp_master WHERE name='routes'").get() ||
		db.query("SELECT 1 FROM main.routes LIMIT 1 OFFSET 4096").get()
	)
		return (word: string) => all.all(word);
	const changed = new Set<string>();
	for (const row of db
		.query<{ word: string | null; before: string | null }, []>(
			"SELECT d.word,b.word AS before FROM main.routes d LEFT JOIN baseline.routes b ON d.rowid=b.rowid",
		)
		.all()) {
		if (row.word) changed.add(row.word);
		if (row.before) changed.add(row.before);
	}
	const base = select("baseline.routes");
	return (word: string) => (changed.has(word) ? all : base).all(word);
}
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
				if (matches > Math.max(rows.length - 1, digests.length - 1) / 2) {
					const base = basePath(db, file);
					if (
						base &&
						statSync(file).size > Math.max(1024 * 1024, statSync(base).size / 4)
					)
						return;
					return { file, rows, base: base ?? file, delta: !!base };
				}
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
	// Carry forward only a small patch. All generations share one immutable base.
	if (prior?.delta) copyFileSync(prior.file, path, constants.COPYFILE_EXCL);
	const db = new Database(path, { create: true, readwrite: true });
	try {
		db.exec(
			"PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA temp_store=MEMORY",
		);
		let writes = 0;
		if (!prior?.delta)
			db.exec(
				"CREATE TABLE routes" +
					columns +
					"; CREATE TABLE shards(slot INTEGER PRIMARY KEY,digest TEXT,span INTEGER)",
			);
		if (prior) {
			db.run("ATTACH DATABASE ? AS baseline", [prior.base]);
			if (!prior.delta) {
				db.exec(
					createIndex +
						"; CREATE TABLE origin(file TEXT); INSERT INTO shards SELECT * FROM baseline.shards",
				);
				db.run("INSERT INTO origin VALUES(?)", [basename(prior.base)]);
			}
			db.exec(
				"CREATE TEMP TABLE pending" +
					columns +
					"; CREATE TEMP TABLE patch" +
					columns,
			);

			if (prior.rows.length > digests.length) {
				db.run("DELETE FROM routes WHERE rowid>?", [digests.length * stride]);
				writes += db.run(
					"INSERT INTO routes(rowid) SELECT rowid FROM baseline.routes WHERE rowid>?",
					[digests.length * stride],
				).changes;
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
				// Recompute this range relative to the original base, including deletions.
				db.exec(
					"INSERT INTO patch(rowid,word,code,rank,mode) SELECT p.rowid,p.word,p.code,p.rank,p.mode FROM pending p LEFT JOIN baseline.routes b ON b.rowid=p.rowid WHERE (p.word,p.code,p.rank,p.mode) IS NOT (b.word,b.code,b.rank,b.mode)",
				);
				db.run(
					"INSERT INTO patch(rowid) SELECT rowid FROM baseline.routes WHERE rowid>? AND rowid<=? AND rowid NOT IN (SELECT rowid FROM pending)",
					[start, start + stride],
				);
				writes += db.run(
					"INSERT INTO routes(rowid,word,code,rank,mode) SELECT rowid,word,code,rank,mode FROM patch WHERE true ON CONFLICT(rowid) DO UPDATE SET word=excluded.word,code=excluded.code,rank=excluded.rank,mode=excluded.mode WHERE (routes.word,routes.code,routes.rank,routes.mode) IS NOT (excluded.word,excluded.code,excluded.rank,excluded.mode)",
				).changes;
				writes += db.run(
					"DELETE FROM routes WHERE rowid>? AND rowid<=? AND rowid NOT IN (SELECT rowid FROM patch)",
					[start, start + stride],
				).changes;
				db.exec("DELETE FROM pending; DELETE FROM patch");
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
