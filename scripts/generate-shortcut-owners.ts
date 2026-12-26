import { readFileSync } from "node:fs";
import { rootPath, writeOutput } from "./lib/paths";
import { readShortcuts } from "./lib/shortcut-data";
import { extraSchemas } from "./lib/runtime-assets";

// 固顶表是二简、声声辅、声辅辅简词的唯一来源。21×26 另有非固顶的短码。
for (const schema of extraSchemas) {
	const entries = new Map<string, string>();
	let section = "";
	for (const line of readFileSync(
		rootPath(schema + ".fixed.txt"),
		"utf8",
	).split(/\r?\n/)) {
		if (line.startsWith("#")) section = line.slice(1).trim();
		if (
			!["二简词", "声声辅简词", "630"].includes(section) ||
			!line.includes("\t")
		)
			continue;
		const [code, value] = line.split("\t");
		const word = value.split(" ")[0];
		if ([...word].length > 1) entries.set(code, word + "\t3");
	}
	const extended = ["snow_hepin", "snow_hedao", "snow_huandao"].includes(
		schema,
	);
	if (extended) {
		for (const [code, value] of readShortcuts("shortcut-extras.tsv", schema)) {
			if (entries.has(code) || !/[234]$/.test(value))
				throw new Error(schema + " 简码冲突或代价无效 " + code);
			entries.set(code, value.slice(0, -1) + "\t" + value.slice(-1));
		}
	}
	const rows = [...entries].sort(
		extended ? ([a], [b]) => a.localeCompare(b) : undefined,
	);
	writeOutput(
		rootPath("lua/snow/shortcut_owners", schema + ".txt"),
		rows.map(([key, value]) => key + "\t" + value).join("\n") + "\n",
	);
}
