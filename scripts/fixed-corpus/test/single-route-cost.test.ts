import { test } from "node:test";
import assert from "node:assert/strict";
import {
	singleRouteCosts,
	bestSingleRoutes,
} from "../../lib/single-route-cost";
test("两轨都计翻页选重，选重确认不重复计费", () => {
	assert.deepEqual(
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 2,
			selectionKeys: 1,
			confirmationKeys: 0,
		}),
		{ encoding: 6, stream: 6 },
	);
	assert.throws(() =>
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 0,
			selectionKeys: 1,
			confirmationKeys: 1,
		}),
	);
});
test("首选空格只计入单字流轨，自动或顶功提交不重复收键", () => {
	assert.deepEqual(
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 0,
			selectionKeys: 0,
			confirmationKeys: 1,
		}),
		{ encoding: 3, stream: 4 },
	);
	assert.deepEqual(
		singleRouteCosts({
			encodingKeys: 3,
			pageKeys: 0,
			selectionKeys: 0,
			confirmationKeys: 0,
		}),
		{ encoding: 3, stream: 3 },
	);
});
test("有首选长码也必须比较短码选重", () => {
	const result = bestSingleRoutes([
		{ encodingKeys: 6, pageKeys: 0, selectionKeys: 0, confirmationKeys: 1 },
		{ encodingKeys: 3, pageKeys: 0, selectionKeys: 1, confirmationKeys: 0 },
	]);
	assert.equal(result.encoding?.keys, 4);
	assert.equal(result.stream?.keys, 4);
});
test("两轨可选择不同路线，末字确认不能强行免费", () => {
	const a = {
		encodingKeys: 3,
		pageKeys: 0,
		selectionKeys: 0,
		confirmationKeys: 2,
	};
	const b = {
		encodingKeys: 3,
		pageKeys: 0,
		selectionKeys: 1,
		confirmationKeys: 0,
	};
	const result = bestSingleRoutes([a, b]);
	assert.equal(result.encoding?.route, a);
	assert.equal(result.stream?.route, b);
});
