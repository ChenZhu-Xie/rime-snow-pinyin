import { allocateUnique } from "./shortcut-allocation";

/** 连接入口先保证覆盖，再安排普通简词。无法全局唯一时保留自然首选，并显式报告别名。 */
export function allocateConnectorFirsts<T extends { word: string }>(
	pools: ReadonlyMap<string, readonly T[]>,
	compare: (a: T, b: T) => number,
	tie: (a: string, b: string) => number = () => 0,
) {
	// 二、三码属于同一个匹配问题；不能先冻结短码而饿死只有一个候选的长码。
	const unique = allocateUnique(pools, () => 0, compare, new Set(), tie);
	const firsts = new Map(unique);
	for (const [code, values] of pools) {
		if (!firsts.has(code) && values.length)
			firsts.set(code, [...values].sort(compare)[0]);
	}
	const byWord = new Map<string, string[]>();
	for (const [code, entry] of firsts) {
		const codes = byWord.get(entry.word) ?? [];
		codes.push(code);
		byWord.set(entry.word, codes);
	}
	const aliases = [...byWord]
		.filter(([, codes]) => codes.length > 1)
		.map(([word, codes]) => ({ word, codes: codes.sort() }));
	return { firsts, uniqueCount: unique.size, aliases };
}
