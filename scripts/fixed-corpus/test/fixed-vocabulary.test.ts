import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import {
	filterGeneralFixedContent,
	isGeneralFixedWord,
	normalizeFixedSections,
} from "../../lib/fixed-vocabulary";
import { selectThreeKeyFixed } from "../../lib/three-key-fixed";
import { rootPath } from "../../lib/paths";

test("专业词、专名和未经审阅的语料词不能因高频获准固顶", () => {
	for (const word of [
		"肺",
		"肾",
		"肝",
		"胰",
		"肪",
		"肺癌",
		"证券",
		"股票",
		"缓存",
		"软盘",
		"北京",
		"张三",
		"玄武岩",
		"斯",
		"军",
		"农",
	])
		assert.equal(isGeneralFixedWord(word), false, word);
	for (const word of [
		"费",
		"非",
		"用",
		"因为",
		"如果",
		"但是",
		"所以",
		"那么",
		"条件",
		"否则",
		"谢谢",
		"费用",
		"二十一",
		"星期一",
	])
		assert.equal(isGeneralFixedWord(word), true, word);
	assert.deepEqual(
		selectThreeKeyFixed(
			[
				{ code: "fdu", word: "肺", reading: "fei4", weight: 1e12 },
				{ code: "fdu", word: "费", reading: "fei4", weight: 20000 },
			],
			[],
		),
		new Map([["fdu", "费"]]),
	);
});

test("过滤保留非汉字入口，删除专业字后字母仍在第二、三位", () => {
	const output = filterGeneralFixedContent(
		"# 字母\nfd\t肺 F f\nfe\t费 5\nfg\t肺\n",
	);
	assert.equal(output, "# 字母\nfd\t∅ F f\nfe\t费 5\n");
	assert.equal(filterGeneralFixedContent(output), output);
});

test("补位合并同名段，重复物理码按运行时最后一行生效", () => {
	const input = "# 单字\nfd\t肥\n# 二简词\nbc\t如果\n# 单字\nfd\t费\n";
	const normalized = normalizeFixedSections(input);
	assert.equal(normalized, "# 单字\nfd\t费\n# 二简词\nbc\t如果\n");
	assert.equal(normalizeFixedSections(normalized), normalized);
});

test("数字入口在删除首字及重复生成后仍固定第二、三候选", () => {
	for (const source of ["ja\t痂 9 九\nl/\t㗊 0 零\n", "ja\t9 九\nl/\t0 零\n"]) {
		const output = filterGeneralFixedContent(source);
		assert.equal(output, "ja\t∅ 9 九\nl/\t∅ 0 零\n");
		assert.equal(filterGeneralFixedContent(output), output);
	}
});

test("全部生产固顶及备用简词候选都采用审阅后的通用字词", () => {
	for (const file of readdirSync(rootPath()).filter((name) =>
		/^snow_.*\.fixed(?:\.\d+)?\.txt$/u.test(name),
	)) {
		for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/u)) {
			if (line.startsWith("#") || !line.includes("\t")) continue;
			for (const word of line.split("\t")[1].split(" ").filter(Boolean))
				assert.ok(isGeneralFixedWord(word), `${file}: ${line}`);
		}
	}
});

test("冰雪兰道 fei 桶优先广泛使用的费，不固定器官或体态专用字", () => {
	const fixed = readFileSync(rootPath("snow_landao.fixed.txt"), "utf8");
	assert.match(fixed, /^fd\t费\r?$/mu);
	assert.doesNotMatch(fixed, /\t(?:肥|肺)(?: |\r?$)/mu);
});
