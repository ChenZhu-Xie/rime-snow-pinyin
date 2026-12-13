import { expect, test } from "bun:test";
import {
	bucketProjector,
	corpusEvaluator,
	corpusReplayRoutes,
	refineCorpusRoutes,
} from "./lib/connector-stage-benefit";
import type { ReviewSchema } from "./lib/connector-review";
import type { StageObservation } from "./lib/connector-stage-observations";

test("普通首选让位后撤销旧路径，改用备用路径并要求补验，不能沿用旧收益", () => {
	const domains = [{ id: "test", segments: ["不过"] }];
	const routes = [
		{ word: "不过", input: "bg ", cost: 3 },
		{ word: "不过", input: "bgG ", cost: 5 },
	];
	const observed = new Map<string, StageObservation>([
		[
			"bg ",
			{
				code: "bg ",
				commit: "不够",
				preedit: "",
				candidates: [],
				traceSha256: "a".repeat(64),
			},
		],
	]);
	let result = refineCorpusRoutes(domains, routes, observed);
	expect(result.values).toEqual([5]);
	expect(result.pending.map((r) => r.input)).toEqual(["bgG "]);
	observed.set("bgG ", {
		code: "bgG ",
		commit: "不过",
		preedit: "",
		candidates: [],
		traceSha256: "b".repeat(64),
	});
	result = refineCorpusRoutes(domains, routes, observed);
	expect(result.pending).toEqual([]);
	expect(result.values).toEqual([5]);
	observed.set("bgG ", { ...observed.get("bgG ")!, preedit: "残留" });
	expect(refineCorpusRoutes(domains, routes, observed).missing).toBe(1);
});

test("原生回放导出最优分段的真实路径，保持 Shift 成本与确认键分离", () => {
	const result = corpusReplayRoutes(
		[{ id: "test", segments: ["你们好"] }],
		[
			{ word: "你", input: "n ", cost: 2, kind: "natural" },
			{ word: "们", input: "me ", cost: 3, kind: "natural" },
			{ word: "好", input: "h ", cost: 2, kind: "natural" },
		],
		[
			{
				stage: "uppercase",
				code: "nM",
				cost: 4,
				fixed: true,
				candidates: [{ word: "你们", rank: 0 }],
			},
		],
	);
	expect(result.missing).toBe(0);
	expect(result.routes).toContainEqual({ word: "你们", input: "nM ", cost: 4 });
	expect(result.routes).toHaveLength(2);
});

test("不因提案补齐缺测片段而夸大收益，并保留默认别名的实际成本", () => {
	const evaluate = corpusEvaluator(
		[{ id: "test", segments: ["你是", "你好"] }],
		[
			{ word: "你", cost: 2, kind: "natural" },
			{ word: "是", cost: 2, kind: "natural" },
		],
	);
	expect(evaluate.missing).toEqual([
		{ domain: "test", index: 1, text: "你好" },
	]);
	expect(
		evaluate.evaluate([
			{
				stage: "uppercase",
				code: "nS",
				cost: 3,
				fixed: true,
				candidates: [{ word: "你是", rank: 0 }],
			},
		]).values,
	).toEqual([3]);
});
test("未知默认组合拒绝投影，不得修改[或默认字", () => {
	const c: ReviewSchema = {
		id: "test",
		codes: [],
		coreCodes: ["n"],
		menus: {},
		owners: {},
		easy: {},
		keys: { m: { default: "们", roles: [{ char: "们" }] } },
	};
	const obs = new Map<string, StageObservation>();
	expect(bucketProjector(c, obs).project("m", c.keys.m)).toBeUndefined();
	obs.set("nM", {
		code: "nM",
		commit: "",
		preedit: "nM",
		traceSha256: "a".repeat(64),
		candidates: [{ text: "你们", comment: "__们" }],
	});
	expect(
		bucketProjector(c, obs).project("m", c.keys.m)?.[0].candidates[0].word,
	).toBe("你们");
	expect(() =>
		bucketProjector(c, obs).project("m", { default: "吗", roles: [] }),
	).toThrow();
});
