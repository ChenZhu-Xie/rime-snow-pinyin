import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { rootPath } from "./paths";
import { digest, indexKey } from "./text-bench-index-key";
import type { BenchmarkScheme } from "./benchmark-schemes";

function hash(bytes: Buffer | string) {
	return new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
}

// Choose boundaries from line content so an insertion doesn't shift every later block.
// Boundary sampling only affects performance. Reuse always requires an exact SHA-256 match.
export function* blocks(bytes: Buffer) {
	let start = 0;
	for (
		let end = bytes.indexOf(10);
		end >= 0;
		end = bytes.indexOf(10, end + 1)
	) {
		const n = end + 1 - start;
		if (n < 64 * 1024) continue;
		if (
			n >= 1024 * 1024 ||
			(Bun.hash.crc32(bytes.subarray(end - 20, end)) & 8191) === 0
		) {
			yield bytes.subarray(start, end + 1);
			start = end + 1;
		}
	}
	if (start < bytes.length) yield bytes.subarray(start);
}

type Fixed = ReadonlyMap<string, { word: string }>;
export function encodingOwners(
	s: BenchmarkScheme,
	fixed: Fixed,
	source: string,
) {
	// wordCodes consults the owner of two-key initials. pronunciationCodes also
	// reads the raw 21x21 shortcuts (including sections skipped by readFixed).
	const pairs = [...fixed]
		.filter(([code, x]) => code.length === 2 && [...x.word].length === 2)
		.map(([code, x]) => ["pair:" + code, x.word]);
	if (s.capacity === "21x21" || s.capacity === "23x23") {
		for (const line of source.split(/\r?\n/)) {
			if (/^[bpmfdtnlgkhjqxzcsrywe;/][aviuo]{1,2}\t/.test(line)) {
				const [code, value] = line.split("\t");
				pairs.push(["shortcut:" + code, value.split(" ")[0]]);
			}
		}
	}
	const owners: Record<string, string[]> = {};
	for (const [code, word] of pairs)
		if (/^\p{Script=Han}{1,12}$/u.test(word)) (owners[word] ??= []).push(code);
	return owners;
}

export function encodingVersion(s: BenchmarkScheme, fixed: Fixed) {
	const owners = encodingOwners(
		s,
		fixed,
		readFileSync(rootPath(s.fixedFile), "utf8"),
	);
	const base = indexKey(s, [], (file, schema) =>
		file === s.fixedFile ? "" : digest(file, schema),
	);
	return { base, owners };
}

type Inputs = { base: string; owners: Record<string, string[]> };
function changedOwners(old: Inputs["owners"], next: Inputs["owners"]) {
	const changed = new Set([...Object.keys(old), ...Object.keys(next)]);
	for (const word of changed)
		if (JSON.stringify(old[word]) === JSON.stringify(next[word]))
			changed.delete(word);
	// Only Han dictionary headwords can enter this expression. Large edits use
	// full invalidation rather than building an unbounded regular expression.
	if (!changed.size) return;
	return changed.size > 128
		? /^/
		: new RegExp("^(?:" + [...changed].join("|") + ")\\t", "mu");
}
type Manifest = Inputs & {
	occupied: string[];
	version: string;
	files: Record<string, { digest: string; ids: string[] }>;
};
type Output = Map<string, string[]>;
export function cachedBlocks(
	path: string,
	{ base, owners }: Inputs,
	files: readonly string[],
	occupancy: () => Set<string>,
	encode: (bytes: Buffer, occupied: Set<string>) => Output,
	emit: (key: string, bytes: Buffer) => void,
	progress?: (file: string, hits: number, total: number) => void,
) {
	const db = new Database(path, { create: true, readwrite: true });
	try {
		db.exec(
			"PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY, data TEXT); CREATE TABLE IF NOT EXISTS chunks (id TEXT PRIMARY KEY, payload BLOB, checksum TEXT)",
		);
		db.exec("BEGIN IMMEDIATE");
		const old = db
			.query<{ data: string }, []>("SELECT data FROM metadata WHERE id=1")
			.get();
		const prior: Manifest | undefined = old && JSON.parse(old.data);
		const single = digest(files[0], "");
		const occupied =
			prior?.base === base && prior.files[files[0]]?.digest === single
				? prior.occupied
				: [...occupancy()].sort();
		const occupiedSet = new Set(occupied);
		const version = hash(JSON.stringify([base, occupied]));
		const current: Manifest = {
			base,
			owners,
			occupied,
			version,
			files: {},
		};
		const changed =
			prior?.version === version
				? changedOwners(prior.owners, owners)
				: undefined;
		if (prior?.version !== version) db.exec("DELETE FROM chunks");
		const get = db.query<{ payload: Buffer; checksum: string }, [string]>(
			"SELECT payload,checksum FROM chunks WHERE id=?",
		);
		const put = db.query("INSERT OR REPLACE INTO chunks VALUES(?,?,?)");
		const live = new Set<string>();
		let hits = 0,
			total = 0;
		for (const file of files) {
			const stamp = digest(file, "");
			const previous = prior?.files[file];
			const ids: string[] = [];
			current.files[file] = { digest: stamp, ids };
			let fallback: Map<string, Buffer> | undefined;
			const consume = (id: string, bytes?: Buffer) => {
				const row =
					changed && bytes && changed.test(bytes.toString())
						? null
						: get.get(id);
				let groups: [string, string][];
				if (row && hash(row.payload) === row.checksum) {
					groups = JSON.parse(Bun.zstdDecompressSync(row.payload).toString());
					hits++;
				} else {
					if (!bytes) {
						fallback ??= new Map(
							Array.from(blocks(readFileSync(rootPath(file))), (b) => [
								hash(b),
								b,
							]),
						);
						bytes = fallback.get(id);
					}
					if (!bytes) throw Error("词典编码缓存不完整");
					groups = Array.from(encode(bytes, occupiedSet), ([key, lines]) => [
						key,
						lines.join(""),
					]);
					const payload = Bun.zstdCompressSync(JSON.stringify(groups), {
						level: 1,
					});
					put.run(id, payload, hash(payload));
				}
				for (const [key, value] of groups) emit(key, Buffer.from(value));
				ids.push(id);
				live.add(id);
				total++;
			};
			if (
				!changed &&
				prior?.version === version &&
				previous?.digest === stamp
			) {
				for (const id of previous.ids) consume(id);
			} else {
				const input = readFileSync(rootPath(file));
				if (hash(input) !== stamp) throw Error(file + " 在建库期间变化");
				for (const bytes of blocks(input)) consume(hash(bytes), bytes);
			}
			progress?.(file, hits, total);
		}
		for (const { id } of db
			.query<{ id: string }, []>("SELECT id FROM chunks")
			.all())
			if (!live.has(id)) db.run("DELETE FROM chunks WHERE id=?", [id]);
		db.run("INSERT OR REPLACE INTO metadata VALUES(1,?)", [
			JSON.stringify(current),
		]);
		db.exec("COMMIT");
		return { hits, total };
	} finally {
		db.close(true);
	}
}
