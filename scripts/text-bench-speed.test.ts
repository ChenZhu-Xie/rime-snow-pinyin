import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MissingDeployment } from "./lib/text-bench-resident";
import { residentAudit } from "./lib/text-bench-boundaries";
import { packSentences, unpackSentences } from "./lib/text-bench-transfer";
import { analyze as solveText, type Route } from "./lib/text-bench-solver";
import {
	renderTokenReplays,
	renderBenchmarkReplays,
} from "./lib/benchmark-replay";
import { expect, test } from "bun:test";
import { generateAbbreviations } from "./固顶替代";
import { analyze, resolveSchemes } from "./lib/text-bench";
import { auditWords } from "./lib/text-bench-audit";
import { buildLexicon, possibleWord } from "./lib/text-bench-lexicon";
import { expandRequests } from "./lib/text-bench-expand";
import {
	readFixed,
	dictionaries,
	parseDictionaryLine,
} from "./generate_full_benchmark_reports";
import { rootPath } from "./lib/paths";
import { occupiedSingleCodes, wordCodes } from "./lib/benchmark-ranking";
import { ALL_BENCHMARK_SCHEMES } from "./lib/benchmark-schemes";
import {
	warmEngine,
	nativeEvidence,
	partitionWords,
	laneCount,
	wordQueue,
} from "./lib/text-bench-native";

