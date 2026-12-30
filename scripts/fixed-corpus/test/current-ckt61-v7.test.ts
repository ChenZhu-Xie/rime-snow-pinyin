import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ALL_BENCHMARK_SCHEMES } from "../../lib/benchmark-schemes";
import {
	currentV7Metrics,
	loadCurrentV7,
	scoreV7,
	validateCurrentV7,
} from "../../lib/current-ckt61-v7";
import { currentLayoutIds } from "../../lib/current-layout-benchmark";
import { rootPath } from "../../lib/paths";

const data = loadCurrentV7();
const near = (a: number, b: number) =>
	assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);

test("v7 绑定现行十二套方案、辅序和键域轨权，保留缺测参考", () => {
	validateCurrentV7(data, currentLayoutIds);
	const contract = JSON.parse(
		readFileSync(rootPath("scripts/data/ckt61-contract.json"), "utf8"),
	);
	assert.equal(Object.keys(data.members).length, 12);
	// R11 的 23×23 两组沿用相应 21×21 的冻结轨权。
	for (const [id, member] of Object.entries(data.members)) {
		const scheme = ALL_BENCHMARK_SCHEMES.find((scheme) => scheme.id === id)!;
		assert.equal(member.schema, scheme.schemaId);
		assert.equal(member.policy, scheme.auxiliaryOrder);
		assert.deepEqual(
			member.q,
			contract.profiles[member.profile.replace("23x23-", "21x21-")].q,
		);
		assert.deepEqual(
			member.tracks.map((track) => track.tasks),
			[6244, 132695, 72926, 77672, 77263],
		);
	}
	assert.deepEqual(data.missing, { B04: "来源未发布同口径 v7 五轨统计" });
	for (const values of Object.values(currentV7Metrics(data)))
		assert.equal(values.B04, null);
});

test("v7 默认与费用倍率复算和页面独立发布值一致", () => {
	for (const [id, expected] of Object.entries({
		"rc26-shape": [
			8.765968592125857, 8.5932374116351, 8.507958128457602, 8.426700561449758,
		],
		"rc26-tone": [
			8.863203335965064, 8.725517143133368, 8.662502975117338,
			8.609558707688947,
		],
		liandao: [
			9.080426086358633, 8.847927053957003, 8.689242047798338,
			8.483301438134822,
		],
		huandao: [
			8.321061067980217, 7.862209202281787, 7.563569729600078,
			7.185562419826613,
		],
	}))
		for (const [index, factor] of [1, 2, 3, 5].entries())
			near(scoreV7(data.members[id], data.references, factor), expected[index]);
	near(data.members["oc21-shape"].score, 9.410572580062231);
	near(data.members["oc21-tone"].score, 9.56460059585509);
	near(currentV7Metrics(data).cktV61.OC21!, 9.48758658795866);
});

test("每个键域及费用倍率重算经典参考，布局列在最终成员分数后平均", () => {
	for (const member of Object.values(data.members))
		for (const factor of [1, 2, 3, 5]) {
			const referenceScores = Object.values(data.references).map((reference) =>
				scoreV7(
					{ q: member.q, tracks: reference.tracks },
					data.references,
					factor,
				),
			);
			near((referenceScores[0] + referenceScores[1]) / 2, 10);
		}
	for (const [index, values] of Object.values(
		currentV7Metrics(data),
	).entries()) {
		const factor = [1, 2, 3, 5][index];
		near(values.S005!, 10);
		near(
			values.RC26!,
			(data.members["rc26-shape"].scenarios[factor] +
				data.members["rc26-tone"].scenarios[factor]) /
				2,
		);
	}
});

test("不接受旧布局、错误费用、缺轨或错误归一化的 v7 快照", () => {
	for (const mutate of [
		(copy: typeof data) => {
			copy.members.liandao.layout = "CR-REF-7e650f7a4c";
		},
		(copy: typeof data) => {
			copy.members.huandao.tracks.pop();
		},
		(copy: typeof data) => {
			copy.members.liandao.feeComponents[0][0] += 1;
		},
		(copy: typeof data) => {
			copy.members.liandao.q[0] += 0.1;
		},
		(copy: typeof data) => {
			copy.members.liandao.scenarios[2] += 0.01;
		},
	]) {
		const copy = structuredClone(data);
		mutate(copy);
		assert.throws(() => validateCurrentV7(copy, currentLayoutIds));
	}
});
