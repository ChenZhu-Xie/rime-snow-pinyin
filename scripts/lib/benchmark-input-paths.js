"use strict";

const { statSync } = require("node:fs");
const { join, resolve } = require("node:path");

// Shared by the Node.js research tools and Bun entry points. Resolve lazily
// so importing a standalone scoring function needs no external checkout.
function benchmarkRoot(directory = process.env.CKT_BENCHMARK_ROOT) {
	if (!directory?.trim())
		throw new Error("请指定评测仓库目录，或设置 CKT_BENCHMARK_ROOT");
	return resolve(directory);
}

function wdatDumpPath(file = process.env.FLYPY_WDAT_DUMP) {
	if (!file?.trim())
		throw new Error("请指定 --wdat-dump 或设置 FLYPY_WDAT_DUMP");
	const executable = resolve(file);
	if (!statSync(executable, { throwIfNoEntry: false })?.isFile())
		throw new Error(`找不到官方 wdat_dump：${executable}`);
	return executable;
}

function flypySourceDirectory(directory = process.env.FLYPY_SOURCE_DIR) {
	if (directory?.trim()) return resolve(directory);
	const installed = join(
		process.env.ProgramFiles || "C:/Program Files",
		"WindInput",
		"data_custom",
	);
	const local = process.env.LOCALAPPDATA;
	const candidates = [installed];
	if (local) candidates.push(join(local, "WindInput", "data_custom"));
	return resolve(
		candidates.find((dir) =>
			statSync(join(dir, "schemas", "flypy.schema.toml"), {
				throwIfNoEntry: false,
			})?.isFile(),
		) ?? installed,
	);
}

function roleTablePath() {
	return join(benchmarkRoot(), "tools/ckt_v4_upstream_role_tables.json");
}

module.exports = {
	benchmarkRoot,
	roleTablePath,
	flypySourceDirectory,
	wdatDumpPath,
};
