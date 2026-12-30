import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "./lib/paths";
import { plainDailyHeat } from "./lib/plain-daily-heat";
import { latestCurrentBenchmark } from "./lib/current-layout-benchmark";

const snapshot = latestCurrentBenchmark()!;
const schema =
	process.argv.find((arg) => arg.startsWith("--schema="))?.slice(9) ??
	"snow_liandao";
const layouts: Record<string, [string, string, string]> = {
	snow_jiandao: ["S005", "", "classic"],
	snow_sanpin: ["S005", "", "classic"],
	snow_liandao: ["Liandao", "snow-jiandao-toned", "liandao"],
	snow_huandao: ["Huandao", "snow-huandao", "huandao"],
	snow_chandao: ["Chandao", "snow-chandao", "chandao"],
	snow_liudao: ["Liudao", "snow-liudao", "liudao"],
	snow_zhudao: ["Zhu", "shenyun-23x23", "zhu"],
	snow_zhupin: ["Zhu", "shenyun-23x23", "zhu"],
};
assert.ok(layouts[schema], schema);
const [scheme, mapping, filename] = layouts[schema];
const id = mapping
	? JSON.parse(
			readFileSync(rootPath("config", mapping + "-mapping.json"), "utf8"),
		).id
	: "S005";
assert.equal(snapshot.layoutIds[scheme], id);
const data =
	scheme === "S005"
		? plainDailyHeat("S005")
		: snapshot.native[scheme].dailyHeat;
assert.equal(data.hits, 2149);
const rows = [
	"QWERTYUIOP",
	"ASDFGHJKL;",
	data.heat_map["/"] ? "ZXCVBNM,./" : "ZXCVBNM,.",
];
assert.equal(
	[...rows.join("")].reduce(
		(n, k) => n + (data.heat_map[k.toLowerCase()] ?? 0),
		0,
	),
	data.hits,
);
const maximum = Math.max(...(Object.values(data.heat_map) as number[]));
const cells = rows.flatMap((row, i) =>
	[...row].map((key, j) => {
		const count = data.heat_map[key.toLowerCase()] ?? 0;
		const percent = ((100 * count) / data.hits).toFixed(3);
		const x = 18 + j * 76 + i * 18,
			y = 22 + i * 84;
		return `<g data-mxkey="${key}"><title>${key}：${count} 次，${percent}%</title><rect x="${x}" y="${y}" width="68" height="76" rx="7" fill="hsl(145 18% ${97 - (50 * count) / maximum}%)" stroke="#9cad9e"/><text x="${x + 10}" y="${y + 23}" font-size="18" fill="#30483a">${key}</text><text x="${x + 34}" y="${y + 49}" text-anchor="middle" font-size="14" fill="#30483a">${percent}%</text><text x="${x + 34}" y="${y + 65}" text-anchor="middle" font-size="10" fill="#5a6c60">${count} 次</text></g>`;
	}),
);
const output = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 304" role="img" aria-labelledby="title desc" font-family="Segoe UI, Microsoft YaHei, sans-serif"><title id="title">日常八场景文稿纯双拼键频图（含标点）</title><desc id="desc">${id}；benchmark 冻结日常文稿，共 2149 击键；只含纯双拼与标点。每键占比为该键次数除以全部 2149 击键。</desc><rect width="820" height="304" fill="#fbfcfa"/>${cells.join("")}<text x="18" y="294" font-size="12" fill="#526559">${id} · 2149 击键 · 含标点，不含形辅、空格与选重</text></svg>\n`;
const path = rootPath(`docs/${filename}-keyboard-heat.svg`);
if (process.argv.includes("--check"))
	assert.equal(readFileSync(path, "utf8").replace(/\r\n/gu, "\n"), output);
else writeFileSync(path, output);
