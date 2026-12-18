export type ShortConnectorWord = {
	word: string;
	weight: number;
	role: string;
};

export const shortConnectorOrder = (a: string, b: string) =>
	a < b ? -1 : a > b ? 1 : 0;

/** 单容量最小费用流：先最大覆盖，再最大化本读音词典权重；不考虑长入口。 */
export function highestWeightShortAssignment<T extends ShortConnectorWord>(
	pools: ReadonlyMap<string, readonly T[]>,
): Map<string, T> {
	const codes = [...pools.keys()].sort();
	const words = [
		...new Set(
			[...pools.values()].flatMap((rows) => rows.map((row) => row.word)),
		),
	].sort();
	const wordIndex = new Map(words.map((word, i) => [word, i]));
	type Edge = {
		to: number;
		reverse: number;
		capacity: number;
		cost: number;
		row?: T;
	};
	const sink = 1 + codes.length + words.length;
	const graph: Edge[][] = Array.from({ length: sink + 1 }, () => []);
	const edge = (from: number, to: number, cost: number, row?: T) => {
		graph[from].push({ to, reverse: graph[to].length, capacity: 1, cost, row });
		graph[to].push({
			to: from,
			reverse: graph[from].length - 1,
			capacity: 0,
			cost: -cost,
		});
	};
	codes.forEach((code, i) => {
		edge(0, i + 1, 0);
		const unique = new Map<string, T>();
		for (const row of [...(pools.get(code) ?? [])].sort((a, b) =>
			shortConnectorOrder(a.role, b.role),
		)) {
			if (!Number.isFinite(row.weight) || row.weight < 0)
				throw new Error("无效短连接词频");
			if (!unique.has(row.word) || unique.get(row.word)!.weight < row.weight)
				unique.set(row.word, row);
		}
		for (const row of [...unique.values()].sort((a, b) =>
			shortConnectorOrder(a.word, b.word),
		))
			edge(
				i + 1,
				1 + codes.length + wordIndex.get(row.word)!,
				-row.weight,
				row,
			);
	});
	words.forEach((_, i) => edge(1 + codes.length + i, sink, 0));
	for (;;) {
		const distance = Array(sink + 1).fill(Infinity),
			previous: [number, number][] = [],
			queued = new Set([0]),
			queue = [0];
		distance[0] = 0;
		for (let at = 0; at < queue.length; at++) {
			const from = queue[at];
			queued.delete(from);
			graph[from].forEach((e, index) => {
				if (!e.capacity || distance[e.to] <= distance[from] + e.cost) return;
				distance[e.to] = distance[from] + e.cost;
				previous[e.to] = [from, index];
				if (!queued.has(e.to)) {
					queued.add(e.to);
					queue.push(e.to);
				}
			});
		}
		if (!Number.isFinite(distance[sink])) break;
		for (let to = sink; to !== 0; ) {
			const [from, index] = previous[to],
				e = graph[from][index];
			e.capacity--;
			graph[to][e.reverse].capacity++;
			to = from;
		}
	}
	return new Map(
		codes.flatMap((code, i) => {
			const chosen = graph[i + 1].find((e) => e.row && !e.capacity)?.row;
			return chosen ? [[code, chosen] as const] : [];
		}),
	);
}

