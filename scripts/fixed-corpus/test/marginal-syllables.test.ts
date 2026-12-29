import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SpellingAlgebra } from "../../lib/algebra";
import { loadVacancyFallbackSyllables } from "../../lib/runtime-vacancy";
import { readCharacterDictionary, readDictionary } from "../../lib/dictionary";
import { rootPath } from "../../lib/paths";
import {
	checkPinyinReadings,
	SYLLABLE_PATTERNS,
} from "../../lib/pinyin-validation";

const marginal = /^(hm|hng|m|n|ng|ê)[1-5]$/u;
const dictionary = readDictionary(rootPath("snow_pinyin.dict.yaml"));
// 顺序：ng4、m2、hng5、hm5、ê2、n2。独立于生成器的映射期望。
const expected: Record<string, string[]> = {
	snow_jiandao: ["xr", "xm", "hr", "hm", "xw", "xn"],
	snow_sanpin: ["xra", "xmv", "hro", "hmo", "xwv", "xnv"],
	snow_zhudao: ["rr", "rm", "hr", "hm", "re", "rj"],
	snow_zhupin: ["rra", "rmv", "hro", "hmo", "rev", "rjv"],
	snow_landao: ["rt", "rm", "ht", "hm", "ry", "rl"],
	snow_lanpin: ["rta", "rmv", "hto", "hmo", "ryv", "rlv"],
	snow_hedao: ["jj", "jm", "hj", "hm", "jc", "jd"],
	snow_hepin: ["jj", "jm", "hj", "hm", "jc", "jd"],
	snow_liandao: ["ce", "ck", "hc", "hm", "cl", "ck"],
	snow_huandao: ["rl", "ri", "hm", "hn", "ro", "ri"],
};

test("八套双拼保留原独立鼻音和 ê 的入口，并按各自布局生成完整音码", () => {
	for (const { schema, key, pattern } of SYLLABLE_PATTERNS) {
		if (!expected[schema]) continue;
		const algebra = new SpellingAlgebra(rootPath(`${schema}.schema.yaml`), key);
		assert.deepEqual(
			["ng4", "m2", "hng5", "hm5", "ê2", "n2"].map((p) => algebra.apply(p)),
			expected[schema],
			schema,
		);
		for (const syllable of ["hm", "hng", "m", "n", "ng", "ê"]) {
			for (const tone of "12345") {
				const reading = syllable + tone;
				const codes = algebra.applyAll(reading);
				assert.ok(codes.length > 0, `${schema} ${reading}`);
				assert.ok(
					codes.every((code) => pattern.test(code)),
					`${schema} ${reading}`,
				);
				// 普通多字词边界同样生效，不只接受输入为单个音节的情况。
				assert.equal(
					algebra.apply(`ma1 ${reading}`).split(" ").at(-1),
					algebra.apply(reading),
				);
			}
		}
		for (const tone of "12345") {
			assert.equal(
				algebra.apply(`ê${tone}`),
				algebra.apply(`ei${tone}`),
				`${schema} ê 与 ei 共用入口`,
			);
		}
	}
});

test("全部发布方案完整校验词典读音，76 个受影响字与18个原先失去入口的字均有编码", () => {
	const result = checkPinyinReadings(dictionary.map(([, reading]) => reading));
	assert.ok(result.schemes.every(({ excluded }) => excluded.length === 0));
	const affected = new Set(
		dictionary.filter(([, p]) => marginal.test(p)).map(([ch]) => ch),
	);
	assert.equal(affected.size, 76);
	const previouslyLost = [..."𠔅𠨳𡈫𡿃𤦩𥈭𥶃𥼳𦷖𧛊𨅿𨉟𨜝𨫃𨬆𨱂𩝇𩰈"];
	assert.equal(previouslyLost.length, 18);
	for (const { schema, key } of SYLLABLE_PATTERNS) {
		if (!expected[schema]) continue;
		const algebra = new SpellingAlgebra(rootPath(`${schema}.schema.yaml`), key);
		for (const ch of affected) {
			const readings = dictionary
				.filter(([text]) => text === ch)
				.map(([, p]) => p);
			assert.ok(
				readings.some((p) => algebra.applyAll(p).length > 0),
				`${schema} ${ch}`,
			);
		}
		for (const ch of previouslyLost) assert.ok(affected.has(ch), ch);
	}
});

