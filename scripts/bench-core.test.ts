import { expect, test } from "bun:test";
import { benchCore } from "./lib/bench-core";
import {
	batchBenchmarkPaths,
	shortestBenchmarkLine,
	type BenchmarkAlternative,
} from "./lib/benchmark-paths";
import {
	preferredSingleRoutes,
	SingleRouteTracker,
} from "./lib/single-route-cost";
import { solve, analyze, type Route } from "./lib/text-bench";
import { observedRoutes } from "./lib/text-bench-evidence";
import { ALL_BENCHMARK_SCHEMES } from "./lib/benchmark-schemes";
function compare(fn: () => unknown) {
	const previous = process.env.SNOW_BENCH_CORE;
	try {
		process.env.SNOW_BENCH_CORE = "ts";
		const expected = fn();
		process.env.SNOW_BENCH_CORE = previous ?? "auto";
		expect(fn()).toEqual(expected);
	} finally {
		if (previous === undefined) delete process.env.SNOW_BENCH_CORE;
		else process.env.SNOW_BENCH_CORE = previous;
	}
}
test("词模式清韵笕实际第二选，四拼龛保留实测部件次选和笔画首选", () => {
	const lookup = (schema: string) => (word: string) =>
		observedRoutes(schema, word) ?? [];
	const q = ALL_BENCHMARK_SCHEMES.find((s) => s.id === "qingyun")!;
	const result = analyze("笕，", q, lookup(q.schemaId));
	expect(result.missing).toEqual([]);
	expect(result.sentences[0].tokens[0]).toMatchObject({
		rank: 2,
		code: "zj;[2]",
		keys: 4,
		space: false,
	});
	expect(result.selections).toBe(1);
	const sipin = lookup("snow_sipin");
	expect(sipin("龛")).toContainEqual({ code: "ka1reoe", rank: 5, mode: "i" });
	expect(solve(["龛"], sipin)[0]).toMatchObject({ code: "kaoiu", rank: 1 });
});
test.skipIf(!benchCore())(
	"批量路径按 Unicode 字符计位置，长词无截断，缺词不串段",
	() => {
		const text = "𠀀" + "乙".repeat(40);
		const alt = (word: string): BenchmarkAlternative => ({
			word,
			displayCode: "ab",
			rawCode: "ab",
			keyCost: 2,
			selectionCount: 0,
			shift: 0,
			instant: true,
			popppable: false,
			source: "普通码",
		});
		const pool = new Map([
			[text, [alt(text)]],
			["乙", [alt("乙")]],
		]);
		const paths = batchBenchmarkPaths(["𠀀", text, "乙", "𠀀"], pool);
		expect(paths.has("𠀀")).toBe(false);
		expect(paths.get(text)).toEqual(shortestBenchmarkLine(text, pool, true));
		expect(paths.get(text)?.tokens[0].end).toBe(41);
		expect(paths.get("乙")?.keys).toBe(2);
	},
);
test("选重计翻页和选择键，使用实际槽位", () => {
	const q = ALL_BENCHMARK_SCHEMES[0];
	const t = analyze("甲", q, () => [{ rank: 13, mode: "i", code: "abc" }])
		.sentences[0].tokens[0];
	expect(t).toMatchObject({ code: "abc{PageDown}{PageDown}[Space]", keys: 6 });
});
test.skipIf(!benchCore())(
	"Rust 与 TS 对照，包含物理后继、空格、首选优先、缺码和两轨单字",
	() => {
		let seed = 21;
		const n = (max: number) => {
			seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
			return seed % max;
		};
		for (let i = 0; i < 120; i++) {
			const pool = new Map<string, BenchmarkAlternative[]>(),
				offline = new Map<string, Route[]>();
			for (const word of ["甲", "乙", "丙", "甲乙", "乙丙", "甲乙丙"]) {
				const list = Array.from({ length: 1 + n(4) }, () => ({
					word,
					displayCode: ["a", "b", "?c", "⇧D", ";"][n(5)],
					rawCode: "x".repeat(1 + n(5)),
					keyCost: 1 + n(6),
					selectionCount: n(2),
					shift: n(2),
					instant: !!n(2),
					popppable: !!n(2),
					source: n(2) ? "普通码" : "一简",
					popBefore: [undefined, "ab", ".;", "D"][n(4)],
				}));
				pool.set(word, list);
				offline.set(
					word,
					list.map((a) => ({
						code: a.displayCode,
						rank: 1 + n(17),
						mode: a.instant ? "i" : a.popppable ? "p" : "s",
					})),
				);
			}
			const single = Array.from({ length: n(12) }, () => ({
				encodingKeys: 1 + n(9),
				selectionKeys: n(2),
				pageKeys: n(3),
				canPop: !!n(2),
			}));
			if (benchCore()) {
				const lines = ["甲乙丙", "丙甲", "甲乙丙", "丁", "甲乙。", "乙"];
				for (const priority of [true, false]) {
					const batch = batchBenchmarkPaths(lines, pool, priority);
					expect([...batch.keys()]).toEqual(["甲乙丙", "丙甲", "乙"]);
					for (const [line, path] of batch)
						expect(path).toEqual(shortestBenchmarkLine(line, pool, priority));
				}
			}
			const tracker = new SingleRouteTracker();
			for (let n = 0; n <= single.length; n++) {
				const prefix = single.slice(0, n);
				expect(tracker.append(prefix)).toEqual(preferredSingleRoutes(prefix));
			}
			compare(() => [
				shortestBenchmarkLine("甲乙丙。甲乙", pool, true),
				shortestBenchmarkLine("甲乙丙。甲乙", pool, false),
				...(["default", "shortest", "fewest", "longest"] as const).map(
					(strategy) =>
						solve([..."甲乙丙丁"], (w) => offline.get(w) ?? [], { strategy }),
				),
				preferredSingleRoutes(single),
				preferredSingleRoutes(single, { spaceEveryCharacter: true }),
			]);
		}
	},
);

test("鹤拼尾字键与五键整词打平时优先分号，句号可顶屏", () => {
	const hepin = ALL_BENCHMARK_SCHEMES.find((s) => s.schemaId === "snow_hepin")!;
	const input: Record<string, Route[]> = {
		它: [{ code: "tai", mode: "p", rank: 1 }],
		的: [{ code: ";", mode: "i", rank: 1 }],
		位置: [{ code: "ycqi", mode: "p", rank: 1 }],
		的位置: [{ code: "dyqio", mode: "p", rank: 1 }],
	};
	const run = () => analyze("它的位置。", hepin, (w) => input[w] ?? []);
	const r = run();
	expect(
		r.sentences[0].tokens.map((t) => t.code + (t.space ? "_" : "")).join(""),
	).toBe("tai;ycqi.");
	expect(r.continuous).toMatchObject({ keys: 8, spaces: 0 });
	expect(r.ours).toMatchObject({ keys: 9, spaces: 1 });
	expect(r.xiaozhu).toMatchObject({ keys: 9, spaces: 0, removed: 1 });
	if (benchCore()) compare(run);
});
test("后继标点在求解时参与成本比较，换行和文末仍需确认", () => {
	const q = ALL_BENCHMARK_SCHEMES.find((s) => s.id === "qingyun")!;
	const run = () =>
		analyze("甲。甲\n甲", q, () => [
			{ code: "bb", mode: "s", rank: 1 },
			{ code: "ba", mode: "p", rank: 1 },
		]);
	const r = run();
	expect(r.sentences[0].tokens[0]).toMatchObject({ code: "ba", space: false });
	expect(r.continuous.spaces).toBe(2);
	if (benchCore()) compare(run);
});
