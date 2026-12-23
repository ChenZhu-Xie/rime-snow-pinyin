"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const test = require("node:test");
const {
	benchmarkRoot,
	wdatDumpPath,
} = require("../lib/benchmark-input-paths.js");

test("外部评测路径按参数、环境变量顺序选取，缺失时给出配置提示", (t) => {
	for (const [key, lookup] of [
		["CKT_BENCHMARK_ROOT", benchmarkRoot],
		["FLYPY_WDAT_DUMP", wdatDumpPath],
	]) {
		const previous = process.env[key];
		t.after(() => {
			if (previous === undefined) delete process.env[key];
			else process.env[key] = previous;
		});
		delete process.env[key];
		assert.throws(() => lookup(), new RegExp(key));
		process.env[key] = __filename;
		assert.equal(lookup(), __filename);
		assert.equal(lookup(process.execPath), process.execPath);
	}
	assert.equal(benchmarkRoot("外部 评测"), resolve("外部 评测"));
	assert.throws(() => wdatDumpPath(__dirname), /wdat_dump/u);
});
