import { allocateUnique } from "../lib/shortcut-allocation";
import type { FallbackPools, FallbackWord } from "./connector-fallback-core";

// 本轮用户明确拒绝的填槽词与人工发现的专名／音译片段；只影响实验资格。
export const excludedFallbackWords = new Set([
	"请别",
	"泣别",
	"斯特",
	"斯坦",
	"司徒",
	"索尼",
	"米高",
	"起板",
]);
export const minimumGoodWordWeight = 50000;
export function acceptableFallbackWord(row: FallbackWord): boolean {
	return (
		Number.isFinite(row.weight) &&
		row.weight >= minimumGoodWordWeight &&
		!excludedFallbackWords.has(row.word) &&
		!/[的了]$/u.test(row.word)
	);
}
const compare = (a: FallbackWord, b: FallbackWord) =>
	Number(a.fallback) - Number(b.fallback) ||
	b.weight - a.weight ||
	a.word.localeCompare(b.word);

/** 先分配原有好词，再从缺口增广；保留已覆盖入口和词集合，只移动实际挪词链。 */
export function allocateGoodThenFallback(
	base: FallbackPools,
	additions: FallbackPools,
	reserved: ReadonlySet<string> = new Set(),
) {
	const allowed = (rows: FallbackWord[]) =>
		rows.filter(
			(row) => acceptableFallbackWord(row) && !reserved.has(row.word),
		);
	const original: FallbackPools = new Map(
		[...base].map(([code, rows]) => [
			code,
			allowed(rows).map((row) => ({ ...row, fallback: false })),
		]),
	);
	const baseline = allocateUnique(
		original,
		() => 0,
		compare,
		new Set(),
		(a, b) => a.length - b.length,
	);
	const selected = new Map(baseline);
	const owners = new Map([...selected].map(([code, row]) => [row.word, code]));
	const options: FallbackPools = new Map(
		[...original].map(([code, rows]) => {
			const unique = new Map(rows.map((row) => [row.word, row]));
			for (const row of allowed(additions.get(code) ?? []))
				if (!unique.has(row.word))
					unique.set(row.word, { ...row, fallback: true });
			return [code, [...unique.values()].sort(compare)];
		}),
	);
	const place = (code: string, row: FallbackWord) => {
		const old = selected.get(code);
		if (old && owners.get(old.word) === code) owners.delete(old.word);
		selected.set(code, row);
		owners.set(row.word, code);
	};
	const augment = (code: string, seen: Set<string>): boolean => {
		if (seen.has(code)) return false;
		seen.add(code);
		const choices = options.get(code) ?? [];
		const free = choices.find((row) => !owners.has(row.word));
		if (free) {
			place(code, free);
			return true;
		}
		for (const row of choices) {
			const other = owners.get(row.word);
			if (other !== undefined && augment(other, seen)) {
				place(code, row);
				return true;
			}
		}
		return false;
	};
	for (const code of [...options.keys()]
		.filter((code) => !selected.has(code))
		.sort((a, b) => a.length - b.length || a.localeCompare(b)))
		augment(code, new Set());
	return {
		baseline,
		selected,
		options,
		unresolved: [...base.keys()].filter((code) => !selected.has(code)).sort(),
		moved: [...baseline]
			.filter(([code, row]) => selected.get(code)?.word !== row.word)
			.map(([code, row]) => ({
				code,
				before: row.word,
				after: selected.get(code)!.word,
			})),
	};
}
