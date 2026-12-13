import { expect, test } from "bun:test";
import {
	visibleConnectorIndex,
	jointMatchedSlots,
	jointOwnershipText,
} from "./lib/connector-stage-index";
import { allocateConnectorStages } from "./lib/connector-stage-review";
import type { StageObservation } from "./lib/connector-stage-observations";
import type { ReviewSchema } from "./lib/connector-review";

test("重复固定[入口仍被导出，最短归属最后写入且不改变确认成本口径", () => {
	const slots = ["d[", "do["].map((code) => ({
		stage: "bracket" as const,
		code,
		cost: code.length + 1,
		fixed: true,
		candidates: [{ word: "但是", rank: 0 }],
	}));
	const plan = allocateConnectorStages(slots);
	expect(plan.selected).toHaveLength(1);
	expect(jointOwnershipText(slots, plan.selected)).toBe(
		"do[\t但是\t3\nd[\t但是\t2\n",
	);
});

test("运行时索引只开放首个解析层，不跨层补候选", () => {
	const text = "ab\t0\t但是\t100\tpost\t-\nab\t1\t不但是\t90\tpost\ta\n";
	expect(visibleConnectorIndex(text).get("ab")).toEqual([
		{ word: "但是", tier: 0 },
	]);
	expect(() => visibleConnectorIndex("ab\t0\t但是\t100\tpre\t-\n")).toThrow();
});
test("二键[优先于单键大写；二键大写不抢单键大写，未测默认不虚构", () => {
	const config: ReviewSchema = {
		id: "test",
		codes: [],
		coreCodes: ["ab"],
		owners: {},
		easy: {},
		menus: { "s\t是\tab": { 但是: 100, 都是: 90 } },
		keys: {
			"[": { default: "是", roles: [{ char: "是" }] },
			s: { default: "是", roles: [{ char: "是" }] },
			d: { default: "地", roles: [{ char: "地" }] },
		},
	};
	const row = (
		code: string,
		commit: string,
		text?: string,
	): StageObservation => ({
		code,
		commit,
		preedit: text ? code : "",
		candidates: text ? [{ text, comment: "__是" }] : [],
		traceSha256: "a".repeat(64),
	});
	const observations = new Map(
		[row("ab[", "", "但是"), row("ab[ ", "但是")].map((r) => [r.code, r]),
	);
	const index = "ab\t0\t但是\t100\tpost\t-\nab\t0\t都是\t90\tpost\t-\n";
	const result = jointMatchedSlots(
		config,
		new Map([
			["[", index],
			["s", index],
			["d", ""],
		]),
		observations,
	);
	expect(result.missingFallbacks).toEqual(["abD"]);
	const plan = allocateConnectorStages([
		...result.slots,
		{
			stage: "uppercase",
			code: "aS",
			cost: 4,
			candidates: [
				{ word: "但是", rank: 0 },
				{ word: "都是", rank: 1 },
			],
		},
	]);
	expect(plan.selected.map((r) => [r.code, r.word])).toEqual([
		["ab[", "但是"],
		["aS", "都是"],
	]);
	expect(plan.blocked.map((r) => r.code)).toContain("abS");
	expect(() =>
		jointMatchedSlots(config, new Map([["[", ""]]), observations),
	).toThrow("索引不同");
});
