import { expect, test } from "bun:test";
import {
	allocateConnectorStages,
	evaluateConnectorStages,
	type StageSlot,
} from "./lib/connector-stage-review";
const slot = (
	stage: StageSlot["stage"],
	code: string,
	cost: number,
	words: string[],
	fixed = false,
): StageSlot => ({
	stage,
	code,
	cost,
	candidates: words.map((word, rank) => ({ word, rank })),
	fixed,
});

test("固定[语义不得作为可移动候选重筛", () => {
	expect(() =>
		allocateConnectorStages([slot("bracket", "b[", 3, ["便是", "边上"])]),
	).toThrow("固定语义");
});

test("匹配桶全部让位仍保留原首选，不把未分配入口视为删除", () => {
	const result = evaluateConnectorStages(
		[
			slot("bracket", "abcd[", 6, ["你是"], true),
			{ ...slot("uppercase", "nS", 4, []), unassignedWord: "你是" },
		],
		[],
		["你是"],
	);
	expect(result.blocked.some((entry) => entry.code === "nS")).toBe(true);
	expect(result.segments[0].uppercase).toBe(4);
});

test("同层较长默认追加不反抢较短匹配入口，同成本仍保留固定组合", () => {
	const result = allocateConnectorStages([
		slot("uppercase", "abM", 5, ["你们"], true),
		slot("uppercase", "nM", 4, ["你们", "农民"]),
		slot("uppercase", "cdM", 5, ["他们", "她们"]),
		slot("uppercase", "efM", 5, ["他们"], true),
	]);
	expect(result.selected.map((r) => [r.code, r.word])).toEqual([
		["nM", "你们"],
		["efM", "他们"],
		["cdM", "她们"],
	]);
	expect(result.blocked.some((r) => r.code === "abM")).toBe(true);
});

test("默认组合归属受前层约束，但实际仍存在的便宜路径不能从计分中消失", () => {
	const result = evaluateConnectorStages(
		[
			slot("bracket", "abcd[", 6, ["你是"], true),
			slot("uppercase", "nS", 4, ["你是"], true),
		],
		[],
		["你是"],
	);
	expect(result.selected[0].stage).toBe("bracket");
	expect(result.blocked[0].code).toBe("nS");
	expect(result.segments[0]).toMatchObject({
		before: 6,
		uppercase: 4,
		uppercaseGain: 2,
	});
});

test("大写优先于更便宜的二简，后层不能反抢或改变前层", () => {
	const early = [slot("uppercase", "nW", 4, ["你有", "宁愿"])];
	const later = [
		slot("two", "nw", 3, ["你有", "宁愿"]),
		slot("three", "nwa", 4, ["宁愿", "能够"]),
	];
	const result = allocateConnectorStages([...later, ...early]);
	expect(result.selected.map((r) => [r.code, r.word])).toEqual([
		["nW", "你有"],
		["nw", "宁愿"],
		["nwa", "能够"],
	]);
	expect(result.selected[0]).toEqual(
		allocateConnectorStages(early).selected[0],
	);
});
test("前层逐层保留；大写不能跨过[抢词，也不能借空槽跨桶", () => {
	const result = allocateConnectorStages([
		slot("one", "h", 2, ["和"], true),
		slot("auxiliary", "ha", 2, ["和", "会"]),
		slot("bracket", "b[", 3, ["便是"], true),
		slot("uppercase", "bS", 4, ["便是", "不是"]),
		slot("uppercase", "xS", 4, ["便是"]),
		slot("two", "hh", 3, ["会", "和", "合"]),
	]);
	expect(result.selected.map((r) => r.word)).toEqual([
		"和",
		"会",
		"便是",
		"不是",
		"合",
	]);
	expect(result.blocked.some((r) => r.code === "xS")).toBe(true);
});
test("固定默认追加被占时报告冲突，不合成另一个尾字或抢前层", () => {
	const result = allocateConnectorStages([
		slot("bracket", "n[", 3, ["你是"], true),
		slot("uppercase", "nS", 4, ["你是"], true),
	]);
	expect(result.selected).toHaveLength(1);
	expect(result.blocked[0].code).toBe("nS");
});
test("现有二三简只作迁移参考，自然普通路径仍进入省键基线", () => {
	const result = evaluateConnectorStages(
		[slot("uppercase", "nM", 4, ["你们"])],
		[
			{ word: "你", cost: 2, kind: "natural" },
			{ word: "们", cost: 3, kind: "natural" },
			{ word: "你们", cost: 2, kind: "existing-fixed" },
		],
		["你们", "你丁"],
	);
	expect(result.segments[0].uppercaseGain).toBe(1);
	expect(result.segments[1].uppercaseGain).toBeNull();
	const natural = evaluateConnectorStages(
		[slot("uppercase", "nM", 4, ["你们"])],
		[{ word: "你们", cost: 3, kind: "natural" }],
		["你们"],
	);
	expect(natural.segments[0].uppercaseGain).toBe(0);
	expect(natural.selected[0].word).toBe("你们");
});