test("十方案共享展开等价于原始逐码遍历，重复读音保留首个顺序且不改输入", () => {
	const singles = readFileSync(rootPath(dictionaries[0]), "utf8")
		.split(/\r?\n/)
		.map(parseDictionaryLine)
		.filter((e) => !!e);
	const lines = [
		"今天\tjin1 tian1\t200",
		"银行\tyin2 hang2\t100",
		"银行\tyin2 xing2\t30",
		"银行\tyin2 hang2\t100",
		"佣金费率\tyong4 jin1 fei4 lv4\t30",
	];
	for (const s of ALL_BENCHMARK_SCHEMES) {
		const fixed = readFixed(s.fixedFile);
		const occupied = occupiedSingleCodes(s.id, singles);
		const words = [
			"今天",
			"银行",
			"佣金费率",
			...[...fixed.values()]
				.filter((x) => x.word.length >= 2)
				.slice(0, 40)
				.map((x) => x.word),
		];
		const requests = Object.fromEntries(
			words.map((word) => [word, ["abc", "abc"]]),
		);
		const expected = structuredClone(requests);
		for (const [code, { word }] of fixed) expected[word]?.push(code);
		for (const line of lines) {
			const e = parseDictionaryLine(line)!;
			for (const { code } of wordCodes(s.id, e, occupied, fixed))
				expected[e.word].push(code);
		}
		for (const word of words) expected[word] = [...new Set(expected[word])];
		expect(expandRequests(s.schemaId, requests, lines)).toEqual(expected);
		expect(requests["今天"]).toEqual(["abc", "abc"]);
	}
});
test("分区数按方案成本、未核验词数和资源上限确定", () => {
	for (const [schema, minimum] of [
		["snow_qingyun", 64],
		["snow_sipin", 40],
		["snow_liandao", 24],
		["snow_hepin", 24],
	] as const) {
		expect(laneCount(schema, 2 * minimum - 1, 4)).toBe(1);
		expect(laneCount(schema, 2 * minimum, 4)).toBe(2);
		expect(laneCount(schema, 512, 0)).toBe(1);
		expect(laneCount(schema, 512, 3)).toBe(3);
	}
});
test("同词备选码不可拆分，分区与请求顺序无关", () => {
	const entries = Array.from({ length: 128 }, (_, i) => [
		"测" + i,
		["aa", "bb"],
	]);
	const batches = partitionWords(Object.fromEntries(entries), 4);
	expect(batches.every((batch) => Object.keys(batch).length > 0)).toBe(true);
	expect(Object.assign({}, ...batches)).toEqual(Object.fromEntries(entries));
	expect(batches.reduce((n, b) => n + Object.keys(b).length, 0)).toBe(
		entries.length,
	);
	expect(partitionWords(Object.fromEntries(entries.reverse()), 4)).toEqual(
		batches,
	);
});
test("空闲进程可接手其余词，每词只分派一次且保留全部编码", () => {
	const requests = Object.fromEntries(
		Array.from({ length: 193 }, (_, i) => ["并行" + i, ["a", "ab"]]),
	);
	const take = wordQueue(requests, 4);
	const found: typeof requests = {};
	for (let n = 0; ; n++) {
		const group = take(n % 3);
		if (!group) break;
		expect(Object.keys(group).length).toBeLessThanOrEqual(12);
		for (const [word, codes] of Object.entries(group)) {
			expect(found[word]).toBeUndefined();
			found[word] = codes;
		}
	}
	expect(found).toEqual(requests);
	expect(take(3)).toBeUndefined();
});
test("缺少部署快照时释放辅助名额，等主进程就绪后才重试", async () => {
	const requests = Object.fromEntries(
		Array.from({ length: 50 }, (_, i) => ["部署" + i, ["abc"]]),
	);
	const order: string[] = [];
	const result = await nativeEvidence(
		"snow_huandao",
		requests,
		async (_, lane) => {
			if (!lane) {
				await Bun.sleep(10);
				order.push("primary");
				return Object.fromEntries(Object.keys(requests).map((w) => [w, []]));
			}
			if (!order.length) {
				order.push("miss");
				throw new MissingDeployment();
			}
			order.push("retry");
			return {};
		},
		2,
	);
	expect(order).toEqual(["miss", "primary", "retry"]);
	expect(result.fresh).toBe(50);
});
test("分区失败须等待其余写入结束，不缓存半批结果", async () => {
	const schema = "snow_hedao";
	const requests = Object.fromEntries(
		Array.from({ length: 96 }, (_, i) => ["核验" + i, ["ab"]]),
	);
	const order: number[] = [];
	const failed = nativeEvidence(
		schema,
		requests,
		async (_, lane) => {
			if (lane === 1) throw Error("分区失败");
			if (lane === 2) await Bun.sleep(10);
			order.push(lane);
			return {};
		},
		3,
	);
	const retry = nativeEvidence(schema, requests, async () => {
		order.push(-1);
		return Object.fromEntries(Object.keys(requests).map((w) => [w, []]));
	});
	await expect(failed).rejects.toThrow("分区失败");
	expect((await retry).fresh).toBe(96);
	expect(order).toEqual([0, 2, -1]);
});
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
test("长文词长预筛保留补充平面字、结构略码、独立证据、超长词与尾字键", () => {
	const [scheme] = resolveSchemes(["鹤道"]);
	const s = { ...scheme, structural: true, tails: [["的", ";"]] as const };
	const words = [
		"𠀀甲乙丙",
		"甲𠀀乙丙",
		"甲乙丙丁戊己庚辛壬癸子丑",
		"重复",
		"固定词",
	];
	const route: Route[] = [{ code: "aa", rank: 1, mode: "p" }];
	const live = { 实测词汇: route };
	const { lengths } = buildLexicon(
		[
			words
				.slice(0, -1)
				.map((w) => w + "\tread")
				.join("\n"),
		],
		["固定词"],
	);
	const lookup = (w: string) =>
		words.includes(w) || w === "实测词汇" ? route : [];
	for (const word of [
		...words,
		"实测词汇",
		...generateAbbreviations("重复").map((r) => r.word),
	]) {
		const text = word + "的。" + word + "甲乙丙丁。";
		expect(solveText(text, s, lookup, lengths, live)).toEqual(
			solveText(text, s, lookup),
		);
	}
});
test("跨线程传输和两种对齐结果保留所有候选字段、换行及标点", () => {
	const text = "𠀀甲乙。丙丁123 ！\n甲乙、乙甲";
	const rows = resolveSchemes(["四拼", "鹤道"]).map((scheme, i) => {
		const r = analyze(text, scheme, (w) =>
			[...w].length === 1 && w !== "丁"
				? [{ code: i ? "abcd" : "a", mode: "s", rank: w === "丙" ? 13 : 1 }]
				: [],
		);
		expect(unpackSentences(packSentences(r.sentences))).toEqual(r.sentences);
		return { name: r.name, tokens: r.sentences[0].tokens };
	});
	const line = "𠀀甲乙。";
	const both = renderTokenReplays(line, rows);
	for (const key of ["continuous", "segmented"] as const) {
		expect(both[key]).toBe(
			renderBenchmarkReplays(
				line,
				rows.map(({ name, tokens }) => ({
					name,
					replay: tokens.map((t) => [
						t.start,
						t.code +
							((key === "continuous" ? t.space : t.segmentSpace) ? "_" : ""),
					]),
				})),
			),
		);
	}
	expect(both.continuous).not.toBe(both.segmented);
});
test("顶屏缓存跨重启复用正负结果，隔离开关和方案，抽查冲突即失效", () => {
	const dir = mkdtempSync(join(tmpdir(), "snow-boundaries-"));
	const requests = { 甲乙: ["a"], 乙丙: ["b"], 丙丁: ["c"] };
	const words = ["甲乙", "乙丙", "丙丁"];
	let calls = 0,
		changed = false;
	const oracle = {
		cacheDirectory: () => dir,
		observe: (code: string) => ({
			commit: "",
			completed: true,
			candidates: [words[code.charCodeAt(0) - 97]],
		}),
		committedText: (code: string) => words[code.charCodeAt(0) - 97],
		boundaryMatches: (code: string) => {
			calls++;
			return code !== "b" && !changed;
		},
	};
	function run(schema = "snow_hedao", popping = true) {
		const audit = residentAudit(oracle, schema, { popping });
		try {
			return audit.query(requests);
		} finally {
			audit.close();
		}
	}
	try {
		const first = run();
		expect(calls).toBe(3);
		expect(run()).toEqual(first);
		expect(calls).toBe(4);
		run("snow_sipin");
		run("snow_hedao", false);
		expect(calls).toBe(10);
		changed = true;
		expect(() => run()).toThrow(/顶屏缓存/);
		expect(run().甲乙[0].mode).toBe("s");
		expect(calls).toBe(14);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
