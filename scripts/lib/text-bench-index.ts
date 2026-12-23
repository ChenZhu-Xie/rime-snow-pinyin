import { cachedBlocks, encodingVersion } from "./text-bench-blocks";
import { indexKey } from "./text-bench-index-key";
import { openRoutes } from "./text-bench-routes";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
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
} from "./benchmark-ranking";
import {
	type BenchmarkScheme,
	ALL_BENCHMARK_SCHEMES,
	directOutputCodes,
	isPoppableCode,
	isPoppableFixedCode,
} from "./benchmark-schemes";
import { rootPath } from "./paths";

function* entries(bytes: Buffer) {
	for (const line of bytes.toString().split(/\r?\n/)) {
		const entry = parseDictionaryLine(line);
		if (entry && /^\p{Script=Han}{1,12}$/u.test(entry.word)) yield entry;
	}
}

const directory = rootPath("output", "text-bench");
export function indexPath(s: BenchmarkScheme) {
	return join(
		directory,
		s.schemaId + "-" + indexKey(s, dictionaries) + ".sqlite",
	);
}
// A shard's input includes all its competitors, in their original order.
export function shardKey(
	key: string,
	raw: Buffer,
	fixed: ReadonlyMap<string, { word: string }>,
	ranking: string,
) {
	const owners = [...fixed]
		.filter(([code]) => code.startsWith(key))
		.map(([code, { word }]) => [code, word]);
	return new Bun.CryptoHasher("sha256")
		.update(JSON.stringify([key, ranking, owners]))
		.update(raw)
		.digest("hex");
}
// Partition by first key. Every prefix that can postpone a candidate is in the same partition.
export async function compileIndex(
	s: BenchmarkScheme,
	path = indexPath(s),
	progress?: (detail: string) => void,
) {
	mkdirSync(directory, { recursive: true });
	const dir = mkdtempSync(join(directory, "build-"));
	const file = join(dir, "words.sqlite");
	// Let the OS release SQLite handles and the compiler heap before publishing on Windows.
	try {
		const proc = Bun.spawn(
			[process.execPath, import.meta.path, s.schemaId, dir],
			{
				stdout: "inherit",
				stderr: "inherit",
				ipc(message: unknown) {
					if (typeof message === "string") progress?.(message);
				},
			},
		);
		if ((await proc.exited) !== 0)
			throw Error(s.shortName + " 离线索引构建失败");
		if (indexPath(s) !== path)
			throw Error(s.shortName + " 建库期间输入变化，请重启服务后重试");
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
	const fixed = readFixed(s.fixedFile);
	const ranking = new Bun.CryptoHasher("sha256")
		.update(readFileSync(import.meta.path))
		.update(readFileSync(rootPath("scripts/lib/benchmark-ranking.ts")))
		.digest("hex");
	const shards = new Map<
		string,
		ReturnType<ReturnType<typeof Bun.file>["writer"]>
	>();
	const stats = cachedBlocks(
		join(directory, s.schemaId + ".codes.sqlite"),
		encodingVersion(s, fixed),
		dictionaries,
		() =>
			occupiedSingleCodes(s.id, [
				...entries(readFileSync(rootPath(dictionaries[0]))),
			]),
		(bytes, occupied) => {
			const result = new Map<string, string[]>();
			for (const entry of entries(bytes)) {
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
					let lines = result.get(k);
					if (!lines) result.set(k, (lines = []));
					lines.push(entry.word + "\t" + entry.weight + codes + "\n");
				}
			}
			return result;
		},
		(k, data) => {
			let writer = shards.get(k);
			if (!writer) {
				writer = Bun.file(join(dir, String(k.charCodeAt(0)))).writer();
				shards.set(k, writer);
			}
			writer.write(data);
		},
		(file, hits, total) =>
			process.send?.(file + " · 已复用编码块 " + hits + "/" + total),
	);
	console.error(
		s.shortName + " 已复用编码块 " + stats.hits + "/" + stats.total,
	);
	for (const w of shards.values()) await w.end();
	const rawFor = (key: string) =>
		readFileSync(join(dir, String(key.charCodeAt(0))));
	const digests = [
		"fixed",
		...[...shards.keys()].map((key) =>
			shardKey(key, rawFor(key), fixed, ranking),
		),
	];
	const routes = openRoutes(
		join(dir, "words.sqlite"),
		directory,
		s.schemaId,
		digests,
	);
	try {
		routes.write(0, (insert) => {
			for (const [word, code] of directOutputCodes(s.id))
				insert(word, code, 1, "i");
			for (const [code, { word }] of fixed)
				insert(
					word,
					code,
					1,
					/[A-Z]/.test(code)
						? "i"
						: isPoppableFixedCode(s.id, code)
							? "p"
							: "s",
				);
		});
		let completed = 0,
			reused = 0;
		for (const key of shards.keys()) {
			completed++;
			process.send?.(
				"首键分组 " +
					completed +
					"/" +
					shards.size +
					" · 已复用 " +
					reused +
					" 组",
			);
			if (
				!routes.write(completed, (insert) => {
					const raw = rawFor(key);
					const lines = raw.toString().trimEnd().split("\n");
					const top = new Map<string, { word: string; weight: number }[]>();
					for (const line of lines) {
						const [word, weight, ...codes] = line.split("\t");
						const entry = { word, weight: Number(weight), syllables: [] };
						for (const c of codes) addTopCandidate(top, c.slice(1), entry);
					}

					for (const [position, line] of lines.entries()) {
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
								insert(word, a.code, a.rank, a.mode, position);
					}
				})
			)
				reused++;
		}
		const label = routes.incremental ? "沿用按词索引" : "建立按词索引";
		process.send?.(label + " · 复用 " + reused + "/" + shards.size + " 组");
		const writes = routes.finish();
		console.error(
			s.shortName +
				" 已复用 " +
				reused +
				"/" +
				shards.size +
				" 个首键分组 · " +
				label +
				" · 更新 " +
				writes +
				" 行",
		);
	} finally {
		routes.close();
	}
}
if (import.meta.main) {
	const s = ALL_BENCHMARK_SCHEMES.find((item) => item.schemaId === Bun.argv[2]);
	if (!s || !Bun.argv[3]) throw Error("请通过 text-bench.ts prepare 构建");
	await build(s, Bun.argv[3]);
}
