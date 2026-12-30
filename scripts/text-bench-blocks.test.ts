import { test, expect } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { blocks, cachedBlocks, encodingOwners } from "./lib/text-bench-blocks";
import { ALL_BENCHMARK_SCHEMES } from "./lib/benchmark-schemes";

test("按行分块保留 UTF-8、重复行、CRLF 与无换行末尾，插入后重新同步", () => {
	const source = Buffer.from(
		Array.from({ length: 100000 }, (_, i) => "𠮷祥\tji2 xiang2\t" + i).join(
			"\r\n",
		),
	);
	const before = [...blocks(source)];
	const updated = Buffer.concat([Buffer.from("昨天\tzuo2 tian1\t1\n"), source]);
	const after = [...blocks(updated)];
	expect(Buffer.concat(after).equals(updated)).toBeTrue();
	expect(after.length).toBeGreaterThan(2);
	expect(after.slice(1).every((x, i) => x.equals(before[i + 1]))).toBeTrue();
});

test("只追踪影响编码的二简词与 21×21 声辅入口", () => {
	const fixed = new Map([
		["b", { word: "不" }],
		["bc", { word: "不错" }],
		["ba", { word: "把" }],
	]);
	const source = "ba\t把 他\nbai\t不可以\n";
	const get = (id: string) =>
		encodingOwners(
			ALL_BENCHMARK_SCHEMES.find((x) => x.schemaId === id)!,
			fixed,
			source,
		);
	expect(get("snow_qingyun")).toEqual({ 不错: ["pair:bc"] });
	expect(get("snow_lanpin")).toEqual({
		不错: ["pair:bc"],
		把: ["shortcut:ba"],
		不可以: ["shortcut:bai"],
	});
	expect(
		encodingOwners(
			ALL_BENCHMARK_SCHEMES.find((s) => s.id === "zhupin")!,
			fixed,
			";a\t吃\n/ai\t可以吗\n",
		),
	).toEqual({
		不错: ["pair:bc"],
		吃: ["shortcut:;a"],
		可以吗: ["shortcut:/ai"],
	});
});

test("编码块按输入复用，局部损坏重算，异常回滚，单字占码和映射联动失效", () => {
	const dir = mkdtempSync(join(tmpdir(), "bench-blocks-"));
	try {
		const path = join(dir, "cache.sqlite");
		const files = ["single", "base", "user"].map((f) => join(dir, f));
		const write = (i: number, word: string) =>
			writeFileSync(files[i], word + "\tpin1\t1");
		write(0, "甲");
		write(1, "今天");
		write(2, "昨天");
		let occupied = "ab",
			base = "v1",
			owner = "今天",
			reads = 0,
			fail = false;
		const run = () => {
			const output: string[] = [];
			const stats = cachedBlocks(
				path,
				{ base, owners: { [owner]: ["pair:jt"] } },
				files,
				() => {
					reads++;
					return new Set([occupied]);
				},
				(b, set) => {
					if (fail) throw Error("中断");
					const word = b.toString().split("\t")[0];
					return new Map([
						["a", [word + (word === owner ? "*" : "") + [...set].join("")]],
					]);
				},
				(_, b) => output.push(b.toString()),
			);
			return { hits: stats.hits, output };
		};
		expect(run()).toEqual({ hits: 0, output: ["甲ab", "今天*ab", "昨天ab"] });
		expect(run().hits).toBe(3);
		expect(reads).toBe(1);
		owner = "昨天";
		expect(run()).toEqual({ hits: 1, output: ["甲ab", "今天ab", "昨天*ab"] });
		write(1, "明天");
		fail = true;
		expect(run).toThrow("中断");
		fail = false;
		expect(run().hits).toBe(2);
		write(0, "乙");
		expect(run().hits).toBe(2);
		occupied = "cd";
		write(0, "丙");
		expect(run()).toEqual({ hits: 0, output: ["丙cd", "明天cd", "昨天*cd"] });
		base = "v2";
		expect(run().hits).toBe(0);
		const db = new Database(path);
		db.exec(
			"UPDATE chunks SET payload=x'01' WHERE rowid=(SELECT min(rowid) FROM chunks)",
		);
		db.close();
		expect(run().hits).toBe(2);
		expect(run().hits).toBe(3);
		write(2, "明天");
		expect(run()).toEqual({ hits: 3, output: ["丙cd", "明天cd", "明天cd"] });
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
