// Isolate librime's process-global session, cwd and native libraries from web workers.
import { readFileSync } from "node:fs";
import {
	dictionaries,
	parseDictionaryLine,
	readFixed,
} from "../generate_full_benchmark_reports";
import { ALL_BENCHMARK_SCHEMES } from "../lib/benchmark-schemes";
import { occupiedSingleCodes, wordCodes } from "../lib/benchmark-ranking";
import { rootPath } from "../lib/paths";
import { RimeCandidateOracle } from "../lib/rime-candidate-oracle";
import { allocationOptions } from "../lib/single-allocation-trial";
import { auditWords, type Requests } from "../lib/text-bench-audit";

const schema = Bun.argv[2];
const s = ALL_BENCHMARK_SCHEMES.find((x) => x.schemaId === schema);
if (!s) throw Error("未知方案");
const requests: Requests = await Bun.stdin.json();
const fixed = readFixed(s.fixedFile);
const singles = readFileSync(rootPath(dictionaries[0]), "utf8")
	.split(/\r?\n/)
	.map(parseDictionaryLine)
	.filter((x) => !!x);
const occupied = occupiedSingleCodes(s.id, singles);
// The fast index discards longer paths and secondary candidates. Rebuild
// only the requested words, including shorter prefixes lost to postponement.
for (const [code, { word }] of fixed) requests[word]?.push(code);
for (const file of dictionaries.slice(1)) {
	for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/)) {
		const codes = requests[line.slice(0, line.indexOf("\t"))];
		if (!Array.isArray(codes)) continue;
		const e = parseDictionaryLine(line);
		if (e)
			for (const { code } of wordCodes(s.id, e, occupied, fixed))
				codes.push(code);
	}
}
for (const [word, codes] of Object.entries(requests))
	requests[word] = [...new Set(codes)];
if (Bun.argv.includes("--plan")) {
	console.log(JSON.stringify(requests));
	process.exit(0);
}
const oracle = new RimeCandidateOracle([schema], {
	cacheRoot: rootPath("output/text-bench/native", schema),
	compiledCacheRoot: rootPath("output/text-bench/native-compiled", schema),
});
try {
	oracle.selectSchema(schema);
	oracle.setOptions(allocationOptions);
	const result = auditWords(requests, oracle);
	console.log(
		JSON.stringify({ schema, ...result, stats: oracle.cacheStats() }),
	);
} finally {
	oracle.close();
}
