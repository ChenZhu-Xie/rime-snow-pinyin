import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { benchmarkCharacters } from "../../lib/benchmark-characters";
import { rootPath } from "../../lib/paths";

test("GB2312 按区位冻结6763字，一二级与规范交集均符合数量契约", () => {
	const rows = readFileSync(rootPath("scripts/data/gb2312-hanzi.tsv"), "utf8")
		.split(/\r?\n/u)
		.filter((line) => line && !line.startsWith("#"))
		.map((line) => line.split("\t"));
	assert.equal(rows.length, 6763);
	assert.equal(new Set(rows.map((row) => row[0])).size, 6763);
	assert.equal(new Set(rows.map((row) => row[1])).size, 6763);
	assert.equal(rows.filter((row) => row[2] === "1").length, 3755);
	assert.equal(rows.filter((row) => row[2] === "2").length, 3008);
	assert.ok(
		rows.every(
			([text, position, level]) =>
				/^\p{Script=Han}$/u.test(text) &&
				Number(position.slice(0, 2)) >= (level === "1" ? 16 : 56) &&
				Number(position.slice(0, 2)) <= (level === "1" ? 55 : 87),
		),
	);
	const standard = new Set(
		benchmarkCharacters(
			readFileSync(
				rootPath("scripts/data/benchmark-character-frequency.tsv"),
				"utf8",
			),
			8105,
			true,
		).map((row) => row.text),
	);
	assert.equal(rows.filter((row) => standard.has(row[0])).length, 6638);
	assert.ok(rows.some((row) => row[0] === "嗯"));
	assert.ok(rows.some((row) => row[0] === "矽"));
});

test("完整规范字集不按 common 筛掉嗯俩，且与通用规范字表逐字一致", () => {
	const content = readFileSync(
		rootPath("scripts/data/benchmark-character-frequency.tsv"),
		"utf8",
	);
	const rows = benchmarkCharacters(content, 8105, true);
	const standard = new Set(
		readFileSync(rootPath("scripts/data/tygf-pinyin.tsv"), "utf8")
			.trim()
			.split(/\r?\n/u)
			.map((line) => line.split("\t")[0]),
	);
	assert.equal(rows.length, 8105);
	assert.deepEqual(new Set(rows.map((row) => row.text)), standard);
	assert.equal(
		rows.findIndex((row) => row.text === "嗯"),
		109,
	);
	assert.ok(rows.some((row) => row.text === "俩"));
	const legacy = new Set(benchmarkCharacters(content).map((row) => row.text));
	assert.equal(rows.filter((row) => !legacy.has(row.text)).length, 105);
});

test("字频范围先筛常用字再排序截取，同频保持原序", () => {
	const table =
		"# 字\t频次\t音\t常用\r\n外\t999\twai4\t0\r\n乙\t2\tyi3\t1\r\n甲\t3\tjia3\t1\r\n丙\t2\tbing3\t1\r\n";
	assert.deepEqual(
		benchmarkCharacters(table, 2).map((row) => row.text),
		["甲", "乙"],
	);
	assert.deepEqual(
		benchmarkCharacters(table).map((row) => row.text),
		["甲", "乙", "丙"],
	);
});

test("冻结字集有八千个唯一常用字并按频次降序", () => {
	const rows = benchmarkCharacters(
		readFileSync(
			rootPath("scripts/data/benchmark-character-frequency.tsv"),
			"utf8",
		),
	);
	assert.equal(rows.length, 8000);
	assert.equal(new Set(rows.map((row) => row.text)).size, 8000);
	assert.ok(
		rows.every(
			(row, i) =>
				row.common && (i === 0 || rows[i - 1].frequency >= row.frequency),
		),
	);
});
