import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	neutralWordReadings,
	withNeutralReadings,
} from "../../lib/neutral-readings";
import { readCharacterDictionary } from "../../lib/dictionary";
import { getPinyin } from "../../lib/word-pinyin";
import { addExtraWords, compareWordRows } from "../../generate-word-dicts";
import { rootPath } from "../../lib/paths";
import { checkPinyinReadings } from "../../lib/pinyin-validation";

const read = (name: string) =>
	readFileSync(rootPath(name), "utf8").replace(/\r\n/gu, "\n");
const words = read("snow_pinyin.base.dict.yaml");
const characters = read("snow_pinyin.dict.yaml");
const rows = (text: string) =>
	new Map(
		text
			.split("\n")
			.filter((line) => line.includes("\t") && !line.startsWith("#"))
			.map((line) => {
				const [word, reading, weight] = line.split("\t");
				return [`${word}\t${reading}`, Number(weight)];
			}),
	);

test("轻声兼读保持既有本调与词频，所有词中读音都能在主词典中编码", () => {
	const wordRows = rows(words),
		characterRows = rows(characters);
	assert.ok(wordRows.has("包子\tbao1 zi3"));
	assert.equal(wordRows.get("包子\tbao1 zi5"), wordRows.get("包子\tbao1 zi3"));
	const syllables: string[] = [];
	for (const [word, reading, original] of neutralWordReadings()) {
		assert.equal(
			wordRows.get(`${word}\t${reading}`),
			wordRows.get(`${word}\t${original}`),
			word,
		);
		assert.ok(wordRows.has(`${word}\t${reading}`), `${word} ${reading}`);
		const codes = reading.split(" ");
		for (const [i, character] of [...word].entries()) {
			assert.ok(
				characterRows.has(`${character}\t${codes[i]}`),
				`${character} ${codes[i]}`,
			);
			syllables.push(codes[i]);
		}
	}
	checkPinyinReadings(syllables);
});

test("轻声增补可重复生成，不改写既有正文，不凭空造词", () => {
	for (const [source, kind] of [
		[words, "words"],
		[characters, "characters"],
	] as const) {
		assert.equal(withNeutralReadings(source, kind), source);
		const original = source.split("# 常用词轻声兼读")[0].trimEnd();
		assert.ok(withNeutralReadings(original, kind).startsWith(original + "\n"));
	}
	assert.throws(
		() => withNeutralReadings(words.replace(/^包子\t.*\n/gmu, ""), "words"),
		/没有对应本调词条/u,
	);
});

test("轻声词只继承对应本调的词频，其他读音不能冒充本调", () => {
	const mixed = words.replace(
		"包子\tbao1 zi3\t",
		"包子\tbao4 zi3\t9999999\n包子\tbao1 zi3\t",
	);
	assert.equal(withNeutralReadings(mixed, "words"), mixed);
	assert.throws(
		() =>
			withNeutralReadings(
				words.replace("包子\tbao1 zi3\t", "包子\tbao4 zi3\t"),
				"words",
			),
		/没有对应本调词条/u,
	);
});

test("轻声补字保留在单字词典，不改变其他词的自动注音", {
	timeout: 30000,
}, () => {
	assert.ok(readCharacterDictionary().get("元")?.includes("yuan5"));
	assert.deepEqual(getPinyin("状元府"), ["zhuang4", "yuan2", "fu3"]);
	assert.deepEqual(getPinyin("红牌楼"), ["hong2", "pai2", "lou2"]);
});

test("重建比较保留多音和重复行，区分词频、声调、音节与增删", () => {
	const shared = "行\thang2\t3";
	const previous = [
		shared,
		shared,
		"行\txing2\t1",
		"好\thao3\t2",
		"长\tzhang3\t1",
		"重\tzhong4\t2",
	];
	const generated = [
		"重\tchong2\t1",
		"长\tchang2\t1",
		"好\thao4\t2",
		"行\txing2\t2",
		shared,
		"新\txin1\t1",
	];
	assert.deepEqual(
		compareWordRows(previous.join("\r\n"), generated.join("\n")),
		{
			weight: 1,
			tone: 1,
			syllable: 1,
			mixed: 1,
			removed: 1,
			added: 1,
		},
	);
	assert.deepEqual(
		compareWordRows(
			previous.join("\n"),
			["# 注释", ...previous.reverse()].join("\r\n"),
		),
		{
			weight: 0,
			tone: 0,
			syllable: 0,
			mixed: 0,
			removed: 0,
			added: 0,
		},
	);
});

test("扩展词补录保持原位置、读音和权重，上游已有同音词条时不覆盖", () => {
	const dict = new Map([
		["行", ["xing2"]],
		["叭", ["ba5"]],
	]);
	const entries = [
		["行吧行吧", "xing2 ba5 xing2 ba5", "100"],
		["星爸星妈", "xing1 ba4 xing1 ma1", "100"],
	];
	const known = new Set<string>();
	addExtraWords(entries, dict, known);
	assert.deepEqual(entries[1], ["行叭", "xing2 ba5", "100"]);
	entries[1][2] = "123";
	addExtraWords(entries, dict, known);
	assert.equal(entries.length, 3);
	assert.equal(entries[1][2], "123");
	assert.throws(() => addExtraWords([], new Map(), new Set()), /扩展词读音/u);
});
