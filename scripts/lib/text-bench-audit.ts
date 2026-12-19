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
export function auditWords(
	requests: Requests,
	reader: Reader,
	competitiveOnly = false,
) {
	const evidence: Evidence = {};
	const menus: Record<string, string[]> = {};
	// The oracle captures intermediate menus, so query long codes first.
	function menu(code: string) {
		if (Object.hasOwn(menus, code)) return menus[code];
		const value = reader.observe(code);
		return (menus[code] = value.completed
			? value.commit
				? [value.commit]
				: value.candidates
			: []);
	}
	if (!competitiveOnly) {
		const codes = new Set(Object.values(requests).flat());
		for (const code of [...codes].sort((a, b) => b.length - a.length))
			menu(code);
	}
	for (const [word, alternatives] of Object.entries(requests)) {
		const routes = new Map<string, Route>();
		const bound = new Map<string, number>();
		const costs = new Map(
			[...new Set(alternatives)].map((code) => [
				code,
				code.length + (code.match(/[A-Z]/g)?.length ?? 0),
			]),
		);
		const codes = [...costs.keys()];
		if (competitiveOnly) codes.sort((a, b) => costs.get(a)! - costs.get(b)!);
		for (const code of codes) {
			// Same first key preserves the previous word's boundary. Even
			// immediate commit can save at most one confirmation here.
			const cost = costs.get(code)!;
			if (competitiveOnly && cost > (bound.get(code[0]) ?? Infinity)) continue;
			const rank = menu(code).indexOf(word) + 1;
			if (!rank || rank > 6) continue;
			const value = reader.observe(code);
			if (value.commit === word) routes.set(code, { code, rank, mode: "i" });
			else if (reader.committedText(code + " 23890"[rank - 1]) === word) {
				routes.set(code, {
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
			if (rank === 1 && routes.has(code) && !bound.has(code[0]))
				bound.set(code[0], cost + 1);
		}
		// Retain original order for equal-cost tie breaking.
		evidence[word] = [...costs.keys()].flatMap(
			(code) => routes.get(code) ?? [],
		);
	}
	return { evidence, menus };
}

export function planWords(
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
		if (
			!rows.some(
				(r) => code === r.code || (rank > 1 && code.startsWith(r.code + "[")),
			)
		)
			continue;
		const letters = /^[a-z]{3,4}$/.test(code);
		const risk =
			(rank > 1 ? 8 : 0) +
			(letters ? 4 : 0) +
			([...word].length >= 3 ? 2 : 0) +
			(rows.length > 1 ? 1 : 0);
		items.set(word, { risk, count: 1, codes: rows.map((r) => r.code) });
	}
	// Verify high-risk short abbreviations and selections first. Sample the
	// remainder by risk and frequency, with diminishing growth for long texts.
	const high = [...items.values()].filter(({ risk }) => risk >= 6).length;
	const eligible = items.size;
	const target = Math.min(
		limit,
		eligible,
		high + Math.ceil(Math.sqrt(eligible - high)),
	);
	const requests = Object.fromEntries(
		(target ? [...items] : [])
			.sort((a, b) => b[1].risk - a[1].risk || b[1].count - a[1].count)
			.slice(0, target)
			.map(([word, { codes }]) => [word, codes]),
	) as Requests;
	return { eligible, requests };
}
