import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { rootPath } from "./lib/paths";

const audit = JSON.parse(
	readFileSync(rootPath("config/shengbi-shortcuts.json"), "utf8"),
).schemas.snow_liandao;
const pairs: Record<string, string> = audit.initialPairs;
assert.ok(
	pairs,
	"先运行 bun scripts/align-fixed-with-sipin.ts --schema=snow_liandao",
);
const entries = [
	...Object.entries(pairs),
	...Object.entries(audit.words as Record<string, string>),
].sort();
assert.equal(
	new Set(entries.map(([, word]) => word)).size,
	entries.length,
	"简词归属必须唯一",
);
const output =
	entries
		.map(([code, word]) => `${code}\t${word}\t${Math.max(3, code.length)}`)
		.join("\n") + "\n";
const path = rootPath("lua/snow/shortcut_owners/snow_liandao.txt");
if (process.argv.includes("--check"))
	assert.equal(readFileSync(path, "utf8").replace(/\r\n/gu, "\n"), output);
else writeFileSync(path, output);
console.log(
	`冰雪莲道简词唯一归属：SS/SSB ${Object.keys(pairs).length}，SBB ${Object.keys(audit.words).length}。`,
);
