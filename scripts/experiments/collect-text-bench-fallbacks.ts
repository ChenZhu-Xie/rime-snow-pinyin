// Collect actual page/slot evidence for offline holes. Use one isolated deployment per invocation.
import { benchmarkCharacters } from "../lib/benchmark-characters";
import { readRoutes } from "../lib/text-bench-routes";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "../lib/paths";
import {
	ALL_BENCHMARK_SCHEMES,
	productionCharacterCodes,
	qingyunReadingCodes,
} from "../lib/benchmark-schemes";
import { indexPath } from "../lib/text-bench-index";
import { RimeCandidateOracle } from "../lib/rime-candidate-oracle";
import { allocationOptions } from "../lib/single-allocation-trial";
if (Bun.argv[2] === "--merge") {
	const lines = [
		"# schema_id  汉字  编码  候选序号（每页六项）  上屏方式 i 立即 / p 可顶 / s 确认",
	];
	for (const { schemaId: id } of ALL_BENCHMARK_SCHEMES) {
		const rows = readFileSync(
			rootPath("output/text-bench", id + ".tsv"),
			"utf8",
		)
			.trim()
			.split(/\r?\n/);
		const groups = new Map<string, string[]>();
		for (const line of rows) {
			if (!line) continue;
			const [schema, word] = line.split("\t");
			if (schema !== id) throw Error("请先重新采集 " + id);
			const list = groups.get(word) ?? [];
			list.push(line);
			groups.set(word, list);
		}
		for (const [word, rows] of groups) {
			// For the same word and first key, any route costing over one extra
			// keystroke is dominated even if it can save a confirmation.
			const cost = (line: string) => {
				const [, , code, n] = line.split("\t");
				const rank = Number(n);
				return (
					(rank > 1 ? 1000 + Math.floor((rank - 1) / 6) + 1 : 0) +
					code.length +
					(code.match(/[A-Z:?]/g)?.length ?? 0)
				);
			};
			const min = Math.min(...rows.map(cost));
			for (const row of rows)
				if (cost(row) <= min + 1 || word === "龛") lines.push(row);
		}
	}
	writeFileSync(
		rootPath("scripts/data/text-bench-observed.tsv"),
		lines.join("\n") + "\n",
	);
	process.exit(0);
}
const s = ALL_BENCHMARK_SCHEMES.find((x) => x.schemaId === Bun.argv[2]);
if (!s) throw Error("请指定 schema_id");
const db = readRoutes(indexPath(s));
const query = db.query<{ code: string }, [string]>(
	"select code from routes where word=?",
);
const todo = new Map<string, string[]>();
const report = rootPath(
	"reports/各方案8000字码表",
	s.shortName + "_8000字_字频序.txt",
);
const historical =
	existsSync(report) &&
	!["liandao", "liudao", "zhudao", "zhupin", "chandao"].includes(s.id);
const lines = historical
	? readFileSync(report, "utf8").split(/\r?\n/).slice(2)
	: benchmarkCharacters(
			readFileSync(
				rootPath("scripts/data/benchmark-character-frequency.tsv"),
				"utf8",
			),
		).map(({ text }) => text);
for (const line of lines) {
	const [word, code] = line.split("\t");
	if (!word || (historical && !code)) continue;
	const existing = query.all(word);
	if (!existing.length) todo.set(word, code ? [code] : []);
	if (s.id === "sipin" && word === "龛")
		todo.set(word, [
			...new Set([
				...(code ? [code] : []),
				...existing.map((x) => x.code),
				"ka1reoe",
			]),
		]);
}
// Previously unresolved characters in the 35,752-character corpus.
for (const word of "诶谘擡")
	if (!query.get(word) && !todo.has(word)) todo.set(word, []);
db.close();
// Recover other legitimate codes too. A single-character report can use a
// different menu from the word-mode deployment used by a running text.
for (const file of s.id === "qingyun"
	? ["snow_pinyin.dict.yaml", "snow_qingyun.dict.yaml"]
	: ["snow_pinyin.dict.yaml"]) {
	for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/)) {
		const [word, reading] = line.split("\t");
		const codes = todo.get(word);
		if (!codes || !reading || (s.id === "sipin" && word === "龛")) continue;
		const generated =
			s.id === "qingyun"
				? qingyunReadingCodes(reading.split(" "))
				: productionCharacterCodes(s.id, word, reading);
		for (const { code } of generated)
			if (!codes.includes(code)) codes.push(code);
	}
}
const out: string[] = [];
if (todo.size) {
	const o = new RimeCandidateOracle([s.schemaId], {
		cacheRoot: rootPath("output/text-bench/audit"),
		compiledCacheRoot: rootPath("output/text-bench/compiled"),
	});
	try {
		o.selectSchema(s.schemaId);
		o.setOptions(allocationOptions);
		for (const [word, codes] of todo) {
			const before = out.length;
			for (const depth of [12, 100]) {
				if (out.length !== before) break;
				for (const code of codes) {
					const result = o.observePages(code, depth);
					if (result.commit === word && result.completed) {
						out.push([word, code, 1, "i"].join("\t"));
						continue;
					}
					for (const page of result.pages) {
						const slot = page.candidates.indexOf(word);
						if (slot < 0 || page.pageSize !== 6) continue;
						const rank = page.page * 6 + slot + 1;
						if (rank > 1) {
							if (slot && page.selectKeys[slot] !== "_23890"[slot]) continue;
							const key = slot ? page.selectKeys[slot] : " ";
							if (
								o.replayCommittedText(
									code + "\uff56".repeat(page.page) + key,
								) !== word
							)
								continue;
						} else if (o.replayCommittedText(code + " ") !== word) continue;
						const mode =
							rank > 1 ? "i" : o.boundaryMatches(code, "b", word) ? "p" : "s";
						out.push([word, code, rank, mode].join("\t"));
						break;
					}
				}
			}
		}
	} finally {
		o.close();
	}
}
console.log(s.shortName, todo.size, out.length);
writeFileSync(
	rootPath("output/text-bench", s.schemaId + ".tsv"),
	out.map((row) => s.schemaId + "\t" + row).join("\n") + "\n",
);
