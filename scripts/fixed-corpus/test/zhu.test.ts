import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "js-yaml";
import { SpellingAlgebra } from "../../lib/algebra";
import { loadAuxiliarySemantics } from "../../lib/auxiliary-semantics";
import {
	directOutputCodes,
	suffixOutputCodes,
} from "../../lib/benchmark-schemes";
import { rootPath } from "../../lib/paths";
import { loadVacancyFallbackSyllables } from "../../lib/runtime-vacancy";
import { readDictionary } from "../../lib/dictionary";

const read = (file: string) => readFileSync(rootPath(file), "utf8");
const shape = new SpellingAlgebra(
	rootPath("snow_zhudao.schema.yaml"),
	"speller/algebra",
	{ derive: false },
);
const tone = new SpellingAlgebra(
	rootPath("snow_zhupin.schema.yaml"),
	"sanpin_algebra",
);
test("冰雪竹道与冰雪竹拼共用 C1 无调主码，399 音节由 355 桶扩至 388 桶", () => {
	const m = JSON.parse(read("config/shenyun-23x23-mapping.json"));
	assert.equal(m.id, "cde16cd0e256");
	assert.equal(
		Object.values(m.finalMap).join(""),
		"LKNMZSEJRPFLPJQCBTDGGDWHCT/Q;XY;RK/",
	);
	assert.equal(
		"b c ch d f g h j k l m n p q r s sh t x z A E O W Y zh"
			.split(" ")
			.map((k) => m.initialMap[k])
			.join("")
			.toLowerCase(),
		"bc;dfghj/lmnpqrsetxzrrrwyk",
	);
	assert.equal(
		loadAuxiliarySemantics("23x23").toneDigitsByShapeMeaning,
		"42310",
	);
	const old = JSON.parse(read("docs/shenyun-10aaf1dda23f-mapping.json"));
	const common = Object.keys(old.codes).filter(
		(x) => !old.derivedSyllables.includes(x),
	);
	assert.equal(common.length, 399);
	assert.equal(new Set(common.map((x) => old.codes[x])).size, 355);
	const codes = common.map((x) => shape.apply(x + "1"));
	assert.equal(new Set(codes).size, 388);
	assert.equal(
		codes.filter((x) => codes.indexOf(x) !== codes.lastIndexOf(x)).length,
		22,
	);
	for (const [i, x] of common.entries())
		for (const [j, key] of [..."ivuao"].entries()) {
			assert.equal(shape.apply(x + (j + 1)), codes[i]);
			assert.equal(tone.apply(x + (j + 1)), codes[i] + key);
		}
});
test("运行时空桶与字母通道按实际主码区分，符号键不能充当尾字", () => {
	const fallback = loadVacancyFallbackSyllables();
	const occupied = new Set(
		readDictionary(rootPath("snow_pinyin.dict.yaml"))
			.map(([, reading]) => reading)
			.filter((y) => /^[a-zê]+[1-5]$/.test(y) && !fallback.has(y.slice(0, -1)))
			.map((y) => shape.apply(y)),
	);
	assert.equal(529 - occupied.size, 136);
	const audit = JSON.parse(read("config/shengbi-shortcuts.json")).schemas;
	for (const id of ["zhudao", "zhupin"] as const) {
		assert.deepEqual(directOutputCodes(id), []);
		assert.deepEqual(suffixOutputCodes(id), []);
		const schema = "snow_" + id;
		const settings = load(read(schema + ".schema.yaml")) as {
			patch: Record<string, string>;
		};
		assert.equal(
			["word", "three_word", "four_word"]
				.map((k) => settings.patch["translator/" + k + "_auxiliary_order"])
				.join("/"),
			id === "zhudao" ? "12/231/23" : "12/213/41",
		);
		const { initialPairs, words, characters, vacantWordCodes } = audit[schema];
		for (const code of Object.keys(initialPairs))
			assert.ok(!occupied.has(code.slice(0, 2)), code);
		assert.equal(Object.keys(characters).length, 115);
		assert.equal(Object.keys(words).length + vacantWordCodes.length, 575);
		const owners = [...Object.values(initialPairs), ...Object.values(words)];
		assert.equal(new Set(owners).size, owners.length);
		if (id === "zhupin") {
			const reserved = new RegExp(
				settings.patch["translator/reserved_letter_pattern"],
			);
			for (const line of read(schema + ".fixed.txt").split(/\r?\n/u)) {
				const [code, text] = line.split("\t");
				if (!/^[A-Z] [a-z]$/u.test(text ?? "")) continue;
				assert.equal(
					reserved.test(code),
					!occupied.has(code.slice(0, 2)),
					code,
				);
				assert.equal(initialPairs[code], undefined);
			}
		}
	}
});
