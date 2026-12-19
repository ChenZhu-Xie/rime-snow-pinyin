import { readFileSync } from "node:fs";
import { dictionaries, readFixed } from "../generate_full_benchmark_reports";
import { ALL_BENCHMARK_SCHEMES, directOutputCodes } from "./benchmark-schemes";
import { observedWords } from "./text-bench-evidence";
import { buildLexicon } from "./text-bench-lexicon";
import { rootPath } from "./paths";

let shared: ReturnType<typeof buildLexicon> | undefined;
function* extra() {
	// The single-character dictionary is never expanded for multi-word probes.
	for (const line of readFileSync(rootPath(dictionaries[0]), "utf8").split(
		/\r?\n/,
	))
		yield line.split("\t", 1)[0];
	for (const s of ALL_BENCHMARK_SCHEMES) {
		yield* observedWords(s.schemaId);
		for (const { word } of readFixed(s.fixedFile).values()) yield word;
		for (const [word] of directOutputCodes(s.id)) yield word;
	}
}
export function dictionary() {
	return (shared ??= buildLexicon(
		dictionaries.slice(1).map((file) => readFileSync(rootPath(file), "utf8")),
		extra(),
	));
}
