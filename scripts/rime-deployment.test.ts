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
		])
			writeFileSync(join(build, name), "data");
		cached.save(source);
		cached.save(source);
		const restore = join(root, "restore");
		mkdirSync(restore);
		expect(deployment(root, schema, "v2").restore(restore)).toBeFalse();
		expect(deployment(root, "snow_other", "v1").restore(restore)).toBeFalse();
		expect(cached.restore(restore)).toBeTrue();
		const file = join(root, schema, "v1", "build", "abc.table.bin");
		writeFileSync(file, "oops");
		expect(readFileSync(join(restore, "build", "abc.table.bin"), "utf8")).toBe(
			"data",
		);
		const next = join(root, "next");
		mkdirSync(next);
		expect(cached.restore(next)).toBeFalse();
		expect(existsSync(join(next, "build"))).toBeFalse();
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
