import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import { SpellingAlgebra } from "../../lib/algebra";
import { rootPath } from "../../lib/paths";
import { loadVacancyFallbackSyllables } from "../../lib/runtime-vacancy";
import {
	pronunciationCodes,
	directOutputCodes,
	suffixOutputCodes,
	initialPairCodes,
} from "../../lib/benchmark-schemes";
import { schemaSetting } from "../../lib/desktop-shortcuts";
import { EXTRA_SCHEMAS } from "../../lib/release-package";
import { tonedLetterRows } from "../../skin/toned-layouts";
import { tonedKeyAppearance } from "../../skin/toned-keycaps";

const read = (file: string) => readFileSync(rootPath(file), "utf8");
const mapping = JSON.parse(read("config/snow-liudao-mapping.json"));
const frozen = JSON.parse(read("docs/liudao-wsx5p-source.json"));
const algebra = new SpellingAlgebra(
	rootPath("snow_liudao.schema.yaml"),
	"speller/algebra",
);
const audit = JSON.parse(read("config/shengbi-shortcuts.json")).schemas
	.snow_liudao;

test("冰雪柳道逐条复现 1407 个独立冻结音码，测量莲道到柳道的占桶变化", () => {
	assert.equal(mapping.id, "T2323-WSX5P-G9-M14-D1");
	assert.equal(mapping.layoutId, "WSX5P-2323-ec5d877c3915");
	assert.deepEqual(mapping.capacity, [23, 23]);
	let count = 0;
	for (const [i, syllable] of frozen.pinyin.entries()) {
		for (const [t, code] of frozen.tonedCodes[i].entries()) {
			if (!code) continue;
			assert.equal(
				algebra.apply(syllable + (t + 1)),
				code.toLowerCase(),
				syllable + (t + 1),
			);
			count++;
		}
	}
	assert.equal(count, 1407);
	assert.equal(new Set(Object.values(mapping.referenceTonedCodes)).size, 498);
	assert.deepEqual(frozen.researchSummary, {
		occupiedBuckets: 498,
		vacantBuckets: 31,
		collisionBuckets: 407,
		affectedSyllables: 1316,
	});
	assert.equal(frozen.previousLayoutAudit.occupiedBuckets, 429);
	assert.equal(frozen.previousLayoutAudit.vacantBuckets, 12);
	assert.equal(frozen.previousLayoutAudit.collisionBuckets, 371);
});

test("分号斜线可作首码和韵码，五辅往返保持 42310", () => {
	const require = createRequire(import.meta.url);
	const {
		auxiliarySemantics,
		toneKeysFromShapeKeys,
	} = require("../../lib/auxiliary-semantics-core.js");
	assert.equal(
		toneKeysFromShapeKeys(mapping.shapeKeysByMeaning),
		mapping.toneKeysByTone,
	);
	assert.equal(
		auxiliarySemantics(mapping.toneKeysByTone).toneDigitsByShapeMeaning,
		"42310",
	);
	for (const [reading, code] of Object.entries({
		bu1: "bb",
		chou1: ";/",
		chou2: ";;",
		ou1: "//",
		ou2: "/;",
		chang2: ";h",
		gou3: "g;",
		an1: "/n",
		liu3: "l;",
	}))
		assert.equal(algebra.apply(reading), code);
	assert.deepEqual(mapping.wordAuxiliaryPolicy, {
		word2: "21",
		word3: "231",
		word4: "41",
	});
	const alphabet = schemaSetting(
		"snow_liudao.schema.yaml",
		"speller/alphabet",
	) as string;
	for (const key of ";/:?") assert.ok(alphabet.includes(key));
	assert.deepEqual(directOutputCodes("liudao"), []);
	assert.deepEqual(suffixOutputCodes("liudao"), []);
	const punct = schemaSetting(
		"snow_liudao.schema.yaml",
		"punctuator/half_shape",
	) as Record<string, unknown>;
	assert.notEqual(punct[";"], "的");
	assert.notEqual(punct["/"], "了");
});

