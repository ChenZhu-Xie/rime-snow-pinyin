import {
	shortcutPreference,
	shortcutScore,
	functionalTier,
} from "./lib/shortcut-preference";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { connectorShortcutPlan } from "./lib/connector-shortcuts";
import { rootPath } from "./lib/paths";

const directory = rootPath("output/connector-shortcuts");
mkdirSync(directory, { recursive: true });
const report: string[] = [
	"# 大写连接与二字词简码联合分配",
	"",
	"按实际按键计：大写连接 S+Shift+键为三键，单字核心一至两码＋] 为两至三键，SS+空格为三键，SSB 后由下一声母顶屏为三键；SSBB 与 SBS+空格为四键，纳入分配但不声称比标准四码省键。普通词典候选、全码与用户学习不删除。分配是确定性的稀缺桶优先贪心，不声称全局最优或真实语料收益。",
	"",
	"|方案|旧三键覆盖参考|SS 固顶|SSB 固顶|SBS 可用桶|逻辑表达|日常词|",
	"|---|---:|---:|---:|---:|---:|---:|",
];
for (const [schema, name] of [
	["snow_hedao", "冰雪鹤道"],
	["snow_hepin", "冰雪鹤拼"],
	["snow_huandao", "冰雪鹮道"],
]) {
	const ones = new Map<string, string>();
	const reserved = new Set<string>();
	let section = "";
	for (const line of readFileSync(
		rootPath(`${schema}.fixed.txt`),
		"utf8",
	).split(/\r?\n/u)) {
		if (line.startsWith("#")) {
			section = line.slice(1).trim();
			continue;
		}
		if (!line.includes("\t")) continue;
		const [code, value] = line.split("\t");
		if (code.length === 1) ones.set(code, value.split(" ")[0]);
		if (["单字", "字母"].includes(section)) reserved.add(code);
	}
	const plan = connectorShortcutPlan(schema, ones, reserved);
	const payload = {
		schema,
		covered: Object.fromEntries(plan.covered),
		selected: plan.selected.map((entry) => ({
			...entry,
			category: shortcutPreference(entry.word),
			functionalLabel: functionalTier(entry.word, entry.weight),
			score: shortcutScore(entry.word, entry.weight),
		})),
		empty: plan.empty,
		zeroGainSbs: plan.zeroGainSbs,
	};
	writeFileSync(
		`${directory}/${schema}.json`,
		JSON.stringify(payload, null, 2) + "\n",
	);
	report.push(
		`|${name}|${plan.covered.size}|${plan.selected.filter((entry) => entry.route === "SS").length}|${plan.selected.filter((entry) => entry.route === "SSB").length}|${plan.zeroGainSbs}|${plan.selected.filter((entry) => shortcutPreference(entry.word) === "logical").length}|${plan.selected.filter((entry) => shortcutPreference(entry.word) === "everyday").length}|`,
	);
	writeFileSync(
		`${directory}/${schema}.tsv`,
		"code\tword\tweight\troute\tphysicalKeys\tcategory\tscore\n" +
			plan.selected
				.map(
					(entry) =>
						`${entry.code}\t${entry.word}\t${entry.weight}\t${entry.route}\t${entry.cost}\t${shortcutPreference(entry.word)}\t${shortcutScore(entry.word, entry.weight)}`,
				)
				.join("\n") +
			"\n",
	);
	console.log(schema, plan.covered.size, plan.selected.length);
}
writeFileSync(`${directory}/report.md`, report.join("\n") + "\n");
