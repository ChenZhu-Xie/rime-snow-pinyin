import { readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "./lib/paths";

const audit = JSON.parse(
	readFileSync(rootPath("config/shengbi-shortcuts.json"), "utf8"),
) as {
	schemas: Record<
		string,
		{
			characters: Record<string, string>;
			words: Record<string, string>;
			fallbackCharacters: Record<string, string>;
			vacantWordCodes: string[];
		}
	>;
};
const groups = [
	["冰雪兰道", "snow_landao"],
	["冰雪兰拼", "snow_lanpin"],
	["冰雪键道", "snow_jiandao"],
	["冰雪三拼", "snow_sanpin"],
	["冰雪莲道", "snow_liandao"],
] as const;
const names: Record<string, string> = {
	snow_landao: "冰雪兰道",
	snow_lanpin: "冰雪兰拼",
	snow_jiandao: "冰雪键道",
	snow_sanpin: "冰雪三拼",
	snow_liandao: "冰雪莲道",
};
const lines = [
	"# 21×21 声辅字与声辅辅简词",
	"",
	"本页由 `bun scripts/generate-shengbi-doc.ts` 生成；字词表及排除依据见 [机器可读审计](../config/shengbi-shortcuts.json)。",
	"",
	"参考用户指定的[声笔飞单教程](https://ding.tansongchen.com/tutorial/collection/second/sbfd)，将声笔字独立占用声辅位；本仓库保留其标准单字候选，采用让位实现出简让全。",
	"",
	"每套方案分配 105 个声辅单字。冰雪兰道、冰雪键道、冰雪莲道取声母和拆分表的首位形辅，横、竖、撇、点、折对应 `v/i/u/o/a`。冰雪兰拼、冰雪三拼按本字实际读音取声母和一至四声，对应 `i/v/u/a`；轻声键 `o` 比较同声母的轻声字和点起笔字，其他没有合格调读的槽也按同键首笔补齐。冰雪三拼的 `kv` 取横、`ri` 取竖。拼系列按本读音相对本字最高读音的权重折算字频。轻声读音达到同槽最高点起笔读音字频的一半即可得到两倍轻声偏好；低于此线的字仍可凭自己的点起笔参选。五个声辅位和可竞争的声韵单字位按加权字频乘积做唯一匹配。有效读音字频至少一万时，能独立使用、后面可接多种词组的字（如「把、被、让、从」）在声辅位享有两倍位置偏好；句末语气词在声韵位享有两倍位置偏好。用法依据可审阅的字表，词典中的复合词数量不作为独立搭配次数。",
	"",
	"选字排除本方案所有一简字以及已有独立键的「的／了」，以用户提供的声笔飞单 11.0 单字词频为主要参考，明确列出的逻辑、介词、副词及常用起承转合单字达到参考字频权重一万后最多给予两倍偏好；不采用分类硬优先，频率差距超过两倍时高频项优先；只采用本仓库权重大于 2 的真实读音；道系列使用拆分表首位形辅，拼系列补位使用 G／通用字形首笔。冻结词频位于 `scripts/data/shengbi-character-frequency.tsv`，文件头记录原词典 SHA-256，不依赖本机 Rime 目录，也不照搬声笔飞单的键位或选字。",
	"",
	"一简字和声辅字采用同一让位规则：本身简码保持优先；其他单字路径即使直接输入完整编码、改走另一读音、处于整句模式或经历退格，都让位于普通候选，原候选保留。如果只有该字可选，仍能输入。更长固顶不再重复占用这些字，英数字母入口保留。笔画与拼音反查继续按原规则显示。",
	"",
	"「声辅辅」优先固定二字词，优先高频逻辑连接、介词、副词，再考虑日常词。形辅方案仍取末字前两形辅，调辅方案取第二字的声调与首笔。最低词典权重为一千；广泛衔接表达达到一万权重后给予两倍偏好，普通日常词只给予 1.25 倍偏好；低于门槛不加分，不允许功能标签压过明显更常用的词；不为填满码位塞入低频生硬项、三字词、四字词或没有合法读音的词。",
	"",
	"分配前统一排除其他三键内的二字简词，包括显式固顶、声声空桶和声声辅的系统首选，以及叠字、追加「是／的／了」等快捷组合。声声空桶首选按空用户词典的词频模型推导，机器审计逐词列出原入口；个人后续调频不作为生成输入。已分配的简词在声声空桶继续补辅到四码及更长时后置并保留；普通「两字各取声韵」标准四码二字词及其标准补辅路径保持原有排序，允许继续这样输入同一个词。",
	"",
	"经典方案的占桶模拟按运行时 `Projection` 执行 `vacancy/canonical_format`，以最终规范分支占桶；兼容的 `derive` 分支保留查询能力。简词覆盖枚举全部派生声母，不将空桶中会被形辅过滤器移除的旧单字固顶当作简词屏障。真实候选审计穷举每套 2,667 个三键内物理入口，并分别由两个 librime 版本检查。",
	"",
	"简码沿用现有顶功：声辅字后接声母可以顶出前字，标点也可以顶屏。声辅辅的第二个辅键继续细化简词，不会顶出声辅字。固定编码用户词典名称加 `_sb1`，旧库保留，避免旧二码词记录污染新单字入口；普通 `snow_pinyin` 词频学习沿用原库。",
	"",
	"声辅辅与 21×26 共用 `shortcut-allocation.ts` 分配器：先按候选稀缺程度和词频偏好选择，再通过同成本挪词链补空桶，不牺牲已有更短入口。已有三键覆盖仍作为保留集合，声辅辅补位不重复占用这些入口。无合法或足够频率候选的桶继续留空，不为填满而造词。",
	"",
	"运行时与 21×26 共用 `shortcut_order.lua` 的首选让位和历史重排保护，最多暂存一百个候选；没有替代项或达到预算时保留原序，防止无界扫描。方案各自判断标准与非标准路径，共用模块不改变词频、quality 或词典内容。冰雪兰道、冰雪兰拼和冰雪莲道另将 SS／SSB／SBB 联合去重：三键以内的声声入口回收属于其他简码的二字词，四码以上只让位并保留；标准四码二字词及其补辅保留。经典键道与经典三拼的现有归属合同保持原样。",
	"",
	"以上词长和留空约束用于生产词表；用户手动自定义固顶仍可覆盖默认词长或占用空槽。一简字、声辅字和声声补辅简词只让出首选，保留在后续候选中；历史首选重排后也会再次检查简码让位，并记录实际展示的首选。",
	"",
	"## 常用度与功能偏好",
	"",
	"全部默认固顶先通过跨场景通用字词白名单，再在合格候选中比较频率。器官专用字、专名和领域术语不再参与补位；逻辑连接、指代、时序、判断和日常表达按真实编码竞争，空槽不强填。名单、全表审计与重建命令见 [固顶选词原则](fixed-candidates.md)。",
	"",
	"声辅辅补位保持现有编码、千频门槛和三键内简词去重，按语义补充白名单中的连接表达与生活用词，例如「曾经、而已、办法、回家、钥匙、饭菜」；不因词库权重高就收录「保障」等本轮未认可的词。拼系列按末字声调与首笔分桶，轻声等组合可用词较少；单字助词不能直接填二字词位，仍无合适词的桶继续留空。",
	"",
	"单字用冻结单字字频，二字词用词库排序权重；两者不混用。词库权重经过人工调频，不代表实际使用次数或概率。明确搭配字词名单只是最多两倍的人工偏好（普通日常二字词 1.25 倍），不是语法词性评判，也不保证逻辑词占多数。「用」保留，不再被「愈」挤出；「故而、倘若、遂」不禁用，但仍须有足够频率才能竞争。标准码候选权重不变。",
	"",
	"轻声兼读来自 `scripts/data/neutral-word-readings.tsv` 的逐词审阅；保留原本调，新增单字音节仅以权重 1 支持词语。词语维持千频门槛，叠词和尾字键可构造表达仍排除；「揉搓」从自然三键声声入口迁移到 rov，标准四码及补辅保留。专用 `;`／`/` 已覆盖「的／了」，不能重复补入。来源和生成流程见 [固顶约束](fixed-candidates.md)。",
	"",
	"## 空间审计",
	"",
	"旧版五套方案的声辅区均为 105 个二字简词位。当前每套完整分配 105 个声辅字且与一简字无交集；525 个声辅辅槽按真实读音、常用度和唯一归属分配，无合适词的槽留空，现行数量见下表。冰雪兰拼、冰雪三拼的 juo 使用「精准」（首字 j、末字三声 u、点起笔 o），当前没有单字补位。补位单字不重复已有两键固顶，使用独立 Candidate，禁止从此入口学习到其他音码桶。历史 `# 630` 段名保留供读取器使用，不再宣称该区完整分配 630 个词。",
	"",
	"| 方案 | 声辅单字 | 声辅辅二字词 | 声调笔单字 | 空置声辅辅 |",
	"| --- | ---: | ---: | ---: | ---: |",
	...Object.entries(audit.schemas).map(
		([schema, data]) =>
			`| ${names[schema]} | ${Object.keys(data.characters).length} | ${Object.keys(data.words).length} | ${Object.keys(data.fallbackCharacters).length} | ${data.vacantWordCodes.length} |`,
	),
	"",
];
for (const [title, schema] of groups) {
	const tone = schema === "snow_lanpin" || schema === "snow_sanpin";
	lines.push(
		`## ${title}声辅字`,
		"",
		tone
			? "| 首码 | 二声 v | 一声 i | 三声 u | 轻声／点 o | 四声 a |"
			: "| 首码 | 形辅 v | 形辅 i | 形辅 u | 形辅 o | 形辅 a |",
		"| --- | --- | --- | --- | --- | --- |",
	);
	for (const first of [..."bpmfdtnlgkhjqxzcsrywe"].sort())
		lines.push(
			`| ${first} | ${[..."viuoa"].map((second) => audit.schemas[schema].characters[first + second]).join(" | ")} |`,
		);
	lines.push("");
}
lines.push(
	"## 生成与验证",
	"",
	"```powershell",
	"just shengbi",
	"just shengbi --check",
	"bun scripts/生成神韵固顶词.ts --check",
	"bun scripts/验证神韵双拼.ts",
	"bun run --cwd scripts test:corpus",
	"```",
	"",
	"本机仅运行静态、生成、语料及纯 Lua 检查。真实候选、顶功、标准四码不让位与缓冲组词由推送后的 GitHub Actions 在两个 librime 版本验证；不在本机运行 Mira。",
	"",
);
const output = lines.join("\n");
const path = rootPath("docs/shengbi.md");
if (process.argv.includes("--check")) {
	if (readFileSync(path, "utf8").replace(/\r\n/gu, "\n") !== output)
		throw new Error("docs/shengbi.md 未同步");
} else writeFileSync(path, output, "utf8");
