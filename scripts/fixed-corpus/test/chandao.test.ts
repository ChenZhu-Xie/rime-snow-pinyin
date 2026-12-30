import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { SpellingAlgebra } from "../../lib/algebra";
import { loadAuxiliarySemantics } from "../../lib/auxiliary-semantics";
import {
	initialPairCodes,
	pronunciationCodes,
} from "../../lib/benchmark-schemes";
import { rootPath } from "../../lib/paths";
import { readShenyunHints } from "../../lib/shenyun-hints";

const read = (path: string) => readFileSync(rootPath(path), "utf8");
const mapping = JSON.parse(read("config/snow-chandao-mapping.json")) as {
	id: string;
	referenceTonedCodes: Record<string, string>;
	shapeKeysByMeaning: string;
	toneKeysByTone: string;
	toneDigitsByShapeMeaning: string;
};
const algebra = new SpellingAlgebra(
	rootPath("snow_chandao.schema.yaml"),
	"shenyun_algebra",
);

test("蝉道逐条复现 RP75 的 1407 个带调音节及 64 个研究空桶", () => {
	assert.equal(mapping.id, "T2330-COL10-M11-D1-RP75");
	assert.equal(Object.keys(mapping.referenceTonedCodes).length, 1407);
	for (const [reading, expected] of Object.entries(mapping.referenceTonedCodes))
		assert.equal(algebra.apply(reading), expected, reading);
	assert.equal(
		23 * 30 - new Set(Object.values(mapping.referenceTonedCodes)).size,
		64,
	);
	const semantics = loadAuxiliarySemantics("21x26");
	assert.equal(
		mapping.shapeKeysByMeaning.toLowerCase(),
		semantics.shapeKeysByMeaning,
	);
	assert.equal(mapping.toneKeysByTone.toLowerCase(), semantics.toneKeysByTone);
	assert.equal(mapping.toneDigitsByShapeMeaning, "42310");
});
test("蝉道用 21/21/13 取辅，SBS 与大写续写共存，换辅只增加完整六码", () => {
	for (const [word, reading, code] of [
		["冰雪", "bing1 xue3", "bcxoeo"],
		["今天", "jin1 tian1", "jbt,ei"],
		["飞机", "fei1 ji1", "f.jvea"],
		["输入法", "shu1 ru4 fa3", "krfwue"],
		["输入法", "shu1 ru4 fa3", "kufeoa"],
		["人工智能", "ren2 gong1 zhi4 neng2", "rgsniu"],
		["科学发展观", "ke1 xue2 fa1 zhan3 guan1", ";xfsG"],
		["托", "tuo1", "tmiuue"],
		["托", "tuo1", "tmuiue"],
	])
		assert.ok(
			pronunciationCodes("chandao", word, reading.split(" ")).some(
				(c) => c.code === code,
			),
			word + code,
		);
	assert.deepEqual(
		initialPairCodes("chandao", "一样", ["yi1", "yang4"]).map((c) => c.code),
		["yy", "yye"],
	);
});
test("蝉道运行时只在 50 个声声空桶分配简词，不占用合法的声韵位置", () => {
	const { vacant, vacantAA } = readShenyunHints("snow_chandao");
	assert.equal(vacant.length, 53);
	assert.equal(vacantAA.length, 50);
	assert.deepEqual(
		vacant.filter((code) => /[.,]/.test(code)),
		["r."],
	);
	const words = new Set<string>();
	for (const line of read("snow_chandao.fixed.txt").split(/\r?\n/)) {
		const [code, values] = line.split("\t");
		const text = values?.split(" ")[0];
		if (!text || [...text].length < 2) continue;
		assert.ok(vacantAA.includes(code.slice(0, 2)), line);
		assert.ok(!words.has(text), line);
		words.add(text);
	}
	assert.equal(words.size, 299);
});

test("蝉道高频二码分流后保留原字首形，重复首选让给三码", () => {
	const fixed = new Map(
		read("snow_chandao.fixed.txt")
			.split(/\r?\n/u)
			.map((line) => line.split("\t") as [string, string]),
	);
	for (const [code, word] of Object.entries({
		bi: "版",
		bie: "板",
		to: "腿",
		toi: "铁",
		"w.": "微",
		"w.u": "危",
		"s;i": "众",
		hie: "环",
		lle: "列",
		hpo: "恒",
	}))
		assert.equal(fixed.get(code), word, code);
});
test("蝉道后备匹配字必须实际承担短连字首选", () => {
	const keys = JSON.parse(read("config/connector-trial.json")).schemas
		.snow_chandao.keys;
	const firsts = new Map(
		read("lua/snow/connector_firsts/snow_chandao.txt")
			.trim()
			.split(/\r?\n/u)
			.map((line) => line.split("\t") as [string, string])
			.filter(([code]) => code.length === 2 && !code.endsWith("[")),
	);
	assert.equal(firsts.size, 529);
	for (const key of Object.keys(keys)) {
		const suffix = key.toUpperCase().replace(";", ":").replace("/", "?");
		const words = [...firsts]
			.filter(([code]) => code.endsWith(suffix))
			.map(([, word]) => word);
		for (const role of keys[key].fallbackRoles ?? [])
			assert.ok(
				words.some((word) => word.endsWith(role.char)),
				suffix + role.char,
			);
	}
});
