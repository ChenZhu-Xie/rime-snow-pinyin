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
test("逐句复原，换行只进全文分母，标点减空格，计一次 Shift", () => {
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
		keys: 7,
		spaces: 1,
		removed: 2,
		shifts: 1,
	});
	expect(
		result.sentences
			.flatMap((s) => s.tokens)
			.reduce((n, t) => n + t.botKeys, 0),
	).toBe(7);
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
	expect(data.sentences[0].tokens.at(-1)?.start).toBe(3);
});
test("拒绝空方案和未知方案", () => {
	expect(() => resolveSchemes([])).toThrow();
	expect(() => resolveSchemes(["xx"])).toThrow();
});
