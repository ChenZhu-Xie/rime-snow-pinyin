import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "./lib/paths";

const auditAll = JSON.parse(
	readFileSync(rootPath("config/shengbi-shortcuts.json"), "utf8"),
).schemas;

const names: Record<string, string> = {
	snow_liandao: "冰雪莲道",
	snow_landao: "冰雪兰道",
	snow_lanpin: "冰雪兰拼",
};

for (const schema of ["snow_liandao", "snow_landao", "snow_lanpin"] as const) {
	const audit = auditAll[schema];
	const pairs: Record<string, string> | undefined = audit?.initialPairs;
	assert.ok(
		pairs,
		`先运行 bun scripts/align-fixed-with-sipin.ts 更新 ${schema}`,
	);
	const entries = [
		...Object.entries(pairs),
		...Object.entries(audit.words as Record<string, string>),
	].sort();
	assert.equal(
		new Set(entries.map(([, word]) => word)).size,
		entries.length,
		`${schema} 简词归属必须唯一`,
	);
	const output =
		entries
			.map(([code, word]) => `${code}\t${word}\t${Math.max(3, code.length)}`)
			.join("\n") + "\n";
	const path = rootPath(`lua/snow/shortcut_owners/${schema}.txt`);
	if (process.argv.includes("--check"))
		assert.equal(readFileSync(path, "utf8").replace(/\r\n/gu, "\n"), output);
	else writeFileSync(path, output);
	console.log(
		`${names[schema]}简词唯一归属：SS/SSB ${Object.keys(pairs).length}，SBB ${Object.keys(audit.words).length}。`,
	);
}
