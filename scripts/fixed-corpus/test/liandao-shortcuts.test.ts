import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { initialPairCodes } from "../../lib/benchmark-schemes";
import {
	liandaoSbbCompetition,
	liandaoSsbCompetition,
} from "../../lib/functional-vocabulary";
import { rootPath } from "../../lib/paths";

const read = (file: string) => readFileSync(rootPath(file), "utf8");
const rows = new Map(
	read("snow_liandao.fixed.txt")
		.split(/\r?\n/u)
		.filter((line) => !line.startsWith("#") && line.includes("\t"))
		.map((line) => line.split("\t") as [string, string]),
);
const audit = JSON.parse(read("config/shengbi-shortcuts.json")).schemas
	.snow_liandao;
const mapping = JSON.parse(read("config/snow-jiandao-toned-mapping.json"));
const owners = read("lua/snow/shortcut_owners/snow_liandao.txt")
	.trim()
	.split(/\r?\n/u)
	.map((line) => line.split("\t"));

test("莲道全部显式简码的单字与二字词均只有一个归属，数字别名不另占字位", () => {
	const seen = new Map<string, string>();
	for (const [code, text] of rows)
		for (const word of text.split(" ")) {
			if (!/^\p{Script=Han}{1,2}$/u.test(word)) continue;
			assert.equal(
				seen.get(word),
				undefined,
				`${word} 重复占用 ${seen.get(word)} 与 ${code}`,
			);
			seen.set(word, code);
		}
	for (let digit = 0; digit <= 10; digit++)
		assert.equal(
			[...rows.values()].filter((text) =>
				text.split(" ").includes(String(digit)),
			).length,
			1,
			`${digit}`,
		);
});

test("莲道声辅调整保留原字的二码入口，数字随最短固顶移动", () => {
	for (const [sb, next, sound, previous] of [
		["wv", "玩", "wj", "无"],
		["ya", "以", "yl", "也"],
		["yu", "月", "yw", "用"],
		["gu", "够", "gq", "各"],
		["sv", "开", "sl", "可"],
		["ti", "挺", "ts", "同"],
	]) {
		assert.equal(audit.characters[sb], next, sb);
		assert.equal(rows.get(sb)?.split(" ")[0], next, sb);
		assert.equal(rows.get(sound), previous, sound);
	}
	for (const [key, expected] of Object.entries({
		wf: "完",
		tk: "头",
		wfo: "晚",
		gqi: "贵",
		sn: "三 3",
		wjv: "五 5",
	}))
		assert.equal(rows.get(key), expected, key);
});

test("莲道门转声辅、米回本音，让摩取得三级首选", () => {
	assert.equal(audit.characters.mo, "门");
	for (const [code, word] of Object.entries({
		mo: "门",
		mg: "米",
		mko: "摩",
		mk: "某",
	}))
		assert.equal(rows.get(code), word, code);
});

test("莲道 SS／SSB／SBB 联合去重，归属表与固顶及语义码表一一对应", () => {
	assert.equal(new Set(owners.map(([, word]) => word)).size, owners.length);
	const expected = new Map([
		...Object.entries(audit.initialPairs),
		...Object.entries(audit.words),
	]);
	assert.equal(owners.length, expected.size);
	for (const [code, word, cost] of owners) {
		assert.equal(expected.get(code), word);
		assert.equal(rows.get(code), word);
		assert.equal(Number(cost), Math.max(3, code.length));
	}
	const readings = new Map<string, string[][]>();
	for (const name of ["base", "ext", "tencent", "user"])
		for (const line of read(`snow_pinyin.${name}.dict.yaml`).split(/\r?\n/u)) {
			const [word, reading] = line.split("\t");
			if (word in audit.coveredWithinThreeKeys && reading)
				readings.set(word, [...(readings.get(word) ?? []), reading.split(" ")]);
		}
	for (const [code, word] of Object.entries(audit.initialPairs) as [
		string,
		string,
	][]) {
		assert.ok(mapping.runtimeVacantCodes.includes(code.slice(0, 2)), code);
		assert.ok(
			readings
				.get(word)
				?.some((reading) =>
					initialPairCodes("liandao", word, reading).some(
						(entry) => entry.code === code,
					),
				),
			`${code} ${word} 真实音形码`,
		);
		assert.equal(audit.coveredWithinThreeKeys[word], code);
		assert.ok(!Object.values(audit.words).includes(word));
	}
});

test("冰雪莲道声辅辅避开声辅顶一简，实测受压词保留独立入口", () => {
	const ones = new Set(
		[...rows].filter(([code]) => code.length === 1).map(([, word]) => word),
	);
	const sb = new Set(Object.values(audit.characters));
	const selected = new Set<string>(Object.values(audit.words));
	assert.equal(selected.size, 525);
	for (const word of selected)
		assert.ok(!(sb.has(word[0]) && ones.has(word[1])), word);
	for (const word of liandaoSsbCompetition.keys()) {
		const code = audit.coveredWithinThreeKeys[word];
		assert.equal(code?.length, 3, word);
		assert.equal(audit.initialPairs[code], word);
		assert.ok(!selected.has(word));
	}
	for (const word of liandaoSbbCompetition.keys())
		assert.ok(selected.has(word), word);
});

test("莲道可顶三码优先分给实测受压词，二简调整保留同桶高价值词", () => {
	for (const [code, word] of Object.entries({
		hoi: "何时",
		hui: "横向",
		raa: "入驻",
		dau: "大力",
		kaa: "终结",
		qji: "抢救",
		yjv: "一句",
		gg: "广告",
		ft: "发帖",
		ggu: "公告",
		ht: "合同",
		hti: "回头",
		hto: "话题",
		fto: "访谈",
	}))
		assert.equal(rows.get(code), word, code);
});

test("冰雪莲道实测补位保留短码、数字和字母候选", () => {
	for (const [code, word] of Object.entries({
		dzv: "堆",
		gnv: "甘",
		lhi: "莱",
		bqi: "辈",
		qno: "谦",
		qj: "情节",
		qjv: "切记",
		ftv: "封条",
		fti: "扶梯",
		foi: "反映",
		fg: "分给",
		fgu: "风格",
		xjv: "相近",
		wt: "委托",
		wtu: "舞台",
		lb: "撸",
		lj: "卤",
		mb: "咪",
		nm: "妞",
		pe: "秤",
		tfu: "甜",
		xqo: "谢",
		rqv: "配",
		ema: "深",
		lkv: "楼 0",
		mc: "∅ M m",
	}))
		assert.equal(rows.get(code), word, code);
	for (const code of ["fx", "zz", "cro", "kkv"])
		assert.ok(!rows.has(code), code);
});
