import {
	acceptableFallbackWord,
	allocateGoodThenFallback,
} from "./connector-one-fallback-core";
import type { FallbackPools, FallbackWord } from "./connector-fallback-core";

export function wordSetMetrics(
	pools: FallbackPools,
	reserved: ReadonlySet<string> = new Set(),
) {
	const words = collectWords(pools, reserved),
		weights = [...words.values()];
	return {
		words: words.size,
		weightSum: weights.reduce((a, b) => a + b, 0),
		atLeast100k: weights.filter((weight) => weight >= 100000).length,
		atLeast300k: weights.filter((weight) => weight >= 300000).length,
	};
}
function collectWords(pools: FallbackPools, reserved: ReadonlySet<string>) {
	const words = new Map<string, number>();
	for (const rows of pools.values())
		for (const row of rows)
			if (
				/^\p{Script=Han}{2}$/u.test(row.word) &&
				acceptableFallbackWord(row) &&
				!reserved.has(row.word)
			)
				words.set(row.word, Math.max(row.weight, words.get(row.word) ?? 0));
	return words;
}
function combine(pools: Iterable<FallbackPools>): FallbackPools {
	const result = new Map<string, Map<string, FallbackWord>>();
	for (const pool of pools)
		for (const [code, rows] of pool) {
			const bucket = result.get(code) ?? new Map<string, FallbackWord>();
			for (const row of rows)
				if (!bucket.has(row.word) || bucket.get(row.word)!.weight < row.weight)
					bucket.set(row.word, { ...row });
			result.set(code, bucket);
		}
	return new Map([...result].map(([code, rows]) => [code, [...rows.values()]]));
}

