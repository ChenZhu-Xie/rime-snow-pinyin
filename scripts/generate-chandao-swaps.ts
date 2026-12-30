import { readFileSync, writeFileSync } from "node:fs";
import { pronunciationCodes } from "./lib/benchmark-schemes";
import { rootPath } from "./lib/paths";

const read = (file: string) =>
	readFileSync(rootPath(file), "utf8").replaceAll("\r\n", "\n");
const short = new Set(
	read("snow_chandao.fixed.txt")
		.split("\n")
		.map((line) => line.split("\t")[1]?.split(" ")[0]),
);
const best = new Map<string, number>();
const rows: { word: string; code: string; weight: number; reading: string }[] =
	[];
for (const line of read("snow_pinyin.dict.yaml").split("\n")) {
	const [word, reading, raw] = line.split("\t");
	if (!/^\p{Script=Han}$/u.test(word) || !reading) continue;
	// 额外换辅入口总是插在原始全码之前，重生成时只统计原始路径。
	const code = pronunciationCodes("chandao", word, [reading]).at(-1)?.code;
	if (!code) continue;
	const weight = Number(raw) || 0;
	best.set(code, Math.max(best.get(code) ?? 0, weight));
	rows.push({ word, code, weight, reading });
}
for (const { word, code, weight } of rows)
	if (best.get(code) === weight) short.add(word);
// 双口径逐键审计发现的规范字缺口。仅在该规范读音的完整四辅上补空。
const missing = new Set([..."螈颍嵇嵝畤苜黼䓨䗴犄竫罨踉镠髃鹠黡𫖯𬬮"]);
const normative = new Set(
	read("scripts/data/tygf-pinyin.tsv")
		.split("\n")
		.map((line) => line.split("\t").slice(0, 2).join("\t")),
);
const swaps: string[] = [];
const orders = ["1243", "2134", "1324", "2143", "1432", "2314"];
function fillVacancy(word: string, code: string, options: string[]) {
	for (const order of options) {
		const target =
			code.slice(0, 2) + [...order].map((i) => code[Number(i) + 1]).join("");
		if (best.has(target)) continue;
		best.set(target, 0);
		swaps.push("  - '" + word + " " + code + " " + order + "'");
		return true;
	}
	return false;
}
// 保持原有高频换辅的优先级和次序，随后才在剩余空位补齐规范读音。
for (const { word, code, weight } of [...rows].sort(
	(a, b) => b.weight - a.weight,
)) {
	if (weight < 200 || code.length !== 6 || short.has(word)) continue;
	if (fillVacancy(word, code, orders.slice(0, 5))) short.add(word);
}
for (const { word, code, reading } of rows) {
	if (
		!missing.has(word) ||
		code.length !== 6 ||
		!normative.has(word + "\t" + reading)
	)
		continue;
	if (fillVacancy(word, code, orders)) missing.delete(word);
}
if (missing.size)
	throw new Error("规范字无可用换辅位：" + [...missing].join(""));
const file = "snow_chandao.schema.yaml";
const source = read(file);
const next = source.replace(
	/^single_shape_swaps:[\s\S]*?(?=\nkeymap:)/mu,
	"single_shape_swaps:" +
		(swaps.length ? "\n" + swaps.join("\n") : " []") +
		"\n",
);
if (process.argv.includes("--check")) {
	if (source !== next) throw new Error("蝉道换辅表需要更新");
} else writeFileSync(rootPath(file), next);
console.log("冰雪蝉道全码换辅补空", swaps.length);
