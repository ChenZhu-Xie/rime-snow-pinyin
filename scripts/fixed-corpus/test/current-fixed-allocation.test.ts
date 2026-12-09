import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	allocateShengbiWords,
	eligibleToneMultiword,
} from "../../lib/shengbi-words";
import { isCurrentGeneralFixedWord } from "../../lib/fixed-vocabulary";
import { toneMultiwordCode } from "../../lib/shengbi";
import { selectCurrentCharacters } from "../../lib/current-fixed-characters";
import { SpellingAlgebra } from "../../lib/algebra";
import { rootPath } from "../../lib/paths";
import { directShortcuts } from "../../lib/direct-shortcuts";

test("多字词只补声辅辅空槽，不挤掉合格二字词或重复占位", () => {
	const choices = allocateShengbiWords(
		new Map([["poa", [{ word: "除去", weight: 1000 }]]]),
		new Map([
			["poa", [{ word: "称得上", weight: 1e9 }]],
			["toa", [{ word: "他们是", weight: 20000 }]],
			["tov", [{ word: "他们是", weight: 20000 }]],
		]),
	);
	assert.equal(choices.get("poa")?.word, "除去");
	assert.equal(choices.size, 2);
	assert.equal(
		new Set([...choices.values()].map((e) => e.word)).size,
		choices.size,
	);
});

test("拼系多字词按本地调键取声1调2调3，不继承上游字面编码", () => {
	assert.equal(toneMultiwordCode("b", ["bu4", "ran2", "de5", "hua4"]), "bvo");
	assert.equal(toneMultiwordCode("j", ["ju4", "ti3", "de5", "shuo1"]), "juo");
	assert.equal(toneMultiwordCode("p", ["cheng1", "de5", "shang4"]), "poa");
	assert.equal(toneMultiwordCode("p", ["cheng1", "shang4"]), undefined);
});

test("八套双拼均独立选满一简且单字排除领域字并无重复占码", () => {
	const currentOnly = new Set([
		"landao",
		"lanpin",
		"liandao",
		"hedao",
		"hepin",
		"huandao",
	]);
	for (const id of [
		"landao",
		"lanpin",
		"liandao",
		"jiandao",
		"sanpin",
		"hedao",
		"hepin",
		"huandao",
	]) {
		const schema = `snow_${id}`;
		const algebra = new SpellingAlgebra(
			rootPath(`${schema}.schema.yaml`),
			"speller/algebra",
			{ derive: false },
		);
		const rows = new Map(
			readFileSync(rootPath(`${schema}.fixed.txt`), "utf8")
				.split(/\r?\n/u)
				.filter((line) => !line.startsWith("#") && line.includes("\t"))
				.map((line) => line.split("\t") as [string, string]),
		);
		const ones = selectCurrentCharacters(algebra, 1);
		assert.equal(ones.size, 21, schema);
		assert.equal(new Set(ones.values()).size, 21, schema);
		for (const [code, word] of ones)
			assert.equal(rows.get(code)?.split(" ")[0], word, schema + code);
		const seen = new Set<string>();
		for (const [code, values] of rows)
			for (const word of values.split(" ")) {
				if (!/^\p{Script=Han}+$/u.test(word)) continue;
				if (currentOnly.has(id) || [...word].length === 1)
					assert.ok(
						isCurrentGeneralFixedWord(word),
						`${schema} ${code} ${word}`,
					);
				assert.ok(!seen.has(word), `${schema} ${word} 重复占码`);
				seen.add(word);
			}
	}
});

test("领域词不能凭词频获得当前布局固顶资格", () => {
	for (const word of [
		"证券",
		"党中央",
		"社会主义",
		"刺猬",
		"兔子",
		"方丈",
		"猫",
		"狗",
	])
		assert.equal(isCurrentGeneralFixedWord(word), false, word);
	for (const word of [
		"因为",
		"普通",
		"称得上",
		"他们是",
		"不然的话",
		"具体地说",
	])
		assert.equal(isCurrentGeneralFixedWord(word), true, word);
});

test("多字补位拒绝的了结尾、低频和领域词，但允许内部轻声", () => {
	for (const word of ["知道了", "说真的", "社会主义"])
		assert.equal(
			eligibleToneMultiword({
				word,
				syllables: [...word].map(() => "de5"),
				weight: 1e9,
			}),
			false,
			word,
		);
	assert.equal(
		eligibleToneMultiword({
			word: "称得上",
			syllables: ["cheng1", "de5", "shang4"],
			weight: 46205,
		}),
		true,
	);
	assert.equal(
		eligibleToneMultiword({
			word: "称得上",
			syllables: ["cheng1", "de5", "shang4"],
			weight: 999,
		}),
		false,
	);
});

test("直接短路径计入三四字词，叠字和尾字键只计一次实际按键", () => {
	const paths = directShortcuts(
		new Map([
			["b", "不"],
			["xy", "这样"],
			["toa", "他们是"],
		]),
	);
	assert.deepEqual(
		paths.find((entry) => entry.code === "b]"),
		{ word: "不不", code: "b]", cost: 2, mechanism: "repeat" },
	);
	assert.equal(paths.find((entry) => entry.word === "这样的")?.cost, 3);
	assert.equal(paths.find((entry) => entry.word === "他们是的")?.cost, 4);
	assert.ok(!paths.some((entry) => entry.code === "xy["));
	assert.ok(
		!paths.some((entry) => entry.code === "b["),
		"自适应×是需检查实际匹配与学习结果，不能由一简字直接推断",
	);
});
