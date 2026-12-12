import { readFileSync } from "node:fs";
import { rootPath } from "./paths";
import {
	ALL_BENCHMARK_SCHEMES,
	type BenchmarkSchemeId,
} from "./benchmark-schemes";
import { bracketSettings } from "./bracket-settings";

/** 静态单字 [ 不依赖原单字首选；补辅可在 [ 前后输入。候选仍交给真实引擎。 */
export function bracketProbeCodes(
	id: BenchmarkSchemeId,
	targets: ReadonlySet<string>,
): string[] {
	const scheme = ALL_BENCHMARK_SCHEMES.find((item) => item.id === id)!;
	if (scheme.capacity !== "21x21") return [];
	const setting = bracketSettings.schemas[scheme.schemaId];
	if (!setting) return [];
	const tails = new Set([
		setting.default,
		...setting.roles.map((role) => role.char),
	]);
	const heads = new Set(
		[...targets]
			.filter(
				(word) => /^\p{Script=Han}{2}$/u.test(word) && tails.has([...word][1]),
			)
			.map((word) => [...word][0]),
	);
	const result = new Set<string>();
	for (const line of readFileSync(
		rootPath("lua/snow/brackets", `${scheme.schemaId}.txt`),
		"utf8",
	).split(/\r?\n/u)) {
		const [leaf, , characters] = line.split("\t");
		if (!characters || ![...characters].some((char) => heads.has(char)))
			continue;
		for (let length = 1; length <= leaf.length; length++) {
			const code = leaf.slice(0, length);
			for (let split = 1; split <= length; split++)
				result.add(`${code.slice(0, split)}[${code.slice(split)}`);
		}
	}
	return [...result].sort((a, b) => a.length - b.length || a.localeCompare(b));
}
