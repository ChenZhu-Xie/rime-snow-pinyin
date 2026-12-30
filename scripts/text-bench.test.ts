import { expect, test } from "bun:test";
import {
	solve,
	analyze,
	confirms,
	resolveSchemes,
	type Route,
} from "./lib/text-bench";

const [four, lotus] = resolveSchemes(["四拼", "snow_liandao", "冰雪四拼"]);
function table(entries: Record<string, Route[]>) {
	return (word: string) => entries[word] ?? [];
}
const route = (code: string, mode: Route["mode"] = "s", rank = 1): Route => ({
	code,
	mode,
	rank,
});

test("整句选重优先，允许比次选短码多按几键", () => {
	const lookup = table({
		甲: [route("abc")],
		乙: [route("def")],
		甲乙: [route("x", "i", 2)],
	});
	expect(solve([..."甲乙"], lookup).map((t) => t.code)).toEqual(["abc", "def"]);
	expect(
		solve(
			[..."甲乙"],
			table({ 甲乙: [route("xx", "i", 2), route("x", "i", 3)] }),
		)[0].keys,
	).toBe(2);
});
test("避免局部长词陷阱，同时考虑下一词首键、Shift 和段尾确认", () => {
	const lookup = table({
		甲: [route("a", "p")],
		甲乙: [route("ab")],
		乙丙: [route(";", "i"), route("d", "i")],
		丙: [route("A")],
	});
	const r = solve([..."甲乙丙"], lookup);
	expect(r.map((t) => t.code)).toEqual(["a", "d"]);
	expect(r[0].space).toBe(false);
	expect(solve(["丙"], lookup)[0].keys).toBe(3);
	expect(solve(["甲"], lookup)[0].space).toBe(true);
});
test("逐句复原，换行计一键，标点减空格，计一次 Shift", () => {
	const source = "甲，乙！\n甲";
	const result = analyze(
		source,
		four,
		table({ 甲: [route("a")], 乙: [route("b")] }),
	);
	expect(result.sentences.map((s) => s.text).join("")).toBe(source);
	expect(result.ours).toMatchObject({ characters: 3, keys: 6, spaces: 3 });
	expect(result.xiaozhu).toMatchObject({
		characters: 6,
		keys: 8,
		spaces: 1,
		removed: 2,
		shifts: 1,
	});
	expect(
		result.sentences
			.flatMap((s) => s.tokens)
			.reduce((n, t) => n + t.botKeys, 0),
	).toBe(8);
	expect(result.konstantin).toMatchObject({ characters: 6, keys: 7 });
});
test("清韵按当前输入判断标点是否作韵母", () => {
	expect(confirms("b", ",", true)).toBe(false);
	expect(confirms("b,", ",", true)).toBe(true);
	expect(confirms("bba", "?", true)).toBe(false);
	expect(confirms("bbbb", ".", true)).toBe(true);
	expect(confirms("b", ",", false)).toBe(true);
});
test("尾字键、补充平面汉字和缺码", () => {
	const data = analyze("甲的𠀀。", lotus, table({ 甲: [route("a")] }));
	expect(data.sentences[0].tokens[0].code).toBe("a;");
	expect(data.missing).toEqual(["𠀀"]);
	expect(data.ours.mean).toBeNull();
	expect(data.xiaozhu.mean).toBeNull();
	expect(data.konstantin.mean).toBeNull();
	expect(data.sentences[0].tokens.at(-1)?.start).toBe(3);
});
test("四种策略仅在可用路径内选路，最大匹配不引入可避免的缺字", () => {
	const lookup = table({
		甲: [route("a", "i")],
		乙: [route("b", "i")],
		甲乙: [route("x", "i", 2)],
		甲乙丙: [route("aaaaaa", "i")],
		丙: [route("c", "i")],
		丙丁: [route("d", "i")],
	});
	const words = (text: string, strategy: Parameters<typeof analyze>[3]) =>
		analyze(text, four, lookup, strategy).sentences[0].tokens.map(
			(t) => t.word,
		);
	expect(words("甲乙", "shortest")).toEqual(["甲", "乙"]);
	expect(words("甲乙", "fewest")).toEqual(["甲乙"]);
	expect(words("甲乙丙", "longest")).toEqual(["甲乙丙"]);
	expect(words("甲乙丙丁", "longest")).toEqual(["甲乙", "丙丁"]);
	const alt = table({ 甲: [route("aaaa", "i"), route("b", "i", 2)] });
	expect(analyze("甲", four, alt).selections).toBe(0);
	expect(analyze("甲", four, alt, "shortest").selections).toBe(1);
});
test("两套机器人估算共用本仓编码和翻页，区分标点、字母和半角空格", () => {
	const result = analyze(
		"甲A ！——%\n乙",
		four,
		table({ 甲: [route("aB", "i", 13)], 乙: [route("b")] }),
	);
	expect(result.continuous).toMatchObject({
		keys: 8,
		characters: 2,
		spaces: 1,
		shifts: 1,
	});
	expect(result.xiaozhu).toMatchObject({
		keys: 16,
		characters: 9,
		extra: 9,
		shifts: 3,
	});
	expect(result.konstantin).toMatchObject({
		keys: 13,
		characters: 8,
		extra: 6,
		shifts: 0,
	});
	const tokens = result.sentences.flatMap((s) => s.tokens);
	expect(tokens.reduce((n, t) => n + t.konstantinKeys, 0)).toBe(
		result.konstantin.keys,
	);
	expect(tokens.reduce((n, t) => n + t.botKeys, 0)).toBe(result.xiaozhu.keys);
});
test("12 月 23 日简报非汉字部分分别计 198 和 183 键", () => {
	// Remove the Han runs so dictionary updates cannot affect the billing fixture.
	const text =
		"1223，，，，！\n1、“”。\n2、“——”。、。\n3、，2000，20251989.5。\n4、，。\n5、AI，1189。\n6、10，1.5：85%。\n7、，2500。\n8、20，：。\n9、Kimi，Kimi K3.2 Flash，token2。\n10、200Crescent Island：、、。\n11、“Token”，，10token。\n12、，、。\n【】，，。、，！";
	const result = analyze(text, four, table({}));
	expect(result.xiaozhu).toMatchObject({
		characters: 186,
		keys: 198,
		shifts: 13,
	});
	expect(result.konstantin).toMatchObject({
		characters: 183,
		keys: 183,
		shifts: 0,
	});
});
test("拒绝空方案和未知方案", () => {
	expect(() => resolveSchemes([])).toThrow();
	expect(() => resolveSchemes(["xx"])).toThrow();
});

