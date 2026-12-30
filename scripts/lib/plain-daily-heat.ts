import { readFileSync } from "node:fs";
import { SpellingAlgebra } from "./algebra";
import { rootPath } from "./paths";

const layouts = {
	S005: ["snow_sanpin.schema.yaml", "sanpin_algebra"],
	OC21: ["snow_lanpin.schema.yaml", "sanpin_algebra"],
	Zhu: ["snow_zhupin.schema.yaml", "sanpin_algebra"],
	RC26: ["snow_shenyun_common.yaml", "shenyun_algebra"],
};

// 无调布局只取标准声韵二码，排除 derive 分支、调码和简码。
export function plainDailyHeat(layout: keyof typeof layouts) {
	const [file, field] = layouts[layout];
	const algebra = new SpellingAlgebra(rootPath(file), field, { derive: false });
	const { counts }: { counts: Record<string, number> } = JSON.parse(
		readFileSync(rootPath("scripts/data/daily-syllable-counts.json"), "utf8"),
	);
	const heat_map: Record<string, number> = {};
	for (const [token, n] of Object.entries(counts)) {
		const code = /^[,.]$/u.test(token)
			? token
			: algebra.apply(token + "1").slice(0, 2);
		if (!/^(?:[a-z;/]{2}|[,.])$/u.test(code))
			throw new Error(layout + "/" + token);
		for (const key of code) heat_map[key] = (heat_map[key] ?? 0) + n;
	}
	return { hits: Object.values(heat_map).reduce((a, b) => a + b, 0), heat_map };
}
