// 每个候选增广链使用独立副本；引擎拒绝后继续探索其他码位，而非保留部分改动。
export function* allocationProposals(
	edges: Record<string, string[]>,
	text: string,
	map: Map<string, string>,
	seen: Set<string> = new Set(),
): Generator<Map<string, string>> {
	const owner = new Map([...map].map(([t, c]) => [c, t]));
	for (const code of edges[text] ?? []) {
		if (seen.has(code) || map.get(text) === code) continue;
		const nextSeen = new Set(seen).add(code);
		const incumbent = owner.get(code);
		if (!incumbent) {
			const next = new Map(map);
			next.set(text, code);
			yield next;
		} else if (incumbent !== text) {
			for (const next of allocationProposals(edges, incumbent, map, nextSeen)) {
				next.set(text, code);
				yield next;
			}
		}
	}
}
