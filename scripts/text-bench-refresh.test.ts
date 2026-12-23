import { test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { previousIndex, refreshQueue } from "./lib/text-bench-refresh";

test("预建完成后继续监测，连续变更防抖，失败让出队列且新版本可立即重新排队", () => {
	const queue = refreshQueue();
	const list = [
		{ id: "A", path: "a" },
		{ id: "B", path: "b" },
	];
	const ready = new Set<string>();
	const next = (now: number) => queue.next(list, now, (p) => ready.has(p));
	expect(next(0)).toBe("A");
	ready.add("a");
	expect(next(2000)).toBe("B");
	ready.add("b");
	expect(next(4000)).toBeUndefined();
	list[0].path = "a1";
	expect(next(9000)).toBeUndefined();
	list[0].path = "a2";
	expect(next(14000)).toBeUndefined();
	expect(next(19000)).toBe("A");
	queue.failed("A", 19000);
	ready.delete("b");
	expect(next(21000)).toBe("B");
	ready.add("b");
	expect(next(78000)).toBeUndefined();
	expect(next(79000)).toBe("A");
	queue.failed("A", 79000);
	list[0].path = "a3";
	expect(next(80000)).toBeUndefined();
	expect(next(85000)).toBe("A");
});

test("旧索引只取本方案最新可读的已发布版本，跳过缺基库、坏库和临时文件", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-old-"));
	try {
		const path = (n: number, schema = "snow_test") =>
			join(dir, schema + "-" + String(n).repeat(32) + ".sqlite");
		function create(file: string, n: number, extra = "") {
			const db = new Database(file);
			db.exec(
				"CREATE TABLE routes(word,code,rank,mode); CREATE INDEX by_word ON routes(word);" +
					extra,
			);
			db.close(true);
			utimesSync(file, n, n);
		}
		const previous = () => previousIndex(path(9), "snow_test");
		create(path(9), 90);
		create(path(8, "snow_other"), 80);
		create(join(dir, "snow_test.codes.sqlite"), 70);
		create(path(6) + ".tmp", 60);
		writeFileSync(path(5), "invalid");
		create(
			path(4),
			40,
			"CREATE TABLE origin(file); INSERT INTO origin VALUES('snow_test-" +
				"a".repeat(32) +
				".sqlite')",
		);
		expect(previous()).toBeUndefined();
		create(path(1), 10);
		create(path(2), 20);
		expect(previous()).toBe(path(2));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