test("新增四方案可按名称选择，Shift 符号参与选路且分号斜线作声母", () => {
	const selected = resolveSchemes(["竹道", "竹拼", "柳道", "蝉道", "莲道"]);
	expect(selected.map((s) => s.schemaId)).toEqual([
		"snow_zhudao",
		"snow_zhupin",
		"snow_liudao",
		"snow_chandao",
		"snow_liandao",
	]);
	expect(
		solve(["甲"], table({ 甲: [route("a?A", "i"), route("abcd", "i")] }))[0]
			.code,
	).toBe("abcd");
	for (const scheme of selected.slice(0, 4)) {
		const result = analyze(
			"甲乙",
			scheme,
			table({ 甲: [route("abc", "p")], 乙: [route(";", "s")] }),
		);
		expect(result.continuous).toMatchObject({ keys: 5, spaces: 1 });
		expect(result.sentences[0].tokens[0].space).toBe(false);
		expect(
			analyze("甲", scheme, table({ 甲: [route("a:?")] })).ours,
		).toMatchObject({ keys: 6, shifts: 2 });
	}
});

test("蝉道标点韵位保留确认，竹柳两系不能把编码符号当确认标点", () => {
	const [cicada, bamboo] = resolveSchemes(["蝉道", "竹道"]);
	expect(
		analyze("甲，", cicada, table({ 甲: [route("b")] })).continuous.spaces,
	).toBe(1);
	expect(
		analyze("甲，", cicada, table({ 甲: [route("bc")] })).continuous.spaces,
	).toBe(0);
	expect(
		analyze("甲，", bamboo, table({ 甲: [route("b")] })).continuous.spaces,
	).toBe(0);
	expect(confirms("bca", ",", cicada)).toBe(true);
	expect(confirms("b;c", ".", cicada)).toBe(false);
	for (const key of ";/:?") expect(confirms("b", key, bamboo)).toBe(false);
});
