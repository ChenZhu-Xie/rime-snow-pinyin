import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "js-yaml";
import {
	auditMarginalSyllables,
	colloquialReadings,
	marginalAuditSchemas,
	marginalProbeCases,
} from "../../audit-marginal-syllables";
import { SpellingAlgebra } from "../../lib/algebra";
import { productionCharacterCodes } from "../../lib/benchmark-schemes";
import { readShapeCodes } from "../../固顶编译器";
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
	snow_liudao: ["/q", "/k", "hz", "hm", "/l", "/k"],
	snow_chandao: ["/;", "/e", "h/", "hc", "/o", "/e"],
};

test("十二套双拼保留原独立鼻音和 ê 的入口，并按各自布局生成完整音码", () => {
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

test("十二套双拼的1694种普通读音及全部完整 derive 分支保持改动前编码", () => {
	const baseline = JSON.parse(
		readFileSync(
			rootPath("scripts/data/marginal-syllable-baseline.json"),
			"utf8",
		),
	) as Array<{ schema: string; key: string; count: number; sha256: string }>;
	assert.deepEqual(
		baseline.map((row) => row.schema).sort(),
		Object.keys(expected).sort(),
	);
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

test("十二套双拼保留嗯的二简，完整带调入口和二的数字别名同时保留", () => {
	for (const [schema, codes] of Object.entries(expected)) {
		const rows = new Map(
			readFileSync(rootPath(`${schema}.fixed.txt`), "utf8")
				.split(/\r?\n/u)
				.filter((line) => !line.startsWith("#") && line.includes("\t"))
				.map((line) => line.split("\t") as [string, string]),
		);
		// 柳道的 ng4 与饿同桶；「嗯」已有声辅 /o，不占用 /q 的声韵二简。
		const short = schema === "snow_liudao" ? "/o" : codes[0].slice(0, 2);
		assert.equal(rows.get(short)?.split(" ")[0], "嗯", schema);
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

test("五套布局逐读音审计全部34种 Common399 外拼写，诊断请求可复现", () => {
	const audit = auditMarginalSyllables();
	assert.equal(audit.commonSyllables, 399);
	assert.deepEqual(
		audit.inventory.map((r) => r.syllable),
		[
			"biang",
			"bong",
			"cei",
			"chua",
			"dei",
			"den",
			"dia",
			"din",
			"ei",
			"fiao",
			"gue",
			"hm",
			"hng",
			"kei",
			"len",
			"lia",
			"lo",
			"lvan",
			"m",
			"n",
			"ng",
			"nia",
			"nou",
			"nui",
			"nun",
			"pia",
			"r",
			"rua",
			"sei",
			"tei",
			"wong",
			"yai",
			"zhei",
			"ê",
		],
	);
	assert.deepEqual(Object.keys(audit.schemas), [...marginalAuditSchemas]);
	for (const schema of marginalAuditSchemas) {
		const { key, pattern } = SYLLABLE_PATTERNS.find(
			(s) => s.schema === schema,
		)!;
		const algebra = new SpellingAlgebra(rootPath(schema + ".schema.yaml"), key);
		for (const entry of audit.inventory)
			for (const reading of entry.readings) {
				const result = algebra.applyAllWithStatus(reading);
				assert.ok(
					!result.erased && result.codes.length > 0,
					`${schema} ${reading}`,
				);
				assert.ok(
					result.codes.every((code) => pattern.test(code)),
					`${schema} ${reading}`,
				);
			}
		for (const [text, reading] of colloquialReadings)
			assert.ok(
				audit.schemas[schema].targets.some(
					(t) => t.text === text && t.reading === reading,
				),
			);
	}
	assert.deepEqual(
		JSON.parse(
			readFileSync(
				rootPath("scripts/data/marginal-syllable-probes.json"),
				"utf8",
			),
		),
		marginalProbeCases(audit),
	);
});

test("诶、誒、噷补齐四辅，五套布局没有已知拆分字的完整码冲突", () => {
	const elements = Object.fromEntries(
		readFileSync(rootPath("lua/snow/radical_jiandao.txt"), "utf8")
			.trim()
			.split(/\r?\n/u)
			.map((row) => row.split("\t")),
	);
	const shapes = readShapeCodes(
		rootPath("snow_landao_chaifen.dict.yaml"),
		elements,
	);
	assert.equal(shapes.get("诶"), "oaao");
	assert.equal(shapes.get("誒"), "ovao");
	assert.equal(shapes.get("噷"), "oovo");
	for (const schema of marginalAuditSchemas) {
		if (schema === "snow_zhupin") continue; // 调辅方案按既有笔顺筛选，不使用部件拆分。
		const { key } = SYLLABLE_PATTERNS.find((s) => s.schema === schema)!;
		const algebra = new SpellingAlgebra(
			rootPath(schema + ".schema.yaml"),
			key,
			{ derive: false },
		);
		for (const [text, reading] of [
			["诶", "ei2"],
			["誒", "ei2"],
			["噷", "hm5"],
		]) {
			const code =
				algebra.apply(reading) +
				shapes
					.get(text)!
					.replaceAll("v", schema === "snow_chandao" ? "e" : "v");
			for (const [other, reading] of dictionary) {
				if (other === text || shapes.get(other) !== shapes.get(text)) continue;
				assert.notEqual(
					algebra.apply(reading),
					code.slice(0, 2),
					`${schema} ${code} 与 ${other} ${reading} 冲突`,
				);
			}
			const id =
				schema === "snow_liandao"
					? "liandao"
					: schema === "snow_zhudao"
						? "zhudao"
						: schema === "snow_liudao"
							? "liudao"
							: "chandao";
			assert.ok(
				productionCharacterCodes(id, text, reading).some(
					(r) => r.code === code,
				),
				`${schema} ${text} ${code}`,
			);
		}
	}
});

test("五套布局均有独立的口语音节候选回归，不以仅存在完整音码代替可上屏", () => {
	for (const schema of marginalAuditSchemas) {
		const spec = load(
			readFileSync(rootPath(`spec/${schema}.test.yaml`), "utf8"),
		) as {
			deploy: Record<
				string,
				{
					patch?: Record<string, unknown>;
					tests: { send: string; assert: string }[];
				}
			>;
		};
		const deployment = spec.deploy.marginal_syllables;
		assert.ok(deployment, schema);
		assert.equal(
			deployment.patch?.["translator/enable_user_dict"],
			false,
			schema,
		);
		assert.equal(
			deployment.patch?.["translator/enable_schema_user_dict"],
			false,
			schema,
		);
		for (const text of [
			"诶",
			"誒",
			"欸",
			"嗯",
			"呒",
			"呣",
			"哼",
			"噷",
			"嗲",
			"俩",
		])
			assert.ok(
				deployment.tests.some((t) => t.assert.includes(`"${text}"`)),
				`${schema} ${text}`,
			);
		assert.ok(
			deployment.tests.some((t) => t.assert.includes('commit == "诶"')),
			schema,
		);
	}
});