/** 固定逐键字数，只比较新增角色的一换一邻域；全词集评分与匹配可行性分别验证。 */
export function optimizeConnectorWordSets(
	base: FallbackPools,
	fixed: FallbackPools,
	roles: ReadonlyMap<string, FallbackPools>,
	initialRoles: ReadonlySet<string>,
	protectedRoles: ReadonlySet<string>,
	reserved: ReadonlySet<string>,
	targets: ReadonlySet<string>,
	locked: ReadonlyMap<string, string> = new Map(),
	onStep?: (step: {
		removed: string;
		added: string;
		weightSum: number;
		words: number;
	}) => void,
	maxRounds = 50,
) {
	const lockedOwners = new Map([...locked].map(([code, word]) => [word, code]));
	const restrict = (pools: FallbackPools): FallbackPools =>
		new Map(
			[...pools].map(([code, rows]) => [
				code,
				rows.filter(
					(row) =>
						(!locked.has(code) || locked.get(code) === row.word) &&
						(!lockedOwners.has(row.word) ||
							lockedOwners.get(row.word) === code),
				),
			]),
		);
	const original = allocateGoodThenFallback(base, new Map(), reserved);
	const choosePools = (selected: ReadonlySet<string>) =>
		combine([fixed, ...[...selected].map((id) => roles.get(id) ?? new Map())]);
	const buildPlan = (selected: ReadonlySet<string>) =>
		allocateGoodThenFallback(
			restrict(base),
			restrict(choosePools(selected)),
			reserved,
		);
	const possible = (selected: ReadonlySet<string>) =>
		combine([base, choosePools(selected)]);
	let selected = new Set(initialRoles),
		plan = buildPlan(selected);
	const valid = (candidate: typeof plan) => {
		if ([...targets].some((code) => !candidate.selected.has(code)))
			return false;
		const words = new Set(
			[...candidate.selected.values()].map((row) => row.word),
		);
		for (const [code, row] of original.baseline)
			if (!candidate.selected.has(code) || !words.has(row.word)) return false;
		for (const [code, word] of locked)
			if (candidate.selected.get(code)?.word !== word) return false;
		return true;
	};
	if (!valid(plan))
		throw new Error("全词集优化起点必须保持全部目标覆盖、初始好词及锁定位");
	const before = wordSetMetrics(possible(selected), reserved),
		steps: Array<{
			removed: string;
			added: string;
			weightSum: number;
			words: number;
		}> = [];
	const fixedWords = collectWords(combine([base, fixed]), reserved);
	const roleWords = new Map(
		[...roles].map(([id, pool]) => [id, collectWords(pool, reserved)]),
	);
	let converged = false;
	for (let round = 0; round < maxRounds; round++) {
		const currentMetrics = wordSetMetrics(possible(selected), reserved);
		const swaps: Array<{
			remove: string;
			add: string;
			weightSum: number;
			words: number;
		}> = [];
		// 先用去重词集算增益，无须为没有词频收益的提案创建匹配。
		for (const remove of [...selected].sort()) {
			if (protectedRoles.has(remove)) continue;
			const remainingWords = new Map(fixedWords);
			for (const id of selected)
				if (id !== remove)
					for (const [word, weight] of roleWords.get(id) ?? [])
						remainingWords.set(
							word,
							Math.max(weight, remainingWords.get(word) ?? 0),
						);
			const remainingMass = [...remainingWords.values()].reduce(
				(a, b) => a + b,
				0,
			);
			for (const [add, words] of roleWords) {
				if (selected.has(add) || add[0] !== remove[0]) continue;
				let weightSum = remainingMass,
					count = remainingWords.size;
				for (const [word, weight] of words) {
					weightSum += Math.max(0, weight - (remainingWords.get(word) ?? 0));
					if (!remainingWords.has(word)) count++;
				}
				if (weightSum > currentMetrics.weightSum)
					swaps.push({ remove, add, weightSum, words: count });
			}
		}
		swaps.sort(
			(a, b) =>
				b.weightSum - a.weightSum ||
				b.words - a.words ||
				a.remove.localeCompare(b.remove) ||
				a.add.localeCompare(b.add),
		);
		let accepted = false;
		for (const swap of swaps) {
			const proposal = new Set(selected);
			proposal.delete(swap.remove);
			proposal.add(swap.add);
			const result = buildPlan(proposal);
			if (!valid(result)) continue;
			selected = proposal;
			plan = result;
			accepted = true;
			const metrics = wordSetMetrics(possible(selected), reserved);
			const step = {
				removed: swap.remove,
				added: swap.add,
				weightSum: metrics.weightSum,
				words: metrics.words,
			};
			steps.push(step);
			onStep?.(step);
			break;
		}
		if (!accepted) {
			converged = true;
			break;
		}
	}
	const pools = choosePools(selected);
	const beforePools = possible(initialRoles),
		afterPools = possible(selected);
	const perKey = [...new Set([...initialRoles].map((id) => id[0]))]
		.sort()
		.map((key) => {
			const onlyKey = (pool: FallbackPools) =>
				new Map([...pool].filter(([code]) => code.endsWith(key.toUpperCase())));
			const oldWords = collectWords(onlyKey(beforePools), reserved),
				newWords = collectWords(onlyKey(afterPools), reserved);
			const highest = (
				words: Map<string, number>,
				other: Map<string, number>,
			) =>
				[...words]
					.filter(([word]) => !other.has(word))
					.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
					.slice(0, 10)
					.map(([word, weight]) => ({ word, weight }));
			return {
				key: key.toUpperCase(),
				beforeRoles: [...initialRoles].filter((id) => id[0] === key).sort(),
				afterRoles: [...selected].filter((id) => id[0] === key).sort(),
				before: wordSetMetrics(onlyKey(beforePools), reserved),
				after: wordSetMetrics(onlyKey(afterPools), reserved),
				gainedExamples: highest(newWords, oldWords),
				lostExamples: highest(oldWords, newWords),
			};
		});
	const vocabulary = [...collectWords(possible(selected), reserved)]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([word, weight]) => ({ word, weight }));
	const roleDetails = [...new Set([...initialRoles, ...selected])]
		.sort()
		.map((id) => ({
			id,
			before: initialRoles.has(id),
			after: selected.has(id),
			metrics: wordSetMetrics(roles.get(id) ?? new Map(), reserved),
			vocabulary: [...(roleWords.get(id) ?? [])]
				.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
				.map(([word, weight]) => ({ word, weight })),
		}));
	return {
		selectedRoles: [...selected].sort(),
		plan,
		pools,
		before,
		after: wordSetMetrics(possible(selected), reserved),
		steps,
		converged,
		maxRounds,
		vocabulary,
		perKey,
		roleDetails,
	};
}
