import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { firstShapeKey, maximumProduct } from "../../lib/shengbi";
import { SpellingAlgebra } from "../../lib/algebra";
import { rootPath } from "../../lib/paths";
import {
	ALL_BENCHMARK_SCHEMES,
	pronunciationCodes,
} from "../../lib/benchmark-schemes";

const read = (file: string) => readFileSync(rootPath(file), "utf8");
const audit = JSON.parse(read("config/shengbi-shortcuts.json")) as {
	schemas: Record<
		string,
		{
			characters: Record<string, string>;
			fallbackCharacters: Record<string, string>;
			strokeCodes?: string[];
			words: Record<string, string>;
			coveredWithinThreeKeys: Record<string, string>;
			vacantWordCodes: string[];
		}
	>;
};

test("五套 21×21 的 630 区按真实可用词分配；联合去重后的空槽保持空置", () => {
	for (const [schema, data] of Object.entries(audit.schemas)) {
		assert.equal(
			Object.keys(data.characters).length,
			schema.startsWith("snow_zhu")
				? 115
				: schema === "snow_liudao"
					? 114
					: 105,
			schema,
		);
		assert.equal(
			new Set(data.vacantWordCodes).size,
			data.vacantWordCodes.length,
		);
		for (const code of data.vacantWordCodes) {
			assert.match(code, /^[bpmfdtnlgkhjqxzcsrywe;/][aiouv]{2}$/u);
			assert.equal(data.words[code], undefined, `${schema}: ${code}`);
			assert.equal(
				data.fallbackCharacters[code],
				undefined,
				`${schema}: ${code}`,
			);
		}
		assert.equal(
			Object.keys(data.words).length +
				Object.keys(data.fallbackCharacters).length +
				data.vacantWordCodes.length,
			["snow_liudao", "snow_zhudao", "snow_zhupin"].includes(schema)
				? 575
				: 525,
			schema,
		);
	}
});
test("冰雪三拼保留二简「仔细」，声辅辅「在建」避开同音同调的「再见」", () => {
	const fixed = read("snow_sanpin.fixed.txt");
	assert.match(fixed, /^zx\t仔细$/mu);
	assert.equal(audit.schemas.snow_sanpin.words.zaa, "在建");
	assert.match(fixed, /^zaa\t在建$/mu);
});

