import { expect, test } from "bun:test";
import { terminalConnectorDominated } from "../lib/terminal-connector-pruning";
import {
	undominatedBenchmarkAlternatives,
	type BenchmarkAlternative,
} from "../lib/benchmark-paths";

const route = (
	key: string,
	cost: number,
	selections: number,
	instant: boolean,
): BenchmarkAlternative => ({
	word: "测试",
	displayCode: key + String(cost) + String(selections) + String(instant),
	rawCode: key,
	keyCost: cost,
	selectionCount: selections,
	instant,
	popppable: false,
	shift: 0,
	source: "大写连接",
});

test("terminal pruning preserves final frontier for all tested confirmation and selection costs", () => {
	let pruned = 0;
	for (const preserve of [false, true])
		for (const first of ["a", "b"])
			for (const other of ["a", "b"])
				for (const cost of [2, 3, 4, 5])
					for (const otherCost of [2, 3, 4, 5])
						for (const selections of [0, 1])
							for (const otherSelections of [0, 1])
								for (const instant of [false, true])
									for (const otherInstant of [false, true]) {
										const known = route(first, cost, selections, instant);
										const candidate = route(
											other,
											otherCost,
											otherSelections,
											otherInstant,
										);
										const skip = terminalConnectorDominated(
											[known],
											candidate.displayCode,
											otherSelections,
											otherCost,
											false,
											preserve,
										);
										if (!skip) continue;
										pruned++;
										expect(
											undominatedBenchmarkAlternatives(
												[known, candidate],
												preserve,
											),
										).toEqual(
											undominatedBenchmarkAlternatives([known], preserve),
										);
									}
	expect(pruned).toBeGreaterThan(100);
});
test("derived tail routes must keep their base, even when base is dominated", () => {
	const known = route("a", 2, 0, true);
	expect(terminalConnectorDominated([known], "aL", 1, 5, true, true)).toBe(
		false,
	);
});
test("equal costs, different first keys and unverified absence are not pruned", () => {
	expect(
		terminalConnectorDominated(
			[route("a", 3, 0, false)],
			"aL",
			0,
			4,
			false,
			true,
		),
	).toBe(false);
	expect(
		terminalConnectorDominated(
			[route("b", 2, 0, true)],
			"aL",
			0,
			5,
			false,
			true,
		),
	).toBe(false);
	expect(terminalConnectorDominated([], "aL", 0, 5, false, true)).toBe(false);
	expect(
		terminalConnectorDominated(
			[route("a", 8, 0, true)],
			"aL",
			1,
			4,
			false,
			false,
		),
	).toBe(false);
});
