import { readFileSync } from "node:fs";
import {
	dictionaries,
	parseDictionaryLine,
	readFixed,
} from "../generate_full_benchmark_reports";
import { ALL_BENCHMARK_SCHEMES } from "./benchmark-schemes";
import { occupiedSingleCodes, wordCodes } from "./benchmark-ranking";
import { rootPath } from "./paths";
import type { Requests } from "./text-bench-audit";

function singleEntries() {
	return readFileSync(rootPath(dictionaries[0]), "utf8")
		.split(/\r?\n/)
		.map(parseDictionaryLine)
		.filter((x) => !!x);
}
let singles: ReturnType<typeof singleEntries> | undefined;
function prepare(schema: string) {
	const s = ALL_BENCHMARK_SCHEMES.find((x) => x.schemaId === schema);
	if (!s) throw Error("未知方案");
	const fixed = readFixed(s.fixedFile);
	const byWord = new Map<string, string[]>();
	for (const [code, { word }] of fixed) {
		const codes = byWord.get(word) ?? [];
		codes.push(code);
		byWord.set(word, codes);
	}
	return {
		id: s.id,
		fixed,
		byWord,
		occupied: occupiedSingleCodes(s.id, (singles ??= singleEntries())),
	};
}
const prepared = new Map<string, ReturnType<typeof prepare>>();
// Reconstruct alternatives lost to static shortening and postponement.
// Never mutate the caller's plan. Preserve fixed and dictionary order for ties.
export function expandRequests(
	schema: string,
	requests: Requests,
	lines: string[],
): Requests {
	let state = prepared.get(schema);
	if (!state) prepared.set(schema, (state = prepare(schema)));
	const { id, fixed, byWord, occupied } = state;
	const expanded = Object.fromEntries(
		Object.entries(requests).map(([word, codes]) => [
			word,
			[...codes, ...(byWord.get(word) ?? [])],
		]),
	);
	for (const line of lines) {
		const codes = expanded[line.slice(0, line.indexOf("\t"))];
		if (!Array.isArray(codes)) continue;
		const entry = parseDictionaryLine(line);
		if (entry)
			for (const { code } of wordCodes(id, entry, occupied, fixed))
				codes.push(code);
	}
	for (const [word, codes] of Object.entries(expanded))
		expanded[word] = [...new Set(codes)];
	return expanded;
}
