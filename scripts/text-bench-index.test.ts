import { test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync, writeFileSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { ALL_BENCHMARK_SCHEMES as schemes } from "./lib/benchmark-schemes";
import { indexKey } from "./lib/text-bench-index-key";
import { attachPrevious, copyShard, shardKey } from "./lib/text-bench-index";

test("索引只跟随本方案的编码输入和共用词典", () => {
	const affected = (name: string) =>
		schemes
			.filter(
				(s) =>
					indexKey(s, ["dict"], () => "-") !==
					indexKey(s, ["dict"], (file) => (file === name ? "+" : "-")),
			)
			.map((s) => s.schemaId)
			.sort();
	expect(affected("dict")).toHaveLength(10);
	expect(affected("snow_hepin.fixed.txt")).toEqual(["snow_hepin"]);
	expect(affected("snow_shenyun_common.yaml")).toEqual([
		"snow_hedao",
		"snow_hepin",
	]);
	expect(affected("lua/snow/radical_sipin.txt")).toEqual(["snow_sipin"]);
	expect(affected("snow_bihua.dict.yaml")).toEqual([
		"snow_hepin",
		"snow_lanpin",
		"snow_sanpin",
		"snow_sipin",
	]);
	expect(affected("config/shengbi-shortcuts.json")).toEqual([
		"snow_lanpin",
		"snow_sanpin",
	]);
	expect(affected("snow_lanpin.schema.yaml")).toEqual([
		"snow_landao",
		"snow_lanpin",
	]);
	expect(affected("snow_liandao_common.yaml")).toEqual(["snow_liandao"]);
});
test("修改时间变化不重建，等长替换仍失效", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-key-"));
	try {
		const file = join(dir, "dict");
		const key = () => indexKey(schemes[0], [file]);
		writeFileSync(file, "甲");
		const base = key();
		utimesSync(file, 1000, 1000);
		expect(key()).toBe(base);
		writeFileSync(file, "乙");
		expect(key()).not.toBe(base);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
test("分组复用要求同首键固顶、原始顺序和排名逻辑一致", () => {
	const fixed = new Map([["ab", { word: "甲" }]]);
	const key = (raw = "ab", rev = "1") =>
		shardKey("a", Buffer.from(raw), fixed, rev);
	const before = key();
	fixed.set("b", { word: "丙" });
	expect(key()).toBe(before);
	expect(key("ba")).not.toBe(before);
	expect(key("ab", "2")).not.toBe(before);
	fixed.set("a", { word: "丁" });
	expect(key()).not.toBe(before);
});
test("复制命中组保留同成本候选次序，旧库没有分组表时回退", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-shard-"));
	const db = new Database(":memory:");
	try {
		const file = join(dir, "snow_test-" + "a".repeat(32) + ".sqlite");
		const old = new Database(file);
		const create = "CREATE TABLE routes(word,code,rank,mode)";
		old.exec(
			create +
				";INSERT INTO routes VALUES ('别','b',1,'i'),('安','az',1,'s'),('安','aa',1,'p')",
		);
		db.exec(create);
		expect(attachPrevious(db, dir, "snow_test")).toBeFalse();
		old.exec(
			"CREATE TABLE shards(digest,lo,hi);INSERT INTO shards VALUES ('ok',2,3)",
		);
		old.close();
		expect(attachPrevious(db, dir, "snow_other")).toBeFalse();
		expect(attachPrevious(db, dir, "snow_test")).toBeTrue();
		expect(copyShard(db, "new")).toBeFalse();
		expect(copyShard(db, "ok")).toBeTrue();
		expect(db.query("SELECT code FROM routes ORDER BY rowid").values()).toEqual(
			[["az"], ["aa"]],
		);
	} finally {
		db.close();
		rmSync(dir, { recursive: true, force: true });
	}
});
