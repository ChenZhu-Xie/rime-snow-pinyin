import { readFileSync, writeFileSync } from "node:fs";
import { uppercaseSections } from "./lib/desktop-uppercase";
import { rootPath } from "./lib/paths";

const file = rootPath("docs/connector-trial.md");
const source = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const sections = ["snow_hedao", "snow_hepin", "snow_huandao"].map(
	(schema) =>
		uppercaseSections(schema).find((section) => section.kind === "connectors")!,
);
const table = [
	"| 大写键 | 冰雪鹤道·匹配字桶 | 冰雪鹤道·默认追加 | 冰雪鹤拼·匹配字桶 | 冰雪鹤拼·默认追加 | 冰雪鹮道·匹配字桶 | 冰雪鹮道·默认追加 |",
	"| :---: | --- | :---: | --- | :---: | --- | :---: |",
	...sections[0].keys.map(
		(key, i) =>
			`| \`${key}\` | ${sections.flatMap((section) => [section.rows[0].values[i], section.rows[1].values[i]]).join(" | ")} |`,
	),
].join("\n");
const pattern = /^\| 大写键 \|[^\n]*\n(?:\|[^\n]*\n)+/mu;
if (!pattern.test(source)) throw new Error("大写连接文档缺少字表");
const expected = source.replace(pattern, table + "\n");
if (process.argv.includes("--check")) {
	if (source !== expected) throw new Error("大写连接文档字表未同步");
} else writeFileSync(file, expected);
console.log("大写连接文档字表与电脑／手机数据源一致");
