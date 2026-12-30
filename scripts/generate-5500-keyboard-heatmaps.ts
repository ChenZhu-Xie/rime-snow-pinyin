// 只读取已验证的 5500 字报告，不调用 Rime 或重跑最优切分。
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import {
	benchmarkHeatmapReport,
	productionHeatmapReport,
	renderProductionHeatmapReport,
	readHeatmapReport,
	renderBenchmarkHeatmapGallery,
	updateBenchmarkHeatmapReadme,
	writeBenchmarkHeatmaps,
	writeProductionHeatmaps,
	readProductionHeatmaps,
} from "./lib/benchmark-heatmaps";
import { updateGiteeReadme } from "./generate-gitee-readme";
import { rootPath } from "./lib/paths";

const check = process.argv.includes("--check");
const report = process.argv.includes("--readme-only")
	? null
	: readHeatmapReport();
if (report) writeBenchmarkHeatmaps(report, check);
writeProductionHeatmaps(check);
const summary = renderProductionHeatmapReport();
const summaryPath = rootPath(productionHeatmapReport);
if (check)
	assert.equal(
		readFileSync(summaryPath, "utf8").replaceAll("\r\n", "\n"),
		summary,
		productionHeatmapReport,
	);
else writeFileSync(summaryPath, summary);
for (const filename of [
	"README.md",
	...(report ? [benchmarkHeatmapReport] : []),
]) {
	const path = rootPath(filename);
	const source = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
	const updated =
		!report || filename.startsWith("README")
			? updateBenchmarkHeatmapReadme(source)
			: source.replace(
					/(?:## 实际击键热力图\n[\s\S]*?)?## 带调方案规则/u,
					`${renderBenchmarkHeatmapGallery(report)}\n\n## 带调方案规则`,
				);
	if (check) assert.equal(source, updated, `${filename} 需要重新生成`);
	else if (source !== updated) writeFileSync(path, updated);
}
updateGiteeReadme(check);
console.log(
	`${check ? "已校验" : "已生成"} ${Object.keys(report?.schemes ?? {}).length} 份历史图及 ${Object.keys(readProductionHeatmaps()).length} 份 README 全按键图。`,
);
