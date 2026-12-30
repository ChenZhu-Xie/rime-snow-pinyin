import { readFileSync } from "node:fs";
import { schemaSetting } from "./desktop-shortcuts";
import { rootPath } from "./paths";

export type UppercaseSection = {
	kind: "connectors" | "abbreviations" | "coding";
	title: string;
	keys: string[];
	rows: { label: string; values: string[] }[];
	notes: string[];
};
type ConnectorKey = {
	default: string;
	ordered?: boolean;
	buckets?: string[][];
	roles: { char: string; side: string }[];
	fallbackRoles?: { char: string; side: string }[];
};

function matchingBuckets(key: ConnectorKey): string {
	const buckets =
		key.buckets ??
		(key.ordered
			? key.roles.map((role) => [role.char])
			: [key.roles.map((role) => role.char)]);
	const ordinary =
		buckets
			.filter((bucket) => bucket.length)
			.map((bucket) => bucket.join(""))
			.join("→") || "—";
	const fallback = key.fallbackRoles
		?.filter(
			(role) => !key.roles.some((original) => original.char === role.char),
		)
		.map((role) => role.char)
		.join("");
	return fallback ? `${ordinary}＋${fallback}` : ordinary;
}

function abbreviationForms(): Map<string, string> {
	const source = readFileSync(rootPath("lua/snow/abbreviation.lua"), "utf8");
	const forms = new Map<string, string>([["A", "词词"]]);
	for (const [name, form] of [
		["lookup", (word: string) => `词${word}词`],
		["partial_lookup", (word: string) => `首${word}词`],
	] as const) {
		const body = source.match(
			new RegExp(`local ${name} = \\{([\\s\\S]*?)\\r?\\n\\}`),
		)?.[1];
		if (!body) throw new Error(`找不到大写略码映射：${name}`);
		for (const match of body.matchAll(/\["([A-Z])"\] = "([^"]+)"/gu))
			forms.set(match[1], form(match[2]));
	}
	for (const [key, form] of Object.entries({
		G: "字个／首个余",
		E: "首词",
		T: "末词",
		Y: "词首",
		I: "词末",
		O: "首词末",
		W: "词着词着",
		Q: "词来词去",
	}))
		forms.set(key, form);
	return forms;
}

export function uppercaseSections(schema: string): UppercaseSection[] {
	const processors = schemaSetting(
		`${schema}.schema.yaml`,
		"engine/processors",
	) as string[];
	const hasConnector = processors.includes(
		"lua_processor@*snow.connector*processor",
	);
	const hasAbbreviation = processors.includes(
		"lua_processor@*snow.abbreviation",
	);
	const sections: UppercaseSection[] = [];
	if (hasConnector) {
		const configuration = JSON.parse(
			readFileSync(rootPath("config/connector-trial.json"), "utf8"),
		) as { schemas: Record<string, { keys: Record<string, ConnectorKey> }> };
		const configurationKeys = configuration.schemas[schema]?.keys;
		if (!configurationKeys) throw new Error(`大写连接缺少字表：${schema}`);
		const keys = Object.keys(configurationKeys)
			.filter((key) => /^[a-z;/]$/u.test(key))
			.sort();
		if (keys.length !== (schema === "snow_chandao" ? 23 : 21))
			throw new Error(`${schema} 连接键数错误`);
		sections.push({
			kind: "connectors",
			title: "大写后置连字 · 开启「大写连接」时",
			keys: keys.map((key) =>
				key.toUpperCase().replace(";", ":").replace("/", "?"),
			),
			rows: [
				{
					label: "匹配字桶",
					values: keys.map((key) => matchingBuckets(configurationKeys[key])),
				},
				{
					label: "默认追加",
					values: keys.map((key) => configurationKeys[key].default),
				},
			],
			notes: [
				"同格并列字为同桶竞争；→ 表示依次回退；＋后为后备匹配字。",
				"短入口的推荐首选优先；后备匹配仅收录合格二字词；全部未命中才按「默认追加」补字。",
				schema === "snow_chandao"
					? "单声母＋Shift＋连接键共三键，分号和斜杠对应 : 和 ?。"
					: "单声母＋Shift＋连接键：三键，441 个高频二字词首选。",
				"两码核心＋Shift＋连接键已是四键，沿用自然候选，可用标准词码；长入口不占词、不驱动补字。",
				"合法核心后按大写键先预览，可补辅；空格／回车／选词数字确认。裸四声母的大写长词续写仍保留。",
			],
		});
	}
	if (hasAbbreviation) {
		const forms = abbreviationForms();
		sections.push({
			kind: "abbreviations",
			title: hasConnector
				? "大写结构略码 · 关闭「大写连接」时"
				: "大写结构略码 · 即时上屏",
			keys: [...forms.keys()],
			rows: [{ label: "生成结构", values: [...forms.values()] }],
			notes: [
				"词＝完整高亮候选；首／末／余＝首字／末字／除首字外的部分；G 对单字生成「字个」，O 仅用于二字词。",
				"候选不足四字时补辅后仍可用略码。四声母后的大写声母优先续写长词。",
			],
		});
	}
	if (!sections.length) {
		const note =
			schema === "snow_yipin"
				? "本方案使用并击音节与功能并击，没有固定的大写后置连字。"
				: schema === "snow_qingyun"
					? "大写声母／韵键用于续写与回头补码，没有固定的大写后接字。"
					: "大写韵键用于三字及以上简拼补韵，四声母后可大写续写长词，没有固定的大写后接字。";
		sections.push({
			kind: "coding",
			title: "本方案的大写键用途",
			keys: [],
			rows: [],
			notes: [note],
		});
	}
	return sections;
}
