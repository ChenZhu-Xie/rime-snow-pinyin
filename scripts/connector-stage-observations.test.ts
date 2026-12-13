import { expect, test } from "bun:test";
import {
	confirmedHan,
	invariantObservations,
	observedStageInputs,
	type StageObservation,
} from "./lib/connector-stage-observations";
import { allocateConnectorStages } from "./lib/connector-stage-review";
import type { ReviewSchema } from "./lib/connector-review";

const row = (
	code: string,
	commit = "",
	preedit = "",
	text?: string,
): StageObservation => ({
	code,
	commit,
	preedit,
	candidates: text ? [{ text, comment: "__是" }] : [],
	traceSha256: "a".repeat(64),
});
test("已上屏但仍有预编辑的路径不得作为完整普通输入", () => {
	expect(confirmedHan(row("abc", "你", "c"))).toBeUndefined();
	expect(confirmedHan(row("abc", "你", "", "好"))).toBeUndefined();
	expect(confirmedHan(row("abc ", "你好"))).toBe("你好");
});
test("相同最终首选不能掩盖逐键菜单的正反序漂移", () => {
	const a = row("n", "你");
	expect(() =>
		invariantObservations([a], [{ ...a, traceSha256: "b".repeat(64) }], ["n"]),
	).toThrow("漂移");
	expect(() => invariantObservations([a], [a], ["n", "h"])).toThrow("不完整");
	expect(invariantObservations([a], [a], ["n"]).size).toBe(1);
});
test("同层固定入口按真实成本占有，不由请求遍历顺序决定", () => {
	const make = (code: string, cost: number) => ({
		stage: "bracket" as const,
		code,
		cost,
		fixed: true,
		candidates: [{ word: "但是", rank: 0 }],
	});
	const slots = [make("da[", 4), make("d[", 3)];
	expect(allocateConnectorStages(slots).selected).toEqual(
		allocateConnectorStages([...slots].reverse()).selected,
	);
	expect(allocateConnectorStages(slots).selected[0].cost).toBe(3);
});
test("实测[先锁定，大写同桶候选重分配；旧固顶不得混入", () => {
	const config: ReviewSchema = {
		id: "test",
		codes: ["n"],
		coreCodes: ["n"],
		keys: {
			"[": { default: "是", roles: [{ char: "是" }], ordered: true },
			s: { default: "是", roles: [{ char: "是" }] },
		},
		menus: { "s\t是\tn": { 你是: 100, 乃是: 80 } },
		owners: {},
		easy: {},
	};
	const rows = [
		row("n", "", "n", "你"),
		row("n ", "你"),
		row(";"),
		row("; "),
		row("/"),
		row("/ "),
		row("n[", "", "n[", "你是"),
		row("n[ ", "你是"),
		row("nS", "", "nS", "你是"),
		row("nS ", "你是"),
	];
	const observed = new Map(rows.map((r) => [r.code, r]));
	const result = observedStageInputs(config, observed);
	expect(result.mismatches).toEqual([]);
	expect(result.baseline).toEqual([
		{ word: "你", cost: 2, kind: "natural", input: "n " },
	]);
	expect(
		allocateConnectorStages(result.slots).selected.map((r) => r.word),
	).toEqual(["你", "你是", "乃是"]);
	expect(() =>
		observedStageInputs(
			{ ...config, owners: { ns: { word: "乃是", cost: 3 } } },
			observed,
		),
	).toThrow("旧简词归属");
});
