import { expect, test } from "bun:test";
import { auditWords, prioritizeWords } from "./lib/text-bench-audit";
import { solve, type Route } from "./lib/text-bench-solver";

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
	expect(prioritizeWords(tokens, 1, lookup)).toEqual({ 今天的: ["jtdm"] });
	expect(prioritizeWords(tokens, 0, lookup)).toEqual({});
});
