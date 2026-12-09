import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SpellingAlgebra } from "../../lib/algebra";
import { initialPairCodes } from "../../lib/benchmark-schemes";
import { rootPath } from "../../lib/paths";

const read = (file: string) => readFileSync(rootPath(file), "utf8");
const auditAll = JSON.parse(read("config/shengbi-shortcuts.json")).schemas;

test("兰拼字母伪音节仅生成三码全码，汉字完整及省调拼写保留", () => {
	const algebra = new SpellingAlgebra(
		rootPath("snow_lanpin.schema.yaml"),
		"speller/algebra",
	);
	for (const letter of "abcdefghijklmnopqrstuvwxyz") {
		for (const marker of ["~", "~~"]) {
			const codes = algebra.applyAll(marker + letter);
			assert.equal(codes.length, 1, `${marker}${letter}`);
			assert.match(codes[0], /^[a-z]{2}o$/u);
		}
	}
	// 这个离线解析器只展开完整拼写与 derive，不枚举 abbrev。
	assert.deepEqual(new Set(algebra.applyAll("gua4")), new Set(["gca", "gc"]));
	assert.deepEqual(algebra.applyAll("~g"), ["gco"]);
});

for (const [schema, schemeId] of [
	["snow_landao", "oc21-shape"],
	["snow_lanpin", "oc21-tone"],
] as const) {
	const rows = new Map(
		read(`${schema}.fixed.txt`)
			.split(/\r?\n/u)
			.filter((line) => !line.startsWith("#") && line.includes("\t"))
			.map((line) => line.split("\t") as [string, string]),
	);
	const audit = auditAll[schema];
	test(`${schema} 文档按实际归属计数，不把运行时空桶总数当成已分配 SS`, () => {
		const pairs = Object.keys(audit.initialPairs);
		const ss = pairs.filter((code) => code.length === 2).length;
		const ssb = pairs.filter((code) => code.length === 3).length;
		const sbb = Object.keys(audit.words).length;
		const name = schema === "snow_landao" ? "冰雪兰道" : "冰雪兰拼";
		assert.ok(
			read("docs/landao.md").includes(
				`| ${name} | 105 | ${ss} | ${ssb} | ${sbb} | ${pairs.length + sbb} | ${audit.vacantWordCodes.length} |`,
			),
		);
	});
	const owners = read(`lua/snow/shortcut_owners/${schema}.txt`)
		.trim()
		.split(/\r?\n/u)
		.map((line) => line.split("\t"));

	test(`${schema} 全部显式简码的单字与二字词均只有一个归属，数字别名不另占字位`, () => {
		const seen = new Map<string, string>();
		for (const [code, text] of rows)
			for (const word of text.split(" ")) {
				if (!/^\p{Script=Han}{1,2}$/u.test(word)) continue;
				assert.equal(
					seen.get(word),
					undefined,
					`${schema}: ${word} 重复占用 ${seen.get(word)} 与 ${code}`,
				);
				seen.set(word, code);
			}
		for (let digit = 0; digit <= 10; digit++)
			assert.equal(
				[...rows.values()].filter((text) =>
					text.split(" ").includes(String(digit)),
				).length,
				1,
				`${schema}: digit ${digit}`,
			);
	});

	test(`${schema} SS／SSB／SBB 联合去重，归属表与固顶及语义码表一一对应`, () => {
		assert.equal(new Set(owners.map(([, word]) => word)).size, owners.length);
		const expected = new Map([
			...Object.entries(audit.initialPairs),
			...Object.entries(audit.words),
		]);
		assert.equal(owners.length, expected.size);
		for (const [code, word, cost] of owners) {
			assert.equal(expected.get(code), word);
			assert.equal(rows.get(code)?.split(" ")[0], word);
			assert.equal(Number(cost), Math.max(3, code.length));
		}
		const readings = new Map<string, string[][]>();
		for (const name of ["base", "ext", "tencent", "user"])
			for (const line of read(`snow_pinyin.${name}.dict.yaml`).split(
				/\r?\n/u,
			)) {
				const [word, reading] = line.split("\t");
				if (word in audit.coveredWithinThreeKeys && reading)
					readings.set(word, [
						...(readings.get(word) ?? []),
						reading.split(" "),
					]);
			}
		for (const [code, word] of Object.entries(audit.initialPairs) as [
			string,
			string,
		][]) {
			assert.ok(
				readings
					.get(word)
					?.some((reading) =>
						initialPairCodes(schemeId, word, reading).some(
							(entry) => entry.code === code,
						),
					),
				`${schema}: ${code} ${word} 真实音形/调码`,
			);
			assert.equal(audit.coveredWithinThreeKeys[word], code);
			assert.ok(!Object.values(audit.words).includes(word));
		}
	});
}
