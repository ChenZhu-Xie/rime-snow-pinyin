import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { connectorShortcutPlan } from "./lib/connector-shortcuts";
import { rootPath } from "./lib/paths";
const check = process.argv.includes("--check");
const schemas = ["snow_hedao", "snow_hepin", "snow_huandao"];
const only = process.argv.find((arg) => arg.startsWith("--schema="))?.slice(9);
if (only && !schemas.includes(only)) throw new Error(`Unknown schema ${only}`);
const pending = new Map<string, string>();
const dir = rootPath("lua/snow/shortcut_owners");
for (const schema of schemas.filter((schema) => !only || only === schema)) {
	const ones = new Map<string, string>(),
		reserved = new Set<string>();
	let section = "";
	for (const line of readFileSync(
		rootPath(`${schema}.fixed.txt`),
		"utf8",
	).split(/\r?\n/u)) {
		if (line.startsWith("#")) {
			section = line.slice(1).trim();
			continue;
		}
		if (!line.includes("\t")) continue;
		const [code, value] = line.split("\t");
		if (code.length === 1) ones.set(code, value.split(" ")[0]);
		if (["单字", "字母"].includes(section)) reserved.add(code);
	}
	const plan = connectorShortcutPlan(schema, ones, reserved);
	const content =
		plan.selected.map((e) => `${e.code}\t${e.word}\t${e.cost}`).join("\n") +
		"\n";
	const connectionDir = rootPath("lua/snow/connector_firsts");

	const firsts = [...plan.connectorFirsts.values()].sort((a, b) =>
		a.code.localeCompare(b.code),
	);
	const firstsFile = `${connectionDir}/${schema}.txt`;
	const firstsContent =
		firsts.map((entry) => `${entry.code}\t${entry.word}`).join("\n") + "\n";
	if (
		readFileSync(firstsFile, "utf8").replaceAll("\r\n", "\n") !== firstsContent
	)
		throw new Error(
			`${schema}: connector first choices stale, run bun scripts/generate-connectors.ts --schema=${schema}`,
		);

	const file = `${dir}/${schema}.txt`;
	if (check) {
		if (readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== content)
			throw new Error(`${schema}: shortcut owners stale`);
	} else pending.set(file, content);
	console.log(
		schema,
		JSON.stringify(
			Object.fromEntries(
				["direct", "connector", "SS", "SSB", "SSBB", "SBS", "multi"].map(
					(r) => [r, plan.selected.filter((e) => e.route === r).length],
				),
			),
		),
		"unassigned",
		plan.empty.length,
		"connection firsts",
		firsts.length,
		"unavoidable aliases",
		firsts.length - new Set(firsts.map((entry) => entry.word)).size,
	);
	Bun.gc(true);
}

// 全部选中方案的连接首选校验通过后才更新归属表。
if (pending.size) {
	mkdirSync(dir, { recursive: true });
	for (const [file, content] of pending) writeFileSync(file, content);
}
