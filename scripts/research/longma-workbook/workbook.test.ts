import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

import { parseLongmaWorkbook } from "../../fixed-corpus/longma";
import type { ParseContext } from "../../fixed-corpus/types";

const context: ParseContext = {
	sourceId: "longma",
	family: "longma",
	sourcePath: "fixture",
	sourceRevision: "fixture-revision",
};

test("Longma workbook extracts ranked one- and two-code candidates", () => {
	// 工作簿依赖只安装在独立研究目录，常规 CI 仍检查此测试的类型。
	const { utils, write } = createRequire(import.meta.url)(
		"./node_modules/xlsx",
	) as {
		utils: {
			book_new(): object;
			aoa_to_sheet(rows: unknown[][]): object;
			book_append_sheet(book: object, sheet: object, name: string): void;
		};
		write(
			book: object,
			options: { type: "buffer"; bookType: "xlsx" },
		): Uint8Array;
	};
	const rows = Array.from({ length: 32 }, () => Array<unknown>(27).fill(null));
	rows[0][0] = "一级简码";
	rows[1][1] = "q";
	rows[1][2] = "w";
	rows[2][1] = "啊";
	rows[3][1] = "爱";
	rows[4][0] = "二级简码";
	rows[5][1] = "q";
	rows[5][2] = "w";
	rows[6][0] = "q";
	rows[6][1] = "嗷嗷\n安安";
	rows[6][2] = "奥\n安排";
	const workbook = utils.book_new();
	utils.book_append_sheet(workbook, utils.aoa_to_sheet(rows), "键盘布局");
	const buffer = write(workbook, { type: "buffer", bookType: "xlsx" });

	const result = parseLongmaWorkbook(buffer, context);
	assert.deepEqual(
		result.records.map(({ word, originalCode, rank, category, metadata }) => ({
			word,
			code: originalCode,
			rank,
			category,
			role: metadata.evidenceRole,
		})),
		[
			{ word: "啊", code: "q", rank: 1, category: "single", role: "shortcut" },
			{ word: "爱", code: "q", rank: 2, category: "single", role: "shortcut" },
			{
				word: "嗷嗷",
				code: "qq",
				rank: 1,
				category: "erjian",
				role: "shortcut",
			},
			{
				word: "安安",
				code: "qq",
				rank: 2,
				category: "erjian",
				role: "shortcut",
			},
			{ word: "奥", code: "qw", rank: 1, category: "single", role: "shortcut" },
			{
				word: "安排",
				code: "qw",
				rank: 2,
				category: "erjian",
				role: "shortcut",
			},
		],
	);
});