test("八套双拼的1694种普通读音及全部完整 derive 分支保持改动前编码", () => {
	const baseline = JSON.parse(
		readFileSync(
			rootPath("scripts/data/marginal-syllable-baseline.json"),
			"utf8",
		),
	) as Array<{ schema: string; key: string; count: number; sha256: string }>;
	const readings = [...new Set(dictionary.map(([, p]) => p))]
		.filter((p) => !p.startsWith("~") && !marginal.test(p))
		.sort();
	for (const { schema, key, count, sha256 } of baseline) {
		const algebra = new SpellingAlgebra(rootPath(`${schema}.schema.yaml`), key);
		assert.equal(readings.length, count);
		assert.equal(
			createHash("sha256")
				.update(
					JSON.stringify(readings.map((p) => [p, algebra.applyAll(p).sort()])),
				)
				.digest("hex"),
			sha256,
			schema,
		);
	}
});

test("嗯按原 ng4 字音权重取得八套方案二简，完整带调入口和二的数字别名同时保留", () => {
	for (const [schema, codes] of Object.entries(expected)) {
		const rows = new Map(
			readFileSync(rootPath(`${schema}.fixed.txt`), "utf8")
				.split(/\r?\n/u)
				.filter((line) => !line.startsWith("#") && line.includes("\t"))
				.map((line) => line.split("\t") as [string, string]),
		);
		assert.equal(rows.get(codes[0].slice(0, 2))?.split(" ")[0], "嗯", schema);
		const er = [...rows].find(([, text]) => text.split(" ")[0] === "二");
		assert.ok(er, `${schema} 二仍有固定入口`);
		assert.ok(
			er[1].split(" ").includes("2"),
			`${schema} 数字2跟随二的当前入口`,
		);
	}
});

test("经典声韵与 21×26 声母排除五辅键，21×26 韵母仍允许五辅键", () => {
	for (const { schema, pattern } of SYLLABLE_PATTERNS) {
		if (schema === "snow_sanpin" || schema === "snow_jiandao") {
			const end = schema === "snow_sanpin" ? "o" : "";
			for (const key of "aviuo") {
				assert.ok(!pattern.test(key + "b" + end));
				assert.ok(!pattern.test("b" + key + end));
			}
		} else if (["snow_hedao", "snow_hepin", "snow_huandao"].includes(schema)) {
			for (const key of "aeuio") {
				assert.ok(!pattern.test(key + "b"));
				assert.ok(pattern.test("b" + key));
			}
		}
	}
});

test("两套调辅方案只保留实际空桶中的轻声字母全码", () => {
	const fallback = loadVacancyFallbackSyllables();
	const readings = [
		...new Set([...readCharacterDictionary().values()].flat()),
	].filter((r) => !fallback.has(r.replace(/[1-5]$/u, "")));
	for (const [schema, count] of [
		["snow_sanpin", 11],
		["snow_lanpin", 7],
	] as const) {
		const path = rootPath(schema + ".schema.yaml");
		const algebra = new SpellingAlgebra(path, "vacancy/canonical_format");
		const occupied = new Set(readings.map((r) => algebra.apply(r).slice(0, 2)));
		const fixed = readFileSync(rootPath(schema + ".fixed.txt"), "utf8");
		const letters = [...fixed.matchAll(/^([a-z]{2}o)\t[A-Z] /gmu)].map(
			(m) => m[1],
		);
		assert.equal(letters.length, 26);
		const expected = letters.filter((code) => !occupied.has(code.slice(0, 2)));
		assert.equal(expected.length, count);
		const pattern = new RegExp(
			readFileSync(path, "utf8").match(
				/translator\/reserved_letter_pattern:\s*"([^"]+)"/u,
			)![1],
		);
		for (const code of letters)
			for (const key of "ivuao") {
				const input = code.slice(0, 2) + key;
				assert.equal(
					pattern.test(input),
					expected.includes(input),
					schema + "/" + input,
				);
			}
	}
});
