/** Full repository-frequency targets; isolated independent-submission collection. */
import assert from "node:assert/strict";
import {
	readFileSync,
	writeFileSync,
	mkdirSync,
	existsSync,
	renameSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
	buildAlternatives,
	buildBenchmarkCorpus,
} from "../generate_full_benchmark_reports";
import {
	ALL_BENCHMARK_SCHEMES,
	pronunciationCodes,
	initialPairCodes,
} from "../lib/benchmark-schemes";
import { RimeCandidateOracle } from "../lib/rime-candidate-oracle";
import { rootPath } from "../lib/paths";

const [id, manifestArg, outputArg, startArg = "0", countArg = "128"] =
	process.argv.slice(2);
const scheme = ALL_BENCHMARK_SCHEMES.find((s) => s.id === id);
assert.ok(
	scheme && manifestArg && outputArg,
	"scheme manifest output [start] [count]",
);
const manifest = JSON.parse(readFileSync(resolve(manifestArg), "utf8"));
const output = resolve(outputArg);
mkdirSync(output, { recursive: true });
for (const [file, hash] of Object.entries(manifest.sourceHashes)) {
	assert.equal(
		createHash("sha256")
			.update(readFileSync(rootPath(file)))
			.digest("hex"),
		hash,
		`task source changed: ${file}`,
	);
}
const start = Number(startArg),
	count = Number(countArg);
assert.ok(
	Number.isInteger(start) && start >= 0 && Number.isInteger(count) && count > 0,
);
const tasks = manifest.tasks.slice(start, start + count);
assert.ok(tasks.length, "empty batch");
const batchFile = join(output, `${id}-${start}-${tasks.length}.json`);
const sourceFiles = execFileSync(
	"git",
	["ls-files", "-co", "--exclude-standard"],
	{ cwd: rootPath(), encoding: "utf8" },
)
	.trim()
	.split(/\r?\n/u)
	.filter((f) =>
		/^(snow_.*\.(yaml|txt)|lua\/snow\/|config\/|scripts\/lib\/|scripts\/固顶|scripts\/generate_full_benchmark_reports\.ts|scripts\/experiments\/collect-ckt-v6-production\.ts)/u.test(
			f,
		),
	);
const sourceHash = createHash("sha256");
for (const file of [...new Set(sourceFiles)].sort())
	sourceHash.update(file).update(readFileSync(rootPath(file)));
assert.ok(process.env.RIME_DLL, "Explicit RIME_DLL required");
sourceHash.update(readFileSync(process.env.RIME_DLL));
const identity = {
	taskHash: manifest.taskHash,
	productionHash: sourceHash.digest("hex"),
	id,
	start,
	count: tasks.length,
	submission: "standalone",
	maxPages: 32,
};
if (existsSync(batchFile)) {
	assert.deepEqual(
		JSON.parse(readFileSync(batchFile, "utf8")).identity,
		identity,
	);
	console.log(JSON.stringify({ alreadyCollected: batchFile }));
	process.exit(0);
}
process.env.BENCHMARK_PHYSICAL = "1";
process.env.BENCHMARK_SHORTEST = "0";
// Substrings are dependencies for tails/connectors, never frequency observations.
const corpus = buildBenchmarkCorpus(tasks.map((t: any) => t.text));
corpus.lines = [];
const oracle = new RimeCandidateOracle([scheme.schemaId], {
	cacheRoot: join(output, "cache", id),
	compiledCacheRoot: join(output, "compiled", id),
});
const started = Date.now();
let calls = 0;
const progress = () => {
	if (++calls % 1000 === 0) {
		console.log(
			JSON.stringify({
				id,
				start,
				calls,
				seconds: (Date.now() - started) / 1000,
				...oracle.cacheStats(),
			}),
		);
		Bun.gc(false);
	}
};
try {
	oracle.selectSchema(scheme.schemaId);
	oracle.setOptions({
		popping: true,
		buffered: false,
		character: false,
		ascii_mode: false,
		full_shape: false,
		traditionalization: false,
	});
	const result = buildAlternatives(
		corpus,
		scheme.id,
		(c) => {
			progress();
			return oracle.candidates(c);
		},
		(c) => {
			progress();
			return oracle.committedText(c);
		},
	);
	const records = [];
	for (const task of tasks) {
		const paths = [];
		for (const p of result.alternatives.get(task.text) ?? []) {
			const input = p.displayCode
				.replace(/[⇧?]/gu, "")
				.replace(/\[([0-9])\]/gu, "$1");
			if (oracle.committedText(input + (p.instant ? "" : " ")) === task.text)
				paths.push({
					...p,
					submissionKeys: p.keyCost + Number(!p.instant),
					evidence: "actual-independent-commit",
				});
		}
		let pageLimitReached = false;
		// Only unresolved/no-first-choice tasks need selected fallback probes.
		if (!paths.some((p) => p.selectionCount === 0)) {
			const codes = new Set<string>();
			for (const reading of task.readings) {
				const syllables = reading.split(" ");
				for (const p of [
					...pronunciationCodes(scheme.id, task.text, syllables),
					...initialPairCodes(scheme.id, task.text, syllables),
				])
					codes.add(p.code);
			}
			for (const code of codes) {
				progress();
				const observed = oracle.observePages(code, identity.maxPages);
				const last = observed.pages.at(-1);
				if (last && !last.last && last.page === identity.maxPages)
					pageLimitReached = true;
				for (const page of observed.pages) {
					const slot = page.candidates.indexOf(task.text);
					if (slot < 0) continue;
					const actual = oracle
						.observePageSelections(code, page.page)
						.find((p) => p.text === task.text);
					if (!actual) continue;
					const key = actual.key === " " ? "[Space]" : `[${actual.key}]`;
					const keys =
						code.length + (code.match(/[A-Z]/gu)?.length ?? 0) + page.page + 1;
					paths.push({
						word: task.text,
						rawCode: code,
						displayCode: code + "{PageDown}".repeat(page.page) + key,
						source: "次选",
						instant: true,
						selectionCount: page.page === 0 && slot === 0 ? 0 : 1,
						shift: code.match(/[A-Z]/gu)?.length ?? 0,
						keyCost: keys,
						submissionKeys: keys,
						pageTurns: page.page,
						rank: page.page * page.pageSize + slot + 1,
						evidence: "actual-page-selection",
					});
				}
			}
		}
		records.push({
			taskId: task.id,
			paths,
			pageLimitReached,
			status: paths.length ? "observed" : "unresolved",
		});
	}
	const data = {
		identity,
		records,
		seconds: (Date.now() - started) / 1000,
		cache: oracle.cacheStats(),
		enumeration:
			"existing production finite path generators; no claim of global completeness",
	};
	writeFileSync(batchFile + ".next", JSON.stringify(data) + "\n");
	renameSync(batchFile + ".next", batchFile);
	console.log(
		JSON.stringify({
			batchFile,
			records: records.length,
			unresolved: records.filter((r) => !r.paths.length).length,
			seconds: data.seconds,
		}),
	);
} finally {
	oracle.close();
}
