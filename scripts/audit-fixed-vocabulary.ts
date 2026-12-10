import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import {
	isGeneralFixedFile,
	fixedWordEligibility,
} from "./lib/fixed-vocabulary";
import { rootPath } from "./lib/paths";
import { shortcutPreference } from "./lib/shortcut-preference";

const lines = [
	"# 双拼固顶通用字词审计",
	"",
	"由 `bun scripts/audit-fixed-vocabulary.ts` 从八套双拼固顶及备用表生成；不包含冰雪四拼、冰雪清韵、冰雪一拼。纳入审计的汉字候选必须通过人工审阅的[通用候选白名单](../scripts/data/general-fixed-vocabulary.txt)；本表不把词典自然候选、空桶提示或用户学习计作人工固顶。字母、数字、标点及让原生首选透传的 `∅` 不计入字词数。",
	"",
	"词频仅用于合格候选间排序，不按评测来源命中或历史固顶给予额外资格。按码位逐候选计数，同一个字词在不同码位重复出现时分别计数。逻辑表达按显式名单统计；普通通用词也可表达因果、条件等含义，分类数量不等于词性标注或实际使用收益。",
	"",
	"| 固顶表 | 单字候选 | 多字候选 | 其中逻辑表达 | 未获准字词 |",
	"| --- | ---: | ---: | ---: | ---: |",
];
for (const file of readdirSync(rootPath()).filter(isGeneralFixedFile).sort()) {
	const words = readFileSync(rootPath(file), "utf8")
		.split(/\r?\n/u)
		.flatMap((line) =>
			line.startsWith("#") || !line.includes("\t")
				? []
				: line
						.split("\t")[1]
						.split(" ")
						.filter((word) => /\p{Script=Han}/u.test(word)),
		);
	const invalid = words.filter((word) => !fixedWordEligibility(file)(word));
	if (invalid.length)
		throw new Error(`${file} 存在未获准固顶：${invalid.join("、")}`);
	lines.push(
		`| \`${file}\` | ${words.filter((word) => [...word].length === 1).length} | ${words.filter((word) => [...word].length > 1).length} | ${words.filter((word) => shortcutPreference(word) === "logical").length} | 0 |`,
	);
}
lines.push(
	"",
	"冰雪兰道 `fd` 固定「费」，不再固定「肥／肺」。各方案保留声韵与五辅映射；三键词位没有合格候选时留空，105 个声辅字按实际声母及本槽的声调或首笔逐槽检查。",
	"",
);
const output = lines.join("\n");
const path = rootPath("reports/通用固顶词汇审计.md");
if (process.argv.includes("--check")) {
	if (readFileSync(path, "utf8").replace(/\r\n/gu, "\n") !== output)
		throw new Error("通用固顶词汇审计未同步");
} else writeFileSync(path, output, "utf8");
console.log("全部双拼固顶通用字词审计通过");
