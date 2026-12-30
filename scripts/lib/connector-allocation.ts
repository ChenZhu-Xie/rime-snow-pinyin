import { allocateUnique } from "./shortcut-allocation";

export const exclusiveConnectorCode = (code: string) =>
	/^(?:[a-z;/][A-Z:?]|[a-z;/][a-z;,./]?\[)$/u.test(code);

/** 短连接先分配；两码核心的大写连接保留自然首选，可重复且不占词。 */
export function allocateConnectorFirsts<T extends { word: string }>(
	pools: ReadonlyMap<string, readonly T[]>,
	compare: (a: T, b: T) => number,
	tie: (a: string, b: string) => number = () => 0,
	preferred: ReadonlyMap<string, string> = new Map(),
) {
	// 三键短连接与[保留资格；四键长连接沿用自然首选，不占词、不驱动匹配。
	const pinned = new Map<string, T>();
	for (const [code, word] of preferred) {
		if (!exclusiveConnectorCode(code))
			throw new Error(`长连接不能指定独占首选：${code}`);
		const entry = pools.get(code)?.find((row) => row.word === word);
		if (!entry) throw new Error(`连接首选不可达：${code}/${word}`);
		pinned.set(code, entry);
	}
	const reserved = new Set([...pinned.values()].map((entry) => entry.word));
	const remaining = new Map(
		[...pools].filter(
			([code]) => exclusiveConnectorCode(code) && !pinned.has(code),
		),
	);
	const unique = allocateUnique(remaining, () => 0, compare, reserved, tie);
	const firsts = new Map([...pinned, ...unique]);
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
	return {
		firsts,
		uniqueCount: new Set(
			[...pinned.values(), ...unique.values()].map((entry) => entry.word),
		).size,
		aliases,
	};
}
