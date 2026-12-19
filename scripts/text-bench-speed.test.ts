import { expect, test } from "bun:test";
import { generateAbbreviations } from "./固顶替代";
import { analyze, resolveSchemes } from "./lib/text-bench";
import { auditWords } from "./lib/text-bench-audit";
import { buildLexicon, possibleWord } from "./lib/text-bench-lexicon";
import { occupiedSingleCodes } from "./lib/benchmark-ranking";
import { ALL_BENCHMARK_SCHEMES } from "./lib/benchmark-schemes";
import { warmEngine, nativeEvidence } from "./lib/text-bench-native";

test("同读音批量占码与逐字查询的并集一致", () => {
	const entries = ["甲", "假", "贾", "钾", "甲"].map((word) => ({
		word,
		syllables: ["jia3"],
		weight: 1,
	}));
	for (const { id } of ALL_BENCHMARK_SCHEMES) {
		const all = new Set(
			entries.flatMap((entry) => [...occupiedSingleCodes(id, [entry])]),
		);
		expect([...occupiedSingleCodes(id, entries)]).toEqual([...all]);
	}
});
test("同方案请求等待预热，预热失败后仍可正常核验", async () => {
	const events: string[] = [];
	const warm = warmEngine("warm-test", async () => {
		await Bun.sleep(5);
		events.push("warm");
		throw Error("skip");
	});
	const request = nativeEvidence("warm-test", { 甲乙: ["ab"] }, async () => {
		events.push("query");
		return { 甲乙: [] };
	});
	const results = await Promise.allSettled([warm, request]);
	expect(results.map((x) => x.status)).toEqual(["rejected", "fulfilled"]);
	expect(events).toEqual(["warm", "query"]);
});

test("共享词表保留多读音、文件顺序、固顶入口和补充平面字符", () => {
	const d = buildLexicon(
		[
			"# header\r\n行长\thang2 zhang3\t9\r\n行长\txing2 chang2\t1\n长\tchang2\t8",
			"𦭜甲\tzhi1 jia3\t2\n行长\thang2 zhang3\t3",
		],
		["固顶", "是"],
	);
	for (const w of ["长", "行长", "𦭜甲", "固顶", "是"])
		expect(possibleWord(d.bits, w)).toBeTrue();
	expect(d.lines("行长")).toEqual([
		"行长\thang2 zhang3\t9",
		"行长\txing2 chang2\t1",
		"行长\thang2 zhang3\t3",
	]);
	expect(d.lines("行")).toEqual([]);
	expect(d.lines("𦭜甲")).toEqual(["𦭜甲\tzhi1 jia3\t2"]);
	expect(d.lines("长")).toEqual(["长\tchang2\t8"]);
});
test("结构略码预筛不漏各类一至三字基词及跨码点重复", () => {
	const [s] = resolveSchemes(["鹤道"]);
	for (const base of [
		"甲",
		"甲乙",
		"甲乙丙",
		"𦭜",
		"𦭜甲",
		"甲𦭜乙",
		"甲甲乙",
	]) {
		const options = generateAbbreviations(base);
		for (const word of new Set(options.map((x) => x.word))) {
			const r = analyze(word + "。", s, (w) =>
				w === base ? [{ code: "zzzz", rank: 1, mode: "p" }] : [],
			);
			expect(r.sentences[0].tokens[0].word).toBe(word);
			expect(
				options.filter((x) => x.word === word).map((x) => "zzzz" + x.trigger),
			).toContain(r.sentences[0].tokens[0].code);
		}
	}
});
test("已确认首选才能剪枝，保留不同首键、等成本和原始顺序", () => {
	const seen = new Set<string>();
	const inputs = {
		甲乙: ["abcde", "abc", "ab", "ay", "ax", "bcde", "aB", "abC"],
	};
	const reader = {
		observe(code: string) {
			seen.add(code);
			return {
				candidates: code === "ax" ? ["乙甲", "甲乙"] : ["甲乙"],
				commit: "",
				completed: true,
			};
		},
		committedText(code: string) {
			return code === "ay " ? "乙甲" : "甲乙";
		},
		boundaryMatches() {
			return true;
		},
	};
	const got = auditWords(inputs, reader, true);
	expect(got.evidence.甲乙.map((r) => r.code)).toEqual([
		"abc",
		"ab",
		"ax",
		"bcde",
		"aB",
	]);
	expect(seen.has("abcde")).toBeFalse();
	expect(seen.has("abC")).toBeFalse();
	expect(
		auditWords({ 甲乙: ["ax", "ay", "abcde"] }, reader, true).evidence.甲乙.map(
			(r) => r.code,
		),
	).toEqual(["ax", "abcde"]);
	expect(auditWords(inputs, reader).evidence.甲乙.map((r) => r.code)).toContain(
		"abcde",
	);
});
