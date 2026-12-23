"use strict";

const { statSync } = require("node:fs");
const { resolve } = require("node:path");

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

module.exports = { benchmarkRoot, wdatDumpPath };
