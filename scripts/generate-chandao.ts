import { readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "./lib/paths";
import { marginalSyllableRules } from "./lib/marginal-syllables";

const mapping = JSON.parse(
	readFileSync(rootPath("config/snow-chandao-mapping.json"), "utf8"),
) as {
	id: string;
	initialMap: Record<string, string>;
	toneRowsByTone: Record<string, number>;
	rhymeGroups: Array<{ finals: string[]; keys: string[] }>;
};
// 用 ~ 分隔运算，/ 本身是声韵键；禁止生成不可解析的 xform/...///。
const rule = (from: string, to: string) => `  - xform~${from}~${to}~`;
const yw: Record<string, string> = {
	yi: "i",
	ya: "ia",
	yao: "iao",
	ye: "ie",
	you: "iou",
	yan: "ian",
	yin: "in",
	yang: "iang",
	ying: "ing",
	yong: "iong",
	yo: "io",
	yu: "v",
	yue: "ve",
	yuan: "van",
	yun: "vn",
	wu: "u",
	wa: "ua",
	wai: "uai",
	wei: "uei",
	wan: "uan",
	wen: "uen",
	wang: "uang",
	weng: "ueng",
	wo: "uo",
};
const rules = [
	`  # ${mapping.id}；由 scripts/generate-chandao.ts 生成。`,
	...marginalSyllableRules(true).map((r) => `  - ${r}`),
	rule("(^| )r5(?= |$)", "$1er5"),
	...Object.entries(yw)
		.sort(([a], [b]) => b.length - a.length || a.localeCompare(b))
		.map(([syllable, final]) =>
			rule(
				`(^| )${syllable}(?=\\d)`,
				`$1${mapping.initialMap[syllable[0].toUpperCase()]}${final}`,
			),
		),
	rule("([jqx])u", "$1v"),
	...[
		["ue", "ve"],
		["ui", "uei"],
		["iu", "iou"],
		["un", "uen"],
	].map(([from, to]) => rule(`${from}(?=\\d)`, to)),
	...["A", "E", "O"].map((head) =>
		rule(`(^| )(?=${head.toLowerCase()})`, `$1${mapping.initialMap[head]}`),
	),
	...Object.entries(mapping.initialMap)
		.filter(([head]) => head === head.toLowerCase())
		.sort(([a], [b]) => b.length - a.length || a.localeCompare(b))
		.map(([head, key]) => rule(`(^| )${head}`, `$1${key}`)),
	...mapping.rhymeGroups
		.flatMap((g) => g.finals.map((final) => ({ final, keys: g.keys })))
		.sort(
			(a, b) =>
				b.final.length - a.final.length || a.final.localeCompare(b.final),
		)
		.flatMap(({ final, keys }) =>
			Object.entries(mapping.toneRowsByTone).map(([tone, row]) =>
				rule(`${final}${tone}(?= |$)`, keys[row]),
			),
		),
	"  - xlit~QWERTYUIOPASDFGHJKLZXCVBNM~qwertyuiopasdfghjklzxcvbnm~",
];
const path = rootPath("snow_chandao.schema.yaml");
const source = readFileSync(path, "utf8").replace(/\r\n/gu, "\n");
const rendered = source.replace(
	/^shenyun_algebra:\n[\s\S]*?(?=\n[^ #\n])/mu,
	`shenyun_algebra:\n${rules.join("\n")}\n`,
);
if (process.argv.includes("--check")) {
	if (source !== rendered) throw new Error("冰雪蝉道带调代数需要重新生成。");
} else writeFileSync(path, rendered);
console.log(
	`${mapping.id}：带调声韵代数已${process.argv.includes("--check") ? "校验" : "生成"}。`,
);
