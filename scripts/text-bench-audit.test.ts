import { expect, test } from "bun:test";
import { auditWords, planWords } from "./lib/text-bench-audit";
import { cachedWords, nativeEvidence } from "./lib/text-bench-native";
import { solve, type Route } from "./lib/text-bench-solver";
import { observedRoutes } from "./lib/text-bench-evidence";

test("冰雪莲道旧布局实测快照不再覆盖当前索引", () => {
	expect(observedRoutes("snow_liandao", "做不到")).toBeUndefined();
	expect(observedRoutes("snow_liandao", "诶")).toBeUndefined();
});

test("本机空库与 Linux 1.17.0 的词语回放一致，次选不冒充首选", () => {
	for (const [schema, word, code, rank] of [
		["snow_landao", "黑蒙", "hymt", 1],
		["snow_landao", "还有明天", "hymt", 2],
		["snow_landao", "还有明天", "hymtv", 1],
		["snow_huandao", "久的", "jtdm", 1],
		["snow_huandao", "今天的", "jtdm", 3],
		["snow_huandao", "今天的", "jtd", 2],
		["snow_huandao", "今天的", "jtdmi", 1],
		["snow_huandao", "一块", "yvph", 1],
		["snow_hedao", "一块", "wik", 1],
		["snow_hepin", "一块", "wik", 1],
	] as const) {
		expect(
			observedRoutes(schema, word)
				?.filter((r) => r.code === code)
				.map((r) => r.rank),
		).toEqual([rank]);
	}
	const lookup = (word: string) => observedRoutes("snow_landao", word) ?? [];
	expect(solve([..."还有明天"], lookup)[0].code).toBe("hymtv");
});

test("按实测菜单和上屏重排，拒绝提前上屏与无法确认的伪首选", () => {
	const menus: Record<string, string[]> = {
		jtd: ["今天的", "就听到"],
		jtdm: ["久的", "今天的"],
		hymt: ["黑蒙"],
		zbd: ["做不到"],
	};
	const { evidence } = auditWords(
		{
			今天的: ["jtdm", "jtd"],
			久的: ["jtdm"],
			还有明天: ["hymt"],
			做不到: ["zbd", "zbdv"],
		},
		{
			observe: (code) => ({
				completed: code !== "zbdv",
				commit: code === "zbdv" ? "做不到" : "",
				candidates: menus[code] ?? [],
			}),
			committedText: (code) =>
				({ "jtd ": "今天的", "jtdm ": "久的", jtdm2: "今天的" })[code] ?? "",
			boundaryMatches: (code) => code.length === 4,
		},
	);
	expect(evidence["今天的"]).toEqual([
		{ code: "jtdm", mode: "i", rank: 2 },
		{ code: "jtd", mode: "s", rank: 1 },
	]);
	expect(evidence["久的"][0].mode).toBe("p");
	expect(evidence["还有明天"]).toEqual([]);
	expect(evidence["做不到"]).toEqual([]);
	expect(solve([..."今天的"], (word) => evidence[word] ?? [])[0].code).toBe(
		"jtd",
	);
});
test("高风险词优先，重复词只占一个名额，保留静态备选", () => {
	const tokens = ["还有明天", "今天的", "今天的", "我"].map((word, i) => ({
		word,
		rank: 1,
		code: ["hymt", "jtdm", "jtdm", "w"][i],
	}));
	const lookup = (word: string): Route[] => [
		{ code: word === "今天的" ? "jtdm" : "hymt", rank: 1, mode: "p" },
	];
	expect(planWords(tokens, 1, lookup)).toEqual({
		eligible: 2,
		requests: { 今天的: ["jtdm"] },
	});
	expect(planWords(tokens, 0, lookup).requests).toEqual({});
});
test("预算内全部核验，只有超过上限时才按风险取舍", () => {
	const plan = (n: number, long: boolean) =>
		planWords(
			Array.from({ length: n }, (_, i) => ({
				word: "中" + String.fromCodePoint(0x4e00 + i) + (long ? "国" : ""),
				code: "abcd",
				rank: 1,
			})),
			512,
			() => [{ code: "abcd", mode: "p", rank: 1 }],
		);
	expect(Object.keys(plan(0, false).requests)).toHaveLength(0);
	expect(Object.keys(plan(16, false).requests)).toHaveLength(16);
	expect(Object.keys(plan(64, false).requests)).toHaveLength(64);
	expect(Object.keys(plan(64, true).requests)).toHaveLength(64);
	expect(Object.keys(plan(600, true).requests)).toHaveLength(512);
});
test("简报中的短码和多余补辅都要核验，重切后按剩余预算补查", () => {
	const tokens = [
		{ word: "万元", rank: 1, code: "yow" },
		{ word: "佣金费率", rank: 1, code: "fjflaao" },
	];
	const lookup = (word: string): Route[] => [
		{
			code: tokens.find((t) => t.word === word)?.code ?? "ab",
			rank: 1,
			mode: "p",
		},
	];
	const plan = planWords(tokens, 3, lookup);
	expect(plan.requests).toEqual({ 万元: ["yow"], 佣金费率: ["fjflaao"] });
	const checked = new Set(Object.keys(plan.requests));
	const next = [
		tokens[0],
		{ word: "佣金", rank: 1, code: "ab" },
		{ word: "费率", rank: 1, code: "ab" },
	];
	expect(planWords(next, 1, lookup, checked)).toEqual({
		eligible: 4,
		requests: { 佣金: ["ab"] },
	});
	expect(planWords(next, 0, lookup, checked)).toEqual({
		eligible: 4,
		requests: {},
	});
});
test("空库的万元和佣金费率按首选比较短码，标点直接顶屏", () => {
	for (const [schema, word, code] of [
		["snow_hedao", "万元", "yow"],
		["snow_sipin", "佣金费率", "fjfla"],
	]) {
		const routes = observedRoutes(schema, word)!;
		expect(
			solve([...word], (w) => (w === word ? routes : []), {
				canConfirm: () => true,
			})[0].code,
		).toBe(code);
	}
	expect(observedRoutes("snow_hedao", "万元")).toContainEqual({
		code: "yowr",
		rank: 1,
		mode: "p",
	});
	expect(
		observedRoutes("snow_hedao", "像这样")?.some((r) => r.code === "yow"),
	).toBe(false);
});
test("快速估算按方案和赛文复用已核验结果，包括空结果", async () => {
	const rows: Route[] = [{ code: "hymt", rank: 1, mode: "p" }];
	const requests = { 黑蒙: ["hymt"], 还有明天: ["hymt"] };
	const first = await nativeEvidence("test", requests, async () => ({
		黑蒙: rows,
		还有明天: [],
	}));
	expect(first.fresh).toBe(2);
	expect(cachedWords("test", "黑蒙")).toEqual({ 黑蒙: rows });
	expect(cachedWords("other", "黑蒙")).toEqual({});
	const repeat = await nativeEvidence("test", requests, async () => {
		throw Error("重复启动");
	});
	expect(repeat.fresh).toBe(0);
	expect(repeat.evidence).toEqual(first.evidence);
});
