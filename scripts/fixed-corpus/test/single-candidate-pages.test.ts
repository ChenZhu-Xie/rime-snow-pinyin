import { test } from "node:test";
import assert from "node:assert/strict";
import { collectCandidatePages } from "../../lib/single-candidate-pages";

test("独占编码命中目标就停止，共享编码仍按原预算翻页", () => {
	for (const target of ["乙", undefined]) {
		let page = 0;
		const pages = collectCandidatePages(
			() => ({
				page,
				pageSize: 6,
				last: page === 2,
				candidates: ["甲乙丙"[page]],
				selectKeys: "",
			}),
			() => {
				page++;
			},
			2,
			target,
		);
		assert.equal(pages.length, target ? 2 : 3);
		assert.equal(pages.at(-1)?.last, !target);
	}
});

test("保留正常页大小并按预算停止，不能假定首页就是全部候选", () => {
	let page = 0;
	const result = collectCandidatePages(
		() => ({
			page,
			pageSize: 6,
			last: page === 3,
			candidates: [String(page)],
			selectKeys: "_09876",
		}),
		() => {
			page++;
		},
		2,
	);
	assert.deepEqual(
		result.map((p) => p.page),
		[0, 1, 2],
	);
	assert.equal(result.at(-1)?.last, false);
});
test("末页停止，翻页无效必须报错", () => {
	const read = () => ({
		page: 0,
		pageSize: 6,
		last: true,
		candidates: ["字"],
		selectKeys: "",
	});
	assert.equal(collectCandidatePages(read, () => assert.fail(), 10).length, 1);
	assert.throws(
		() =>
			collectCandidatePages(
				() => ({ ...read(), last: false }),
				() => {},
				1,
			),
		/预期页/,
	);
});