const strokes = new Map<string, Set<string>>();
for (const line of read("snow_bihua.dict.yaml").split(/\r?\n/u)) {
	const [word, code] = line.split("\t");
	if (!code) continue;
	const tags = code.replace(/[1-5]/gu, "");
	if (tags && !tags.includes("G")) continue;
	const values = strokes.get(word) ?? new Set<string>();
	values.add(code[0]);
	strokes.set(word, values);
}
const readings = new Map<string, string[]>();
const wordWeights = new Map<string, number>();
for (const file of ["base", "ext", "user"]) {
	for (const line of read(`snow_pinyin.${file}.dict.yaml`).split(/\r?\n/u)) {
		const [word, , weight] = line.split("\t");
		if (/^\p{Script=Han}{2,4}$/u.test(word) && Number.isFinite(Number(weight)))
			wordWeights.set(
				word,
				Math.max(wordWeights.get(word) ?? 0, Number(weight)),
			);
	}
}
for (const line of read("snow_pinyin.dict.yaml").split(/\r?\n/u)) {
	const [word, reading, weight] = line.split("\t");
	if (!reading || Number(weight) <= 2) continue;
	const values = readings.get(word) ?? [];
	values.push(reading);
	readings.set(word, values);
}
for (const scheme of ALL_BENCHMARK_SCHEMES.filter(
	(scheme) => scheme.capacity === "21x21" || scheme.capacity === "23x23",
)) {
	const rows = new Map(
		read(scheme.fixedFile)
			.split(/\r?\n/u)
			.filter((line) => !line.startsWith("#") && line.includes("\t"))
			.map((line) => {
				const [code, text] = line.split("\t");
				return [code, text.split(" ")];
			}),
	);
	const data = audit.schemas[scheme.schemaId];
	test(`${scheme.schemaId}：声辅字覆盖真实声母与本槽形辅、调辅或首笔，和一简字、长码固顶无重复`, () => {
		const ones = new Set(
			[...rows]
				.filter(([code]) => code.length === 1)
				.map(([, words]) => words[0]),
		);
		const algebra = new SpellingAlgebra(
			rootPath(`${scheme.schemaId}.schema.yaml`),
			"speller/algebra",
			{ derive: false },
		);
		const expected = scheme.schemaId.startsWith("snow_zhu")
			? 115
			: scheme.capacity === "23x23"
				? 114
				: 105;
		assert.equal(Object.keys(data.characters).length, expected);
		assert.equal(new Set(Object.values(data.characters)).size, expected);
		const digits: Record<string, string> = {
			v: "1",
			i: "2",
			u: "3",
			o: "4",
			a: "5",
		};
		for (const [code, word] of Object.entries(data.characters)) {
			assert.equal(ones.has(word), false, `${code} ${word}`);
			const toneLayout =
				["snow_lanpin", "snow_zhupin"].includes(scheme.schemaId) ||
				scheme.schemaId === "snow_sanpin";
			const strokeSlot = data.strokeCodes?.includes(code);
			if (!toneLayout) assert.equal(firstShapeKey(word), code[1]);
			else if (strokeSlot)
				assert.ok(
					strokes.get(word)?.has(digits[code[1]]),
					`${code} ${word} 首笔`,
				);
			else
				assert.ok(
					readings
						.get(word)
						?.some(
							(reading) =>
								algebra.apply(reading)[0] === code[0] &&
								"ivuao"[Number(reading.at(-1)) - 1] === code[1],
						),
					`${code} ${word} 声调`,
				);
			assert.ok(
				readings
					.get(word)
					?.some((reading) => algebra.apply(reading)[0] === code[0]),
				`${code} ${word} 真实声母`,
			);
			assert.equal(rows.get(code)?.[0], word);
			assert.deepEqual(
				[...rows].filter(
					([other, words]) => other !== code && words.includes(word),
				),
				[],
				`${code} ${word} 更长固顶应让位`,
			);
			assert.ok(
				(readings.get(word) ?? []).some((reading) =>
					pronunciationCodes(scheme.id, word, [reading]).some(
						(entry) => entry.code === code,
					),
				),
			);
		}
	});
	test(`${scheme.schemaId}：声辅辅只占二字词，与其他三键简词完全去重，空桶不造词`, () => {
		assert.equal(
			Object.keys(data.words).length +
				Object.keys(data.fallbackCharacters).length +
				data.vacantWordCodes.length,
			scheme.capacity === "23x23" ? 575 : 525,
		);
		assert.equal(
			new Set(Object.values(data.words)).size,
			Object.keys(data.words).length,
		);
		for (const [code, word] of Object.entries(data.words)) {
			assert.ok(
				(wordWeights.get(word) ?? 0) >= 1000,
				`${code} ${word} 不应为填槽使用低频项`,
			);
			assert.match(
				word,
				["snow_lanpin", "snow_zhupin"].includes(scheme.schemaId)
					? /^\p{Script=Han}{2,4}$/u
					: /^\p{Script=Han}{2}$/u,
			);
			if ([...word].length > 2) assert.doesNotMatch(word, /[的了]$/u);
			assert.equal(rows.get(code)?.[0], word);
			assert.equal(
				data.coveredWithinThreeKeys[word],
				undefined,
				`${code} ${word} 已有更短入口`,
			);
			for (const [other, words] of rows)
				if (other.length <= 3 && other !== code)
					assert.notEqual(words[0], word, `${code} ${other}`);
		}
		for (const code of data.vacantWordCodes)
			assert.equal(rows.has(code), false, code);
	});
}