/** 每个大写键最多21槽；精确覆盖搜索只决定额外字，不把四键长入口带入。 */
export function minimumShortRoleCover(
	pools: ReadonlyMap<string, readonly ShortConnectorWord[]>,
	freeRoles: ReadonlySet<string>,
): Set<string> {
	const codes = [...pools.keys()].sort();
	if (codes.length > 21) throw new Error("同一连接键不能超过21个短入口");
	const target = (1 << codes.length) - 1;
	const coverage = new Map<string, number>();
	codes.forEach((code, i) => {
		for (const row of pools.get(code) ?? [])
			coverage.set(row.role, (coverage.get(row.role) ?? 0) | (1 << i));
	});
	let fixed = 0;
	for (const role of freeRoles) fixed |= coverage.get(role) ?? 0;
	const options = [...coverage]
		.filter(([role]) => !freeRoles.has(role))
		.sort(([a], [b]) => shortConnectorOrder(a, b));
	const pop = (n: number) => {
		let count = 0;
		for (; n; n &= n - 1) count++;
		return count;
	};
	let best = options.map(([role]) => role),
		bestWeight = -Infinity;
	const visited = new Map<number, number>();
	const search = (mask: number, selected: string[]) => {
		if (selected.length > best.length) return;
		if (mask === target) {
			const allowed = new Set([...freeRoles, ...selected]);
			const weight = codes.reduce(
				(sum, code) =>
					sum +
					Math.max(
						...(pools.get(code) ?? [])
							.filter((row) => allowed.has(row.role))
							.map((row) => row.weight),
					),
				0,
			);
			if (
				selected.length < best.length ||
				(selected.length === best.length &&
					(weight > bestWeight ||
						(weight === bestWeight &&
							selected.slice().sort().join() < best.slice().sort().join())))
			) {
				best = [...selected];
				bestWeight = weight;
			}
			return;
		}
		if ((visited.get(mask) ?? Infinity) < selected.length) return;
		visited.set(mask, selected.length);
		const maxGain = Math.max(
			0,
			...options.map(([, bits]) => pop(bits & ~mask)),
		);
		if (
			!maxGain ||
			selected.length + Math.ceil(pop(target & ~mask) / maxGain) > best.length
		)
			return;
		let choices: typeof options = [];
		for (let i = 0; i < codes.length; i++)
			if (!(mask & (1 << i))) {
				const candidates = options.filter(([, bits]) => bits & (1 << i));
				if (!candidates.length)
					throw new Error(`短入口无合格后备字：${codes[i]}`);
				if (!choices.length || candidates.length < choices.length)
					choices = candidates;
			}
		choices.sort(
			(a, b) =>
				pop(b[1] & ~mask) - pop(a[1] & ~mask) ||
				shortConnectorOrder(a[0], b[0]),
		);
		for (const [role, bits] of choices)
			search(mask | bits, [...selected, role]);
	};
	search(fixed, []);
	return new Set([...freeRoles, ...best]);
}

export function optimizeShortConnectorRoles<T extends ShortConnectorWord>(
	pools: ReadonlyMap<string, readonly T[]>,
	baseline: ReadonlyMap<string, T>,
	freeRoles: ReadonlySet<string>,
) {
	if ([...pools.keys()].some((code) => !/^[a-z][A-Z]$/u.test(code)))
		throw new Error("优化只允许单码核心连接入口");
	const eligible = new Map(
		[...pools].map(([code, rows]) => [
			code,
			rows.filter(
				(row) => row.weight >= (baseline.get(code)?.weight ?? Infinity),
			),
		]),
	);
	const selectedRoles = new Set(freeRoles);
	for (const key of new Set([...pools.keys()].map((code) => code.at(-1)!))) {
		const local = new Map([...eligible].filter(([code]) => code.endsWith(key)));
		for (const role of minimumShortRoleCover(local, freeRoles))
			selectedRoles.add(role);
	}
	const assign = (roles: ReadonlySet<string>) =>
		highestWeightShortAssignment(
			new Map(
				[...eligible].map(([code, rows]) => [
					code,
					rows.filter((row) => roles.has(row.role)),
				]),
			),
		);
	let selected = assign(selectedRoles);
	// 多音词仍可能跨槽争同一个词；用已证明可行的基准修复，再删除多余字。
	for (const [code, row] of baseline)
		if (selected.size < pools.size && !selected.has(code)) {
			selectedRoles.add(row.role);
			selected = assign(selectedRoles);
		}
	if (selected.size !== pools.size) {
		for (const row of baseline.values()) selectedRoles.add(row.role);
		selected = assign(selectedRoles);
	}
	if (selected.size !== pools.size)
		throw new Error("质量底线下不能覆盖全部短入口");
	for (const role of [...selectedRoles].sort()) {
		if (freeRoles.has(role)) continue;
		const proposal = new Set(selectedRoles);
		proposal.delete(role);
		const after = assign(proposal);
		if (after.size === pools.size) {
			selectedRoles.delete(role);
			selected = after;
		}
	}
	return { selectedRoles, selected };
}
