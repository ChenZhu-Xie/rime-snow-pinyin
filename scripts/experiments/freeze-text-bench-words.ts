import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rootPath } from "../lib/paths";
import type { Evidence } from "../lib/text-bench-audit";
import probes from "../data/text-bench-probes.json";
const folder = Bun.argv[2];
if (!folder) throw Error("请传入各方案 JSON 观测所在目录");
const out = [
	"# 空白词库、关闭学习。来源和复现见 docs/text-bench.md。",
	"# schema_id  词  编码  候选序号  i 立即 / p 可顶 / s 确认",
];
for (const [id, words] of Object.entries(probes)) {
	const {
		schema,
		evidence,
		menus,
	}: { schema: string; evidence: Evidence; menus: Record<string, string[]> } =
		JSON.parse(readFileSync(join(folder, id + ".json"), "utf8"));
	if (schema !== id) throw Error("方案不一致 " + id);
	for (const word of Object.keys(words)) {
		const routes = evidence[word];
		if (!routes?.length) throw Error("词语缺少观测 " + id + word);
		const cost = (code: string) =>
			code.length + (code.match(/[A-Z]/g)?.length ?? 0);
		const best = Math.min(
			...routes.filter((r) => r.rank === 1).map((r) => cost(r.code)),
		);
		for (const { code, rank, mode } of routes) {
			if (menus[code]?.[rank - 1] !== word)
				throw Error("候选不符 " + id + code);
			// Keep competitors and paths within one confirmation of the cheapest first.
			if (cost(code) <= best + 1)
				out.push([id, word, code, rank, mode].join("\t"));
		}
	}
}
writeFileSync(
	rootPath("scripts/data/text-bench-words.tsv"),
	out.join("\n") + "\n",
);