test("经典飞键和双韵拼写均占桶；全部派生声母的三键词均参与去重", () => {
	for (const schema of ["snow_jiandao", "snow_sanpin"]) {
		const projection = new SpellingAlgebra(
			rootPath(`${schema}.schema.yaml`),
			"vacancy/canonical_format",
		);
		assert.equal(projection.apply("zhuang1").slice(0, 2), "fm");
		assert.equal(projection.apply("zhe4").slice(0, 2), "qe");
		const fixed = read(`${schema}.fixed.txt`);
		const occupied = new Set<string>();
		for (const line of read("snow_pinyin.dict.yaml").split("\n")) {
			const [word, reading, weight] = line.split("\t");
			if (!/^\p{Script=Han}$/u.test(word) || !(Number(weight) > 1)) continue;
			for (const code of projection.applyAll(reading))
				occupied.add(code.slice(0, 2));
		}
		for (const line of fixed.split(/\r?\n/u)) {
			const [code, text] = line.split("\t");
			if (code.length === 2 && /^\p{Script=Han}{2}/u.test(text ?? ""))
				assert.ok(!occupied.has(code), `${schema} ${line}`);
		}
		for (const code of ["wm", "wx", "qe", "fe", "fm", "fx"])
			assert.ok(occupied.has(code), code);
		const covered = audit.schemas[schema].coveredWithinThreeKeys;
		const selected = new Set(Object.values(audit.schemas[schema].words));
		for (const word of ["这些", "方式", "科学", "好像", "微信", "我们"]) {
			assert.equal(
				covered[word],
				undefined,
				`${schema} ${word} 原来占用的声声入口已归还单字`,
			);
		}
		assert.ok(selected.has("我们"));
		assert.ok(covered["随着"], schema);
		assert.equal(selected.has("随着"), false, `${schema} 随着不得再次占声辅辅`);
		const buckets = read("lua/snow/sound_buckets.lua");
		const derived = buckets.split("classic_derived = {")[1].split("}")[0];
		for (const code of ["wm", "wx", "qe", "fe", "fm", "fx"])
			assert.ok(derived.includes(`["${code}"] = true`), code);
		const marginal = buckets.split("snow_sanpin = {")[1].split("}")[0];
		for (const code of ["bx", "by", "fc", "ln", "rq", "wq"]) {
			assert.ok(marginal.includes(`["${code}"] = true`), code);
			assert.match(fixed, new RegExp(`^${code}\\t\\p{Script=Han}{2}`, "mu"));
		}
	}
});

test("声辅槽之间最大化频率乘积，已占字可沿多个声位重分配", () => {
	const pools = new Map(
		Object.entries({
			bl: { 甲: 100, 乙: 70 },
			bo: { 甲: 95, 丙: 20 },
			bu: { 乙: 80, 丙: 60 },
		}).map(([code, weights]) => [
			code,
			new Map(
				Object.entries(weights).map(([word, weight]) => [
					word,
					Math.log(weight),
				]),
			),
		]),
	);
	const result = maximumProduct(pools);
	assert.deepEqual(Object.fromEntries(result), {
		bl: "乙",
		bo: "甲",
		bu: "丙",
	});
});

test("拼系列 juo 使用精准，不用单字填充声辅辅空槽", () => {
	for (const schema of ["snow_lanpin", "snow_sanpin"]) {
		const data = audit.schemas[schema];
		assert.deepEqual(data.fallbackCharacters, {});
		// 专用尾字键虽不在 fixed.txt，也属于已有的一键入口。
		const schemaText = read(`${schema}.schema.yaml`);
		for (const [key, word] of [
			[";", "的"],
			["/", "了"],
		]) {
			assert.ok(schemaText.includes(`"${key}": ${word}`));
			assert.equal(
				Object.values(data.fallbackCharacters).includes(word),
				false,
			);
		}
		assert.equal(data.words.juo, "精准");
		assert.equal(data.vacantWordCodes.includes("juo"), false);
		const algebra = new SpellingAlgebra(
			rootPath(`${schema}.schema.yaml`),
			"speller/algebra",
			{ derive: false },
		);
		assert.equal(algebra.apply("jing1")[0], "j");
		assert.ok(strokes.get("准")?.has("4"));
		const entries = read(`${schema}.fixed.txt`)
			.split(/\r?\n/u)
			.filter((line) => line.split("\t")[1]?.split(" ").includes("精准"));
		assert.deepEqual(entries, ["juo\t精准"]);
	}
});