test("运行时空桶按生产词典独立复算，简词不能占用实际音节或保留字母桶", () => {
	const fallback = loadVacancyFallbackSyllables();
	const occupied = new Set<string>();
	for (const line of read("snow_pinyin.dict.yaml").split(/\r?\n/u)) {
		const [word, reading] = line.split("\t");
		if (
			reading &&
			/^\p{Script=Han}$/u.test(word) &&
			!fallback.has(reading.replace(/[1-5]$/u, ""))
		)
			occupied.add(algebra.apply(reading));
	}
	const keys = [...mapping.soundKeys.toLowerCase()];
	const vacant = keys
		.flatMap((a: string) => keys.map((b: string) => a + b))
		.filter((code: string) => !occupied.has(code))
		.sort();
	assert.deepEqual(vacant, mapping.runtimeVacantCodes);
	assert.equal(vacant.length, 27);
	assert.ok(
		initialPairCodes("liudao", "安保", ["an1", "bao3"]).some(
			(row) => row.code === "/b",
		),
	);
	assert.ok(vacant.some((code: string) => /[;/]/u.test(code)));
	for (const code of Object.keys(audit.initialPairs))
		assert.ok(vacant.includes(code.slice(0, 2)), code);
	const words = [
		...Object.values(audit.words),
		...Object.values(audit.initialPairs),
	];
	assert.equal(new Set(words).size, words.length);
	const slots = keys.flatMap((a: string) => [..."avuio"].map((b) => a + b));
	assert.equal(slots.length, 115);
	assert.deepEqual(
		slots.filter((code: string) => !audit.characters[code]).sort(),
		["/a"],
	);
	assert.equal(
		Object.keys(audit.words).length + audit.vacantWordCodes.length,
		575,
	);
});

test("标准词码与 Shift 符号补韵都保留纯形辅路由", () => {
	for (const [word, readings, code] of [
		["冰雪", "bing1 xue3", "bmxlvo"],
		["吃饭", "chi1 fan4", ";bfruo"],
		["中国", "zhong1 guo2", "kcgkii"],
		["狗不理", "gou3 bu4 li3", "g:blvvu"],
	] as const)
		assert.ok(
			pronunciationCodes("liudao", word, readings.split(" ")).some(
				(row) => row.code === code,
			),
			word,
		);
	const jianpin = new SpellingAlgebra(
		rootPath("snow_liudao_jianpin.schema.yaml"),
		"speller/algebra",
	);
	assert.ok(jianpin.applyAll("gou3").includes("g:"));
	assert.ok(jianpin.applyAll("chou1").includes(";?"));
	const popping = schemaSetting(
		"snow_liudao.schema.yaml",
		"speller/popping",
	) as Array<{ match: string; accept: string; strategy?: string }>;
	const ruleFor = (input: string, key: string) =>
		popping.find(
			(rule) =>
				new RegExp(`^(?:${rule.match})$`).test(input) &&
				new RegExp(`^(?:${rule.accept})$`).test(key),
		);
	assert.equal(ruleFor("g", ":")?.strategy, "append_raw");
	assert.equal(
		ruleFor("g:", "b"),
		undefined,
		"Shift 补韵后续写声母不能被当成标点顶屏",
	);
	assert.equal(ruleFor(";?", "b"), undefined);
});

test("柳道独立分配一简、声辅和同码竞争简词", () => {
	assert.equal(audit.characters.ya, "以");
	assert.equal(audit.words.wai, "无限");
	assert.equal(audit.words.rau, "让她");
	const fixed = read("snow_liudao.fixed.txt");
	assert.match(fixed, /^d\t的$/mu);
	assert.match(fixed, /^l\t了$/mu);
});

