import { Database } from "bun:sqlite";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
} from "node:fs";
import { join } from "node:path";
import {
	dictionaries,
	parseDictionaryLine,
	readFixed,
} from "../generate_full_benchmark_reports";
import {
	wordCodes,
	occupiedSingleCodes,
	addTopCandidate,
	postponedCandidates,
	type BenchmarkDictionaryEntry,
} from "./benchmark-ranking";
import {
	type BenchmarkScheme,
	ALL_BENCHMARK_SCHEMES,
	directOutputCodes,
	isPoppableCode,
	isPoppableFixedCode,
} from "./benchmark-schemes";
import { rootPath } from "./paths";

function* entries(file: string) {
	for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/)) {
		const entry = parseDictionaryLine(line);
		if (entry && /^\p{Script=Han}{1,12}$/u.test(entry.word)) yield entry;
	}
}
const directory = rootPath("output", "text-bench");
export function indexPath(s: BenchmarkScheme) {
	const files = [
		...dictionaries,
		"snow_shenyun_common.yaml",
		"snow_liandao_common.yaml",
		"snow_huandao.schema.yaml",
		"snow_sipin.schema.yaml",
		"snow_qingyun.schema.yaml",
		"snow_lanpin.schema.yaml",
		"snow_landao_chaifen.dict.yaml",
		"snow_bushou.dict.yaml",
		"snow_bihua.dict.yaml",
		"snow_qingyun.dict.yaml",
		"config/shengbi-shortcuts.json",
		"config/shenyun-21x21-mapping.json",
		"config/shenyun-21x26-mapping.json",
		"docs/shenyun-10aaf1dda23f-mapping.json",
		"lua/snow/radical_jiandao.txt",
		"lua/snow/radical_sipin.txt",
		"scripts/data/legacy-schemes/3658e22/schemas/snow_sanpin.schema.yaml",
		"scripts/lib/algebra.ts",
		"scripts/固顶编译器.ts",
		s.fixedFile,
		s.schemaId + ".schema.yaml",
		"scripts/lib/benchmark-ranking.ts",
		"scripts/lib/benchmark-schemes.ts",
		"scripts/lib/text-bench-index.ts",
		"scripts/generate_full_benchmark_reports.ts",
	];
	const stamp = files.map((f) => {
		const st = statSync(rootPath(f));
		return [st.size, st.mtimeMs];
	});
	return join(
		directory,
		s.schemaId + "-" + Bun.hash(JSON.stringify(stamp)).toString(16) + ".sqlite",
	);
}
// Partition by first key. Every prefix that can postpone a candidate is in the same partition.
export async function compileIndex(s: BenchmarkScheme, path = indexPath(s)) {
	mkdirSync(directory, { recursive: true });
	const dir = mkdtempSync(join(directory, "build-"));
	const file = join(dir, "words.sqlite");
	// Let the OS release SQLite handles and the compiler heap before publishing on Windows.
	try {
		const proc = Bun.spawn(
			[process.execPath, import.meta.path, s.schemaId, dir],
			{ stdout: "inherit", stderr: "inherit" },
		);
		if ((await proc.exited) !== 0)
			throw Error(s.shortName + " 离线索引构建失败");
		renameSync(file, path);
	} finally {
		rmSync(dir, {
			recursive: true,
			force: true,
			maxRetries: 5,
			retryDelay: 100,
		});
	}
}

async function build(s: BenchmarkScheme, dir: string) {
	const db = new Database(join(dir, "words.sqlite"), {
		create: true,
		readwrite: true,
	});
	const fixed = readFixed(s.fixedFile);
	const singles = [...entries(dictionaries[0])];
	const occupied = occupiedSingleCodes(s.id, singles);
	try {
		db.exec(
			"PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA temp_store=FILE; CREATE TABLE routes(word TEXT, code TEXT, rank INTEGER, mode TEXT)",
		);
		const insert = db.prepare("INSERT INTO routes VALUES (?, ?, ?, ?)");
		const shards = new Map<
			string,
			ReturnType<ReturnType<typeof Bun.file>["writer"]>
		>();
		function emit(entry: BenchmarkDictionaryEntry) {
			const groups = new Map<string, string>();
			for (const g of wordCodes(s.id, entry, occupied, fixed)) {
				const k = g.code[0];
				if (!k) continue;
				groups.set(
					k,
					(groups.get(k) ?? "") +
						"\t" +
						(isPoppableCode(s.id, g) ? "p" : "s") +
						g.code,
				);
			}
			for (const [k, codes] of groups) {
				let writer = shards.get(k);
				if (!writer) {
					writer = Bun.file(join(dir, String(k.charCodeAt(0)))).writer();
					shards.set(k, writer);
				}
				writer.write(entry.word + "\t" + entry.weight + codes + "\n");
			}
		}
		for (const e of singles) emit(e);
		for (const f of dictionaries.slice(1)) for (const e of entries(f)) emit(e);
		for (const w of shards.values()) await w.end();
		db.transaction(() => {
			for (const [word, code] of directOutputCodes(s.id))
				insert.run(word, code, 1, "i");
			for (const [code, { word }] of fixed)
				insert.run(
					word,
					code,
					1,
					/[A-Z]/.test(code)
						? "i"
						: isPoppableFixedCode(s.id, code)
							? "p"
							: "s",
				);
		})();
		for (const key of shards.keys()) {
			const lines = readFileSync(join(dir, String(key.charCodeAt(0))), "utf8")
				.trimEnd()
				.split("\n");
			const top = new Map<string, { word: string; weight: number }[]>();
			for (const line of lines) {
				const [word, weight, ...codes] = line.split("\t");
				const entry = { word, weight: Number(weight), syllables: [] };
				for (const c of codes) addTopCandidate(top, c.slice(1), entry);
			}
			db.transaction(() => {
				for (const line of lines) {
					const [word, , ...codes] = line.split("\t");
					let best = Infinity;
					const choices = [];
					for (const c of codes.sort((a, b) => a.length - b.length)) {
						const code = c.slice(1);
						if (code.length > best) break;
						if (fixed.get(code)?.word === word) continue;
						const prefixes: string[] = [];
						for (let n = 1; n <= code.length; n++) {
							const p = code.slice(0, n);
							if (
								codes.includes("p" + p) ||
								codes.includes("s" + p) ||
								fixed.get(p)?.word.length === word.length
							)
								prefixes.push(p);
						}
						const rank =
							postponedCandidates(prefixes, top, fixed).indexOf(word) + 1;
						if (!rank || rank > 6) continue;
						const cost = code.length + (code.match(/[A-Z]/g)?.length ?? 0);
						if (rank === 1) best = Math.min(best, cost + 1);
						choices.push({ code, rank, cost, mode: rank === 1 ? c[0] : "i" });
					}
					for (const a of choices)
						if (
							Number.isFinite(best)
								? a.rank === 1 && a.cost <= best
								: a.cost === Math.min(...choices.map((v) => v.cost))
						)
							insert.run(word, a.code, a.rank, a.mode);
				}
			})();
		}
		db.exec("CREATE INDEX by_word ON routes(word)");
		insert.finalize();
	} finally {
		db.close();
	}
}
if (import.meta.main) {
	const s = ALL_BENCHMARK_SCHEMES.find((item) => item.schemaId === Bun.argv[2]);
	if (!s || !Bun.argv[3]) throw Error("请通过 text-bench.ts prepare 构建");
	await build(s, Bun.argv[3]);
}
