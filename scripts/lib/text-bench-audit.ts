import type { Route } from "./text-bench-solver";
import type { RimeCandidateOracle } from "./rime-candidate-oracle";

type Reader = Pick<
	RimeCandidateOracle,
	"observe" | "committedText" | "boundaryMatches"
>;
export type Requests = Record<string, string[]>;
export type Evidence = Record<string, Route[]>;

// Keep observations scoped to a word. An empty list deliberately vetoes a
// predicted route when none of its alternatives actually produces the word.
export function auditWords(requests: Requests, reader: Reader) {
	const evidence: Evidence = {};
	const menus: Record<string, string[]> = {};
	// The oracle captures intermediate menus, so query long codes first.
	const codes = new Set(Object.values(requests).flat());
	for (const code of [...codes].sort((a, b) => b.length - a.length)) {
		const value = reader.observe(code);
		menus[code] = value.completed
			? value.commit
				? [value.commit]
				: value.candidates
			: [];
	}
	for (const [word, alternatives] of Object.entries(requests)) {
		const routes: Route[] = [];
		for (const code of new Set(alternatives)) {
			const rank = menus[code].indexOf(word) + 1;
			if (!rank || rank > 6) continue;
			const value = reader.observe(code);
			if (value.commit === word) routes.push({ code, rank, mode: "i" });
			else if (reader.committedText(code + " 23890"[rank - 1]) === word) {
				routes.push({
					code,
					rank,
					mode:
						rank > 1
							? "i"
							: reader.boundaryMatches(code, "b", word)
								? "p"
								: "s",
				});
			}
		}
		evidence[word] = routes;
	}
	return { evidence, menus };
}

export function prioritizeWords(
	tokens: Iterable<{ word: string; code: string; rank: number }>,
	limit: number,
	lookup: (word: string) => Route[],
) {
	const items = new Map<
		string,
		{ risk: number; count: number; codes: string[] }
	>();
	for (const { word, code, rank } of tokens) {
		if (!rank || !/^\p{Script=Han}{2,12}$/u.test(word)) continue;
		const prior = items.get(word);
		if (prior) {
			prior.count++;
			continue;
		}
		const rows = lookup(word);
		if (!rows.length) continue;
		// A derived shortcut has no ordinary dictionary route to replace.
		if (!rows.some((r) => code === r.code || code.startsWith(r.code + "[")))
			continue;
		const letters = /^[a-z]{3,4}$/.test(code);
		const risk =
			(rank > 1 ? 8 : 0) +
			(letters ? 4 : 0) +
			(word.length >= 3 ? 2 : 0) +
			(rows.length > 1 ? 1 : 0);
		items.set(word, { risk, count: 1, codes: rows.map((r) => r.code) });
	}
	return Object.fromEntries(
		[...items]
			.sort((a, b) => b[1].risk - a[1].risk || b[1].count - a[1].count)
			.slice(0, limit)
			.map(([word, { codes }]) => [word, codes]),
	) as Requests;
}