test("发布包、30 键桌面图与 28 键移动皮肤完整覆盖柳道键域", () => {
	assert.ok(EXTRA_SCHEMAS.includes("snow_liudao"));
	const svg = read("lua/snow/keymaps/snow_liudao.svg");
	const desktopKeys = [...svg.matchAll(/data-key="([^"]+)"/gu)].map(
		(match) => match[1],
	);
	assert.deepEqual(desktopKeys, [..."QWERTYUIOPASDFGHJKL;ZXCVBNM,./"]);
	for (const key of [",", "."])
		assert.ok(svg.includes(`<g data-key="${key}" data-role="unused">`));
	const width = Number(svg.match(/viewBox="0 0 ([\d.]+)/u)?.[1]);
	for (const rect of svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="92"/gu))
		assert.ok(Number(rect[1]) + 92 < width, "最右侧编码键必须完整位于画布内");
	const rows = tonedLetterRows.snow_liudao;
	const columns = new Map(
		[...rows].flatMap((row) =>
			[...row].map((key, column) => [key, column] as const),
		),
	);
	assert.equal(
		mapping.rhymeGroups.filter(
			(group: { keys: Record<string, string> }) =>
				new Set(
					Object.values(group.keys).map((key) =>
						columns.get(key.toLowerCase()),
					),
				).size === 1,
		).length,
		6,
	);
	assert.equal(new Set(rows.join("")).size, 28);
	for (const key of [";", "/"]) {
		assert.ok(rows.join("").includes(key));
		const appearance = tonedKeyAppearance("snow_liudao", key, false);
		assert.ok(appearance.finals.length);
		assert.ok(appearance.initials.length);
	}
});

test("分号、斜线在明暗键位图中遵循字母编码键的语义配色", () => {
	for (const dark of [false, true]) {
		const svg = read(`lua/snow/keymaps/snow_liudao${dark ? ".dark" : ""}.svg`);
		const groups = new Map(
			[
				...svg.matchAll(
					/<g data-key="([^"]+)"[\s\S]*?(?=<g data-key=|<text x="24" y="535")/gu,
				),
			].map((match) => [match[1], match[0]]),
		);
		const baseRect = (group: string) =>
			group.match(/<rect\b[^>]*width="92"[^>]*>/u)![0];
		const keyLabel = (group: string) =>
			group.match(/<text\b[^>]*data-key-label="true"[^>]*>/u)![0];
		const reference = groups.get("Q")!;
		for (const key of [";", "/"]) {
			const group = groups.get(key)!;
			const model = tonedKeyAppearance("snow_liudao", key, dark);
			assert.ok(group.includes('data-role="sound"'));
			assert.ok(baseRect(group).includes(`fill="${model.background}"`));
			assert.equal(
				baseRect(group).match(/stroke="[^"]+"/u)?.[0],
				baseRect(reference).match(/stroke="[^"]+"/u)?.[0],
			);
			assert.ok(!baseRect(group).includes("stroke-dasharray="));
			assert.equal(
				keyLabel(group).match(/fill="[^"]+"/u)?.[0],
				keyLabel(reference).match(/fill="[^"]+"/u)?.[0],
			);
			for (const label of [...model.initials, ...model.finals])
				assert.ok(group.includes(`fill="${label.color}"`));
		}
		for (const key of [",", "."]) {
			const group = groups.get(key)!;
			assert.ok(group.includes('data-role="unused"'));
			assert.ok(baseRect(group).includes('stroke-dasharray="7 5"'));
			assert.ok(!group.includes("data-tone-region="));
		}
	}
});

test("柳道各读音按本布局分配，日常简词保留，尾字参与竞争", () => {
	const rows = new Map(
		readFileSync(rootPath("snow_liudao.fixed.txt"), "utf8")
			.split(/\r?\n/u)
			.filter((l) => l.includes("\t"))
			.map((l) => {
				const [c, w] = l.split("\t");
				return [c, w.split(" ")[0]] as const;
			}),
	);
	for (const [code, word] of Object.entries({
		dlu: "德",
		dz: "得",
		dwo: "道",
		tli: "铁",
		wqo: "味",
		wl: "为",
		yv: "要",
		yd: "与",
		luu: "履行",
		mui: "目的",
		sai: "算了",
		civ: "从此",
		nua: "那么",
		svu: "所有",
		bvu: "并不",
	}))
		assert.equal(rows.get(code), word, code);
});
