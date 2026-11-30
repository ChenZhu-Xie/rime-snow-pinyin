// 三份手工固顶先清理，再用本方案真实单字码补齐空出的短码；不改词典。
import { readFileSync, writeFileSync } from "node:fs";
import { SpellingAlgebra } from "./lib/algebra";
import {
	productionCharacterCodes,
	pronunciationCodes,
} from "./lib/benchmark-schemes";
import {
	filterGeneralFixedContent,
	isGeneralFixedWord,
} from "./lib/fixed-vocabulary";
import { rootPath } from "./lib/paths";
import { compareFunctional } from "./lib/shortcut-preference";
import { readDictionary } from "./固顶编译器";

const candidates = readDictionary(rootPath("snow_pinyin.dict.yaml"))
	.filter(
		(entry) => [...entry.word].length === 1 && isGeneralFixedWord(entry.word),
	)
	.sort(compareFunctional);
const check = process.argv.includes("--check");
for (const schema of ["snow_sipin", "snow_yipin", "snow_qingyun"] as const) {
	const path = rootPath(`${schema}.fixed.txt`);
	const source = readFileSync(path, "utf8").replace(/\r\n/gu, "\n");
	const filtered = filterGeneralFixedContent(source);
	const used = new Set(
		filtered
			.split("\n")
			.flatMap((line) =>
				line.startsWith("#") ? [] : (line.split("\t")[1] ?? "").split(" "),
			),
	);
	const retainedCodes = new Set(
		filtered.split("\n").map((line) => line.split("\t")[0]),
	);
	const wanted = new Set(
		source
			.split("\n")
			.filter((line) => line.includes("\t") && !line.startsWith("#"))
			.map((line) => line.split("\t")[0])
			.filter((code) => code.length <= 3 && !retainedCodes.has(code)),
	);
	const additions = new Map<string, string>();
	const algebra =
		schema === "snow_yipin"
			? new SpellingAlgebra(
					rootPath(`${schema}.schema.yaml`),
					"speller/algebra",
				)
			: undefined;
	for (const entry of candidates) {
		if (used.has(entry.word)) continue;
		const codes =
			schema === "snow_yipin"
				? algebra!.applyAll(entry.syllables[0])
				: (schema === "snow_sipin"
						? productionCharacterCodes("sipin", entry.word, entry.syllables[0])
						: pronunciationCodes("qingyun", entry.word, entry.syllables)
					).map(({ code }) => code);
		const code = codes
			.filter((code) => wanted.has(code) && !additions.has(code))
			.sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
		if (code) {
			additions.set(code, entry.word);
			used.add(entry.word);
		}
	}
	const output = source
		.split("\n")
		.flatMap((line) => {
			const code = line.split("\t")[0];
			return additions.has(code)
				? [`${code}\t${additions.get(code)}`]
				: filterGeneralFixedContent(line)
						.split("\n")
						.filter((value) => value || !line);
		})
		.join("\n");
	if (check) {
		if (source !== output)
			throw new Error(`${schema} 固顶未与通用候选白名单同步`);
	} else writeFileSync(path, output, "utf8");
	console.log(
		`${schema}：${check ? "校验" : "生成"}完成；通用字补位 ${additions.size}，短码留空 ${wanted.size - additions.size}`,
	);
}
