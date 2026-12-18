import { allocateUnique } from "../lib/shortcut-allocation";

export type FallbackWord = { word: string; weight: number; fallback: boolean };
export type FallbackPools = Map<string, FallbackWord[]>;

export function mergeFallbackPools(
	base: FallbackPools,
	additions: FallbackPools,
	rawMatched?: ReadonlySet<string>,
): FallbackPools {
	const merged = new Map(base);
	for (const [code, rows] of additions) {
		if (!base.has(code) || rawMatched?.has(code)) continue;
		const byWord = new Map(
			(base.get(code) ?? []).map((row) => [row.word, row]),
		);
		for (const row of rows)
			if (!byWord.has(row.word))
				byWord.set(row.word, { ...row, fallback: true });
		merged.set(code, [...byWord.values()]);
	}
	return merged;
}

export function fallbackPlan(pools: FallbackPools) {
	const selected = allocateUnique(
		pools,
		() => 0,
		(a, b) =>
			Number(a.fallback) - Number(b.fallback) ||
			b.weight - a.weight ||
			a.word.localeCompare(b.word),
		new Set(),
		(a, b) => a.length - b.length,
	);
	const ones = [...pools.keys()].filter((code) => /^[a-z][A-Z]$/.test(code));
	const tails = ones.map(
		(code) =>
			new Set((pools.get(code) ?? []).map((entry) => [...entry.word].at(-1)))
				.size,
	);
	return {
		selected,
		distinct: selected.size,
		slots: pools.size,
		qualifiedSlots: [...pools.values()].filter((values) => values.length)
			.length,
		oneCovered: ones.filter((code) => selected.has(code)).length,
		onePossible: ones.filter((code) => pools.get(code)?.length).length,
		meanPossibleTails:
			tails.reduce((a, b) => a + b, 0) / Math.max(1, tails.length),
	};
}

export function deficiencyComponents(pools: FallbackPools) {
	const reverse = new Map<string, string[]>();
	for (const [code, words] of pools)
		for (const { word } of words)
			reverse.set(word, [...(reverse.get(word) ?? []), code]);
	const seen = new Set<string>(),
		result: Array<{ codes: string[]; words: string[]; missing: number }> = [];
	for (const start of pools.keys()) {
		if (seen.has(start) || !pools.get(start)?.length) continue;
		const codes = [start],
			words = new Set<string>();
		seen.add(start);
		for (let i = 0; i < codes.length; i++)
			for (const { word } of pools.get(codes[i]) ?? []) {
				words.add(word);
				for (const code of reverse.get(word) ?? [])
					if (!seen.has(code)) {
						seen.add(code);
						codes.push(code);
					}
			}
		const matched = fallbackPlan(
			new Map(codes.map((code) => [code, pools.get(code)!])),
		).distinct;
		if (matched < codes.length)
			result.push({
				codes,
				words: [...words],
				missing: codes.length - matched,
			});
	}
	return result;
}
