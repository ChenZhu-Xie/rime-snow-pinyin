"use strict";

const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const test = require("node:test");
const {
	benchmarkRoot,
	roleTablePath,
	flypySourceDirectory,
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

test("评测仓库和小鹤目录支持带空格路径，显式参数覆盖环境变量", (t) => {
	for (const key of [
		"CKT_BENCHMARK_ROOT",
		"FLYPY_SOURCE_DIR",
		"ProgramFiles",
		"LOCALAPPDATA",
	]) {
		const previous = process.env[key];
		t.after(() => {
			if (previous === undefined) delete process.env[key];
			else process.env[key] = previous;
		});
	}
	process.env.CKT_BENCHMARK_ROOT = "模型 目录";
	assert.equal(
		roleTablePath(),
		resolve("模型 目录", "tools/ckt_v4_upstream_role_tables.json"),
	);
	process.env.FLYPY_SOURCE_DIR = "便携 数据";
	assert.equal(flypySourceDirectory(), resolve("便携 数据"));
	assert.equal(flypySourceDirectory("指定 目录"), resolve("指定 目录"));
	delete process.env.FLYPY_SOURCE_DIR;
	const fs = require("node:fs");
	const root = fs.mkdtempSync(
		resolve(require("node:os").tmpdir(), "snow-path-"),
	);
	t.after(() => fs.rmSync(root, { recursive: true, force: true }));
	process.env.ProgramFiles = resolve(root, "programs");
	process.env.LOCALAPPDATA = resolve(root, "local");
	for (const base of [process.env.LOCALAPPDATA, process.env.ProgramFiles]) {
		const dir = resolve(base, "WindInput/data_custom");
		fs.mkdirSync(resolve(dir, "schemas"), { recursive: true });
		fs.writeFileSync(resolve(dir, "schemas/flypy.schema.toml"), "");
		assert.equal(flypySourceDirectory(), dir);
	}
});
