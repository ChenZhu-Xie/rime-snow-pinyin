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
import { residentAudit } from "../lib/text-bench-boundaries";
import { auditWords, type Requests } from "../lib/text-bench-audit";

const schema = Bun.argv[2];
const s = ALL_BENCHMARK_SCHEMES.find((x) => x.schemaId === schema);
if (!s) throw Error("未知方案");
const id = s.id;
const fixed = readFixed(s.fixedFile);
const occupied = occupiedSingleCodes(
	id,
	readFileSync(rootPath(dictionaries[0]), "utf8")
		.split(/\r?\n/)
		.map(parseDictionaryLine)
		.filter((x) => !!x),
);
// The fast index discards longer paths and secondary candidates. Rebuild
// only the requested words, including shorter prefixes lost to postponement.
function expand(requests: Requests, lines: string[]) {
	for (const [code, { word }] of fixed) requests[word]?.push(code);
	for (const line of lines) {
		const codes = requests[line.slice(0, line.indexOf("\t"))];
		if (!Array.isArray(codes)) continue;
		const e = parseDictionaryLine(line);
		if (e)
			for (const { code } of wordCodes(id, e, occupied, fixed))
				codes.push(code);
	}
	for (const [word, codes] of Object.entries(requests))
		requests[word] = [...new Set(codes)];
}
const resident = Bun.argv.includes("--resident");
const requests: Requests = resident ? {} : await Bun.stdin.json();
if (!resident) {
	const lines: string[] = [];
	for (const file of dictionaries.slice(1)) {
		for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/)) {
			if (Object.hasOwn(requests, line.slice(0, line.indexOf("\t"))))
				lines.push(line);
		}
	}
	expand(requests, lines);
}
if (Bun.argv.includes("--plan")) {
	console.log(JSON.stringify(requests));
	process.exit(0);
}
const lane = resident
	? Number(Bun.argv[Bun.argv.indexOf("--resident") + 1] ?? 0)
	: 0;
if (!Number.isSafeInteger(lane) || lane < 0) throw Error("无效核验分区");
const oracle = new RimeCandidateOracle([schema], {
	cacheRoot: rootPath(
		"output/text-bench/native",
		schema,
		lane ? "lane-" + lane : "",
	),
	reuseDeployment: true,
});
try {
	oracle.selectSchema(schema);
	oracle.setOptions(allocationOptions);
	if (resident) {
		const audit = residentAudit(oracle, schema, allocationOptions);
		try {
			Bun.gc(true);
			await new Promise<void>((resolve, reject) => {
				process.once("disconnect", resolve);
				process.on(
					"message",
					({ requests, lines }: { requests: Requests; lines: string[] }) => {
						try {
							expand(requests, lines);
							process.send!({
								schema,
								evidence: audit.query(requests),
							});
						} catch (error) {
							reject(error);
						}
					},
				);
				process.send!({ schema, ready: true });
			});
		} finally {
			audit.close();
		}
	} else {
		const result = auditWords(requests, oracle);
		console.log(
			JSON.stringify({ schema, ...result, stats: oracle.cacheStats() }),
		);
	}
} finally {
	oracle.close();
}
