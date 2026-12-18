import { allocateGoodThenFallback } from "./connector-one-fallback-core";
import type { FallbackPools } from "./connector-fallback-core";

function merge(a: FallbackPools, b: FallbackPools): FallbackPools {
	const result = new Map(a);
	for (const [code, rows] of b) {
		const byWord = new Map((a.get(code) ?? []).map((row) => [row.word, row]));
		for (const row of rows)
			if (!byWord.has(row.word))
				byWord.set(row.word, { ...row, fallback: true });
		result.set(code, [...byWord.values()]);
	}
	return result;
}
type Plan = ReturnType<typeof allocateGoodThenFallback>;
function score(plan: Plan, targets: ReadonlySet<string>) {
	return [
		[...targets].filter((code) => plan.selected.has(code)).length,
		plan.selected.size,
		[...plan.selected]
			.filter(([code]) => targets.has(code))
			.reduce((sum, [, row]) => sum + Math.log10(1 + row.weight), 0),
	];
}
function better(a: number[], b: number[]) {
	for (let i = 0; i < a.length; i++)
		if (Math.abs(a[i] - b[i]) > 1e-8) return a[i] > b[i];
	return false;
}

export function fillConnectorRoles(
	base: FallbackPools,
	initial: FallbackPools,
	roles: ReadonlyMap<string, FallbackPools>,
	already: ReadonlySet<string>,
	reserved: ReadonlySet<string>,
	targets: ReadonlySet<string>,
	onStep?: (step: { role: string; covered: number; matching: number }) => void,
	locked: ReadonlyMap<string, string> = new Map(),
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
	base = restrict(base);
	initial = restrict(initial);
	roles = new Map([...roles].map(([id, pools]) => [id, restrict(pools)]));
	let pools = initial,
		plan = allocateGoodThenFallback(base, pools, reserved);
	const addedRoles: string[] = [],
		steps = [];
	while ([...targets].some((code) => !plan.selected.has(code))) {
		const pending = [...targets].filter((code) => !plan.selected.has(code));
		const keys = new Set(pending.map((code) => code.at(-1)!.toLowerCase()));
		const contexts = new Map(
			[...keys].map((key) => {
				const relevant = new Map(
					[...base].filter(([code]) => code.endsWith(key.toUpperCase())),
				);
				const localPools = new Map(
					[...pools].filter(([code]) => relevant.has(code)),
				);
				const localTargets = new Set(
					[...targets].filter((code) => relevant.has(code)),
				);
				return [
					key,
					{
						relevant,
						localPools,
						localTargets,
						before: score(
							allocateGoodThenFallback(relevant, localPools, reserved),
							localTargets,
						),
					},
				];
			}),
		);
		const candidates: Array<{ id: string; gain: number[] }> = [];
		for (const [id, extra] of [...roles].sort(([a], [b]) =>
			a.localeCompare(b),
		)) {
			if (already.has(id) || addedRoles.includes(id) || !keys.has(id[0]))
				continue;
			const context = contexts.get(id[0])!;
			const merged = merge(context.localPools, extra),
				after = allocateGoodThenFallback(context.relevant, merged, reserved);
			const value = score(after, context.localTargets);
			if (better(value, context.before))
				candidates.push({
					id,
					gain: value.map((n, i) => n - context.before[i]),
				});
		}
		candidates.sort((a, b) => {
			for (let i = 0; i < a.gain.length; i++)
				if (Math.abs(a.gain[i] - b.gain[i]) > 1e-8)
					return b.gain[i] - a.gain[i];
			return a.id.localeCompare(b.id);
		});
		let advanced = false;
		for (const candidate of candidates) {
			const proposal = merge(pools, roles.get(candidate.id)!);
			const result = allocateGoodThenFallback(base, proposal, reserved),
				value = score(result, targets);
			if (!better(value, score(plan, targets))) continue;
			pools = proposal;
			plan = result;
			addedRoles.push(candidate.id);
			advanced = true;
			const step = {
				role: candidate.id,
				covered: value[0],
				matching: value[1],
			};
			steps.push(step);
			onStep?.(step);
			break;
		}
		if (!advanced) break;
	}
	return {
		plan,
		pools,
		addedRoles,
		steps,
		remaining: [...targets].filter((code) => !plan.selected.has(code)).sort(),
	};
}
