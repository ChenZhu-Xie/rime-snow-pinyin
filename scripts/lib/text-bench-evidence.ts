import { readFileSync } from "node:fs";
import { rootPath } from "./paths";
import type { Route } from "./text-bench-solver";

// Isolated Rime word-mode observations take precedence over approximate ranks.
// Restrict each replacement to a single audited word, never an entire bucket.
const bySchema = new Map<string, Map<string, Route[]>>();
for (const file of ["text-bench-observed.tsv", "text-bench-words.tsv"])
	for (const line of readFileSync(rootPath("scripts/data", file), "utf8").split(
		/\r?\n/,
	)) {
		if (!line || line.startsWith("#")) continue;
		const [schema, word, code, raw, mode] = line.split("\t");
		const rank = Number(raw);
		if (
			!(
				file === "text-bench-observed.tsv"
					? /^\p{Script=Han}$/u
					: /^\p{Script=Han}{2,12}$/u
			).test(word) ||
			!code ||
			!Number.isInteger(rank) ||
			rank < 1 ||
			!(mode === "i" || mode === "p" || mode === "s") ||
			(rank > 1 && mode !== "i")
		)
			throw Error("无效的赛文实测路径 " + line);
		let words = bySchema.get(schema);
		if (!words) bySchema.set(schema, (words = new Map()));
		const routes = words.get(word) ?? [];
		routes.push({ code, rank, mode });
		words.set(word, routes);
	}
export function observedWords(schema: string) {
	return bySchema.get(schema)?.keys() ?? [];
}
export function observedRoutes(schema: string, word: string) {
	return bySchema.get(schema)?.get(word);
}
