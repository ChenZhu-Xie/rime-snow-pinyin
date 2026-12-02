import { test } from "node:test";
import assert from "node:assert/strict";
import {
	singleRouteCosts,
	bestSingleRoutes,
} from "../../lib/single-route-cost";
test("两轨均计选重翻页，不可顶再加空格", () => {
	assert.deepEqual(
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 2,
			selectionKeys: 1,
			canPop: false,
		}),
		{ encoding: 6, stream: 7 },
	);
});
test("可顶字免空格，无需具体后继字或末字修正", () => {
	assert.deepEqual(
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 0,
			selectionKeys: 0,
			canPop: true,
		}),
		{ encoding: 3, stream: 3 },
	);
});
test("小鹤每字加一，不因可顶或选重而豁免", () => {
	for (const canPop of [true, false])
		for (const selectionKeys of [0, 1]) {
			const result = singleRouteCosts(
				{ encodingKeys: 3, pageKeys: 0, selectionKeys, canPop },
				{ spaceEveryCharacter: true },
			);
			assert.equal(result.stream - result.encoding, 1);
		}
});
test("短码选重参与优化，两轨可选不同路线", () => {
	const a = { encodingKeys: 3, pageKeys: 0, selectionKeys: 1, canPop: false };
	const b = { encodingKeys: 4, pageKeys: 0, selectionKeys: 0, canPop: true };
	const result = bestSingleRoutes([a, b]);
	assert.equal(result.encoding?.route, a);
	assert.equal(result.stream?.route, b);
	assert.equal(
		bestSingleRoutes([a, b], { spaceEveryCharacter: true }).stream?.keys,
		5,
	);
});
test("拒绝未指定顶功资格和非法计数", () => {
	assert.throws(() =>
		singleRouteCosts({
			encodingKeys: -1,
			pageKeys: 0,
			selectionKeys: 0,
			canPop: false,
		}),
	);
	assert.throws(() =>
		singleRouteCosts({
			encodingKeys: 1,
			pageKeys: 0,
			selectionKeys: 0,
			canPop: undefined as any,
		}),
	);
});
