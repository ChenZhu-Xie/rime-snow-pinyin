import { test, expect } from "bun:test";
import {
	mkdtempSync,
	mkdirSync,
	writeFileSync,
	readFileSync,
	rmSync,
	existsSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { deployment } from "./lib/rime-deployment";
import { sbsCacheSize } from "./lib/rime-candidate-oracle";

test("只读声辅声缓存按可用内存分档，允许关闭或固定容量", () => {
	const gib = 2 ** 30;
	expect(
		[0, 3 * gib - 1, 3 * gib, 8 * gib - 1, 8 * gib].map((bytes) =>
			sbsCacheSize(bytes, "auto"),
		),
	).toEqual([2, 2, 4, 4, 8]);
	for (const size of [0, 2, 4, 8])
		expect(sbsCacheSize(0, String(size))).toBe(size);
	expect(() => sbsCacheSize(0, "128")).toThrow("SNOW_BENCH_SBS_CACHE");
});

test("编译快照按方案和指纹隔离，校验独立副本，拒绝损坏及不完整的部署", () => {
	const root = mkdtempSync(join(tmpdir(), "snow-deployment-test-"));
	try {
		const schema = "snow_test",
			source = join(root, "source"),
			build = join(source, "build");
		mkdirSync(build, { recursive: true });
		const cached = deployment(root, schema, "v1");
		expect(() => cached.save(source)).toThrow();
		for (const name of [
			"default.yaml",
			"snow_test.schema.yaml",
			"abc.table.bin",
			"snow_pinyin.table.bin",
			"snow_pinyin.base.table.bin",
			"snow_pinyin.reverse.bin",
			"snow_pinyin.prism.bin",
		])
			writeFileSync(join(build, name), "data");
		cached.save(source);
		cached.save(source);
		const restore = join(root, "restore");
		mkdirSync(restore);
		expect(deployment(root, schema, "v2").restore(restore)).toBeFalse();
		expect(deployment(root, "snow_other", "v1").restore(restore)).toBeFalse();
		expect(cached.restore(restore)).toBeTrue();
		const seeded = join(root, "seeded");
		mkdirSync(seeded);
		const other = deployment(root, "snow_other", "v1");
		expect(cached.seedDictionaries(seeded)).toBeFalse();
		expect(
			deployment(root, "snow_other", "v2").seedDictionaries(seeded),
		).toBeFalse();
		expect(other.seedDictionaries(seeded)).toBeTrue();
		for (const file of [
			"snow_pinyin.table.bin",
			"snow_pinyin.base.table.bin",
			"snow_pinyin.reverse.bin",
		])
			expect(readFileSync(join(seeded, "build", file), "utf8")).toBe("data");
		for (const file of [
			"snow_test.schema.yaml",
			"default.yaml",
			"abc.table.bin",
			"snow_pinyin.prism.bin",
		])
			expect(existsSync(join(seeded, "build", file))).toBeFalse();
		const file = join(root, schema, "v1", "build", "abc.table.bin");
		writeFileSync(file, "oops");
		expect(readFileSync(join(restore, "build", "abc.table.bin"), "utf8")).toBe(
			"data",
		);
		const next = join(root, "next");
		mkdirSync(next);
		expect(cached.restore(next)).toBeFalse();
		expect(other.seedDictionaries(next)).toBeFalse();
		expect(existsSync(join(next, "build"))).toBeFalse();
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
