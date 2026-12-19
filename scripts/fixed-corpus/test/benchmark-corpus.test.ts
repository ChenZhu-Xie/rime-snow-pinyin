import assert from "node:assert/strict";
import test from "node:test";
import {
	benchmarkTargetWords,
	corpusDictionaryLines,
} from "../../lib/benchmark-corpus";
import { optimizeBenchmarkLine } from "../../lib/benchmark-paths";

test("长文保留全部单字占码及目标多读音，跳过无关词", () => {
	const lines = [
		"甲\tjia3",
		"𦭜\tzhi1",
		"无关\twu2 guan1",
		"行长\thang2 zhang3",
		"行长\txing2 chang2",
	];
	assert.deepEqual(
		[
			...corpusDictionaryLines(
				"# header\n" + lines.join("\r\n"),
				new Set(["行长"]),
			),
		],
		[lines[0], lines[1], lines[3], lines[4]],
	);
	const words = benchmarkTargetWords(["𦭜甲乙丙丁戊己庚辛壬癸一二"]);
	assert.ok(words.has("𦭜甲乙丙丁戊己庚辛壬癸一"));
	assert.ok(!words.has("𦭜甲乙丙丁戊己庚辛壬癸一二"));
});

test("三类方案共用无人工分词排除的子串域，长词可独立竞争最优路径", () => {
	const words = benchmarkTargetWords(["自主创新与数字化转型，持续投入。"]);
	for (const word of ["数字化", "数字化转型", "与数字", "化转型"])
		assert.ok(words.has(word), word);
	assert.ok(!words.has("型，持"));
	const alternatives = new Map(
		[...words].map((word) => [
			word,
			[
				{
					word,
					displayCode: "abc",
					rawCode: "abc",
					keyCost: 3,
					instant: true,
					popppable: false,
					source: "普通码",
					shift: 0,
					selectionCount: 0,
				},
			],
		]),
	);
	assert.deepEqual(
		optimizeBenchmarkLine("数字化转型", alternatives).tokens.map((t) => t.word),
		["数字化转型"],
	);
});
