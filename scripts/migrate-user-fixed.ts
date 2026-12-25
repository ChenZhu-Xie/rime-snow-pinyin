// 旧版专属固顶库的文本快照。整个流程只创建新文件，不打开 LevelDB。
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { rootPath } from "./lib/paths";

const header = "目标码\t旧码\t顺位\t词条\t当前同码固顶";
const checkSchema = (id: string) => {
	if (!["snow_sanpin", "snow_jiandao"].includes(id))
		throw new Error("仅适用于经典冰雪三拼和冰雪键道的专属固顶库");
};
const valid = (s: string) => s.length > 0 && !/[\s\p{Cc}]/u.test(s);
const clean = (s: string) => s.replace(/^\uFEFF/u, "").split(/\r?\n/u);
const reviewHeader = (id: string) => "# snow-fixed-review v1 " + id;

export function reviewSnapshot(id: string, source: string, defaults: string) {
	checkSchema(id);
	const words = new Map<string, string>();
	for (const line of clean(defaults)) {
		if (!line || line.startsWith("#")) continue;
		const [code, list] = line.split("\t");
		if (list) words.set(code, list);
	}
	const rows = [reviewHeader(id), header];
	let skipped = 0;
	for (const [i, line] of clean(source).entries()) {
		if (!line) continue;
		if (line.startsWith("#")) {
			const db = line.match(/^#@\/db_name\s+(.+)$/u)?.[1]?.trim();
			if (db && db !== id && db !== id + ".userdb")
				throw new Error("快照库名不匹配：" + db);
			continue;
		}
		const match = line.match(/^([^\s]+) \t([^\t]+)\tc=(\d+) d=0 t=1$/u);
		if (!match || !Number.isSafeInteger(Number(match[3])))
			throw new Error("第 " + (i + 1) + " 行不是上游固顶快照记录");
		const [, code, word, count] = match;
		const rank = Number(count) % 20;
		if (rank === 0 || rank === 19) {
			skipped++;
			continue;
		}
		if (!valid(word) || word === "∅")
			throw new Error("无法无损表示词条，行 " + (i + 1));
		rows.push(["", code, rank, word, words.get(code) ?? ""].join("\t"));
	}
	if (rows.length === 2) throw new Error("没有可迁移的有效固顶");
	return { text: rows.join("\n") + "\n", skipped };
}

export function convertReview(id: string, source: string) {
	checkSchema(id);
	const [schema, columns, ...lines] = clean(source);
	if (schema !== reviewHeader(id) || columns !== header)
		throw new Error("核对表格式或方案不匹配");
	const entries = new Map<string, string[]>();
	for (const [i, line] of lines.entries()) {
		if (!line) continue;
		const fields = line.split("\t");
		const [target, old, index, word] = fields;
		const rank = Number(index);
		if (
			fields.length !== 5 ||
			!valid(old) ||
			!valid(word) ||
			word === "∅" ||
			!/^([1-9]|1[0-8])$/u.test(index)
		)
			throw new Error("核对表行格式错误：" + (i + 3));
		if (!target) continue;
		if (!/^[A-Za-z]{1,32}$/u.test(target))
			throw new Error("请核对目标字母码，行 " + (i + 3));
		const list = entries.get(target) ?? [];
		if (list[rank - 1] || list.includes(word))
			throw new Error("同码顺位冲突或词条重复：" + target);
		list[rank - 1] = word;
		entries.set(target, list);
	}
	if (!entries.size) throw new Error("请在核对表中填写需要迁移的目标码");
	const linesOut = ["# snow-user-fixed v1", "# schema: " + id];
	for (const [code, items] of entries)
		linesOut.push(code + "\t" + Array.from(items, (w) => w ?? "∅").join(" "));
	return linesOut.join("\n") + "\n";
}

if (import.meta.main) {
	const [mode, id, input, output] = process.argv.slice(2);
	checkSchema(id);
	if (!input || !output || !["review", "convert"].includes(mode))
		throw new Error("用法：review 或 convert，后接方案 ID、输入和新输出路径");
	if (mode === "review" && basename(input) !== id + ".userdb.txt")
		throw new Error("请选择对应方案的 .userdb.txt 快照");
	const source = new TextDecoder("utf-8", { fatal: true }).decode(
		readFileSync(input),
	);
	const review =
		mode === "review"
			? reviewSnapshot(
					id,
					source,
					readFileSync(rootPath(id + ".fixed.txt"), "utf8"),
				)
			: null;
	const result = review?.text ?? convertReview(id, source);
	writeFileSync(output, result, { flag: "wx", mode: 0o600 });
	if (review) console.log("跳过取消或屏蔽记录：" + review.skipped);
	console.log("已生成 " + output);
}
