/** Recover semantic operations from the same production generators, never from total code length. */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	ALL_BENCHMARK_SCHEMES,
	pronunciationCodes,
	initialPairCodes,
	sbsCodes,
	directOutputCodes,
} from "../lib/benchmark-schemes";

const [manifestFile, collection, output, mode] = process.argv.slice(2);
if (!manifestFile || !collection || !output)
	throw Error("manifest collection output");
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
const tasks = new Map<string, any>(manifest.tasks.map((t: any) => [t.id, t]));
const records = [];
const counts: Record<string, number> = {};
if (mode === "--batches") mkdirSync(output, { recursive: true });
for (const file of readdirSync(collection).filter((f) =>
	/^[a-z0-9-]+-\d+-\d+\.json$/u.test(f),
)) {
	const batch = JSON.parse(readFileSync(join(collection, file), "utf8"));
	if (batch.identity.taskHash !== manifest.taskHash)
		throw Error(`task mismatch: ${file}`);
	const scheme = ALL_BENCHMARK_SCHEMES.find((s) => s.id === batch.identity.id)!;
	if (!scheme) throw Error(`unknown scheme: ${file}`);
	for (const record of batch.records) {
		const task = tasks.get(record.taskId);
		if (!task) throw Error(`unknown target: ${record.taskId}`);
		const generated = new Map<string, Set<number>>();
		const add = (code: string, auxiliaryCount: number) => {
			const values = generated.get(code) ?? new Set<number>();
			values.add(auxiliaryCount);
			generated.set(code, values);
		};
		for (const reading of task.readings) {
			const syllables = reading.split(" ");
			const mixed = new Map(
				sbsCodes(scheme.id, task.text, syllables).map((c) => [c.code, c]),
			);
			for (const c of [
				...pronunciationCodes(scheme.id, task.text, syllables),
				...initialPairCodes(scheme.id, task.text, syllables),
			]) {
				// For 3/4-word SBS routes, the second physical key is already an auxiliary.
				const embedded = task.length >= 3 && mixed.has(c.code) ? 1 : 0;
				add(c.code, c.auxiliaryLength + embedded);
			}
		}
		for (const p of record.paths) {
			const candidates = [...(generated.get(p.rawCode) ?? [])];
			const fixed =
				["一简", "二简单字", "二简词", "630"].includes(p.source) ||
				[...directOutputCodes(scheme.id)].some(
					([word, code]) => word === task.text && code === p.rawCode,
				);
			// A memorized fixed code can also implement a semantic auxiliary route.
			// Preserve that distinction for sensitivity; do not silently make it free.
			const state = fixed
				? "fixed-recall"
				: candidates.length === 1
					? "generated"
					: candidates.length > 1
						? "ambiguous"
						: "unmapped";
			counts[state] = (counts[state] ?? 0) + 1;
			records.push({
				scheme: scheme.id,
				taskId: task.id,
				displayCode: p.displayCode,
				source: p.source,
				state,
				auxiliaryCount: state === "generated" ? candidates[0] : null,
				auxiliaryCandidates: candidates,
				auxiliaryMode: scheme.auxiliaryMode,
				selections: p.selectionCount,
				pageTurns: p.pageTurns ?? 0,
				rank:
					p.rank ??
					(p.selectionCount === 0
						? 1
						: ({ "2": 2, "3": 3, "8": 4, "9": 5, "0": 6 }[
								p.displayCode.match(/\[([23890])\]$/u)?.[1] ?? ""
							] ?? null)),
				productionHash: batch.identity.productionHash,
			});
		}
	}
	if (mode === "--batches") {
		writeFileSync(
			join(output, file),
			JSON.stringify({ taskHash: manifest.taskHash, records }) + "\n",
		);
		records.length = 0;
	}
}
writeFileSync(
	mode === "--batches" ? join(output, "summary.json") : output,
	JSON.stringify({
		taskHash: manifest.taskHash,
		definition:
			"semantic audit; fixed recall and unmapped routes require explicit policy, not zero cost",
		counts,
		records,
	}) + "\n",
);
console.log(JSON.stringify({ output, counts }));
