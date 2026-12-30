import { test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import {
	mkdtempSync,
	renameSync,
	rmSync,
	writeFileSync,
	utimesSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { ALL_BENCHMARK_SCHEMES as schemes } from "./lib/benchmark-schemes";
import { indexKey } from "./lib/text-bench-index-key";
import {
	openRoutes,
	readRoutes,
	routesReady,
	routeLookup,
} from "./lib/text-bench-routes";
import { shardKey } from "./lib/text-bench-index";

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
	expect(affected("dict")).toHaveLength(14);
	expect(affected("scripts/generate_full_benchmark_reports.ts")).toEqual([]);
	expect(affected("scripts/lib/benchmark-replay.ts")).toEqual([]);
	expect(affected("scripts/lib/benchmark-dictionary.ts")).toHaveLength(14);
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
		"snow_zhupin",
	]);
	expect(affected("config/shengbi-shortcuts.json")).toEqual([
		"snow_lanpin",
		"snow_sanpin",
		"snow_zhupin",
	]);
	expect(affected("snow_lanpin.schema.yaml")).toEqual([
		"snow_landao",
		"snow_lanpin",
	]);
	expect(affected("snow_liandao_common.yaml")).toEqual(["snow_liandao"]);
	expect(affected("snow_liudao_common.yaml")).toEqual(["snow_liudao"]);
	expect(affected("snow_chandao.schema.yaml")).toEqual(["snow_chandao"]);
	expect(affected("snow_landao_chaifen.dict.yaml")).toContain("snow_chandao");
	expect(affected("lua/snow/radical_jiandao.txt")).toContain("snow_chandao");
	expect(affected("config/shenyun-21x26-mapping.json")).toEqual([
		"snow_chandao",
		"snow_hedao",
		"snow_hepin",
		"snow_huandao",
	]);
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
test("沿用按词索引，仅写入变动行，跨组保序，源库保持可读", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-routes-"));
	const file = (n: string) =>
		join(dir, "snow_test-" + n.repeat(32) + ".sqlite");
	try {
		const legacy = new Database(file("0"));
		legacy.exec(
			"CREATE TABLE routes(word); CREATE INDEX by_word ON routes(word)",
		);
		legacy.close();
		const first = openRoutes(file("1"), dir, "snow_test", [
			"fixed",
			"a",
			"b",
			"c",
			"d",
			"e",
		]);
		try {
			expect(first.incremental).toBeFalse();
			for (const [slot, codes] of [
				["f"],
				["a", "aa"],
				["b"],
				["c"],
				["d"],
				["e"],
			].entries())
				first.write(slot, (put) => {
					for (const code of codes) put("甲", code, 1, "p");
				});
			expect(first.finish()).toBe(7);
		} finally {
			first.close();
		}
		const prior = new Database(file("1"), { readonly: true });
		const second = openRoutes(file("2"), dir, "snow_test", [
			"fixed",
			"a2",
			"b",
			"c",
			"d",
		]);
		try {
			expect(second.incremental).toBeTrue();
			second.write(0, (put) => {
				put("甲", "f", 1, "p");
				put("甲", "ff", 1, "p");
			});
			second.write(1, (put) => put("甲", "a", 2, "i"));
			for (const slot of [2, 3, 4])
				expect(
					second.write(slot, () => {
						throw Error("不应重新生成");
					}),
				).toBeFalse();
			expect(second.finish()).toBe(4);
		} finally {
			second.close();
		}
		const db = readRoutes(file("2"));
		try {
			const query = "SELECT code FROM routes WHERE word='甲' ORDER BY rowid";
			expect(prior.query(query).values().flat()).toEqual([
				"f",
				"a",
				"aa",
				"b",
				"c",
				"d",
				"e",
			]);
			expect(db.query(query).values().flat()).toEqual([
				"f",
				"ff",
				"a",
				"b",
				"c",
				"d",
			]);
			expect(
				db.query("SELECT rank,mode FROM routes WHERE code='a'").values(),
			).toEqual([[2, "i"]]);
			expect(db.query("PRAGMA integrity_check").values()).toEqual([["ok"]]);
		} finally {
			db.close();
			prior.close();
		}
		utimesSync(file("1"), 1000, 1000);
		const noop = openRoutes(file("3"), dir, "snow_test", [
			"fixed",
			"a2",
			"b",
			"c",
			"d",
		]);
		try {
			noop.write(0, (put) => {
				put("甲", "f", 1, "p");
				put("甲", "ff", 1, "p");
			});
			for (const slot of [1, 2, 3, 4])
				noop.write(slot, () => {
					throw Error("不应重算");
				});
			expect(noop.finish()).toBe(0);
		} finally {
			noop.close();
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("同一词减少候选不移动后续词，行号跨越 32 位边界仍有序", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-slots-"));
	try {
		const keys = Array.from({ length: 23 }, (_, i) => String(i));
		function build(n: string, remove: boolean) {
			const file = join(dir, "snow_slots-" + n.repeat(32) + ".sqlite");
			const store = openRoutes(file, dir, "snow_slots", keys);
			try {
				for (let i = 0; i < keys.length; i++)
					store.write(i, (put) => {
						if (i === 20) {
							put("甲", "aa", 1, "p", 0);
							if (!remove) put("甲", "aaa", 1, "p", 0);
							put("乙", "ab", 1, "p", 1);
						} else put("甲", String(i), 1, "p", 0);
					});
				return store.finish();
			} finally {
				store.close();
			}
		}
		expect(build("a", false)).toBe(25);
		keys[20] = "changed";
		expect(build("b", true)).toBe(1);
		const db = readRoutes(
			join(dir, "snow_slots-" + "b".repeat(32) + ".sqlite"),
		);
		try {
			expect(
				db
					.query("SELECT code FROM routes WHERE word='甲' ORDER BY rowid")
					.values()
					.flat(),
			).toEqual(keys.map((v, i) => (i === 20 ? "aa" : v)));
			expect(
				db.query("SELECT code FROM routes WHERE word='乙'").values(),
			).toEqual([["ab"]]);
		} finally {
			db.close();
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("差异库跨版本保持单层，替换、删除和还原不泄漏旧候选，缺基库重新建库", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-overlay-"));
	const file = (n: number) =>
		join(dir, "snow_test-" + String(n).repeat(32) + ".sqlite");
	try {
		for (const n of [1, 2, 3]) {
			const w = openRoutes(file(n), dir, "snow_test", ["fixed", "a", "b", "c"]);
			try {
				expect(w.incremental).toBe(n !== 1);
				w.write(0, (put) => {
					put(n === 2 ? "新" : "旧", "f", 1, "p");
					if (n !== 2) put("删", "ff", 1, "s");
				});
				for (let i = 1; i <= 3; i++)
					w.write(i, (put) => put("不变", String(i), 1, "p"));
				w.finish();
			} finally {
				w.close();
			}
			utimesSync(file(n), 1000 + n, 1000 + n);
			expect(routesReady(file(n))).toBeTrue();
			const db = readRoutes(file(n));
			try {
				const lookup = routeLookup<{ code: string }>(db);
				expect(lookup("新").length).toBe(n === 2 ? 1 : 0);
				expect(lookup("旧").length).toBe(n === 2 ? 0 : 1);
				expect(lookup("删").length).toBe(n === 2 ? 0 : 1);
				expect(lookup("不变").map((x) => x.code)).toEqual(["1", "2", "3"]);
				if (n === 3)
					expect(db.query("SELECT count(*) FROM main.routes").values()).toEqual(
						[[0]],
					);
			} finally {
				db.close(true);
			}
		}
		renameSync(file(2), file(4));
		expect(routesReady(file(3))).toBeTrue();
		renameSync(file(1), file(5));
		expect(routesReady(file(3))).toBeFalse();
		expect(() => readRoutes(file(3))).toThrow("缺少索引基库");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
