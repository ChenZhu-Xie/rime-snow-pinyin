import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rootPath } from "../../lib/paths";

test("首选补查保留冻结八千字，并为无部件字枚举任意四辅及全部前缀", () => {
	const directory = mkdtempSync(join(tmpdir(), "snow-character-coverage-"));
	try {
		const path = join(directory, "input.json");
		const result = spawnSync(
			"bun",
			[
				rootPath("scripts/prepare-character-conflict-probes.ts"),
				path,
				"--schema",
				"snow_landao",
				"--all-characters",
				"--extra-characters",
				"吋矽砲丶嗯",
				"--expand-unknown-shapes",
			],
			{ cwd: rootPath(), encoding: "utf8" },
		);
		assert.equal(result.status, 0, result.stderr);
		const { targets, codes } = JSON.parse(readFileSync(path, "utf8")).schemas
			.snow_landao;
		assert.equal(
			Object.values(targets).filter((t: any) => t.rank > 0).length,
			8000,
		);
		assert.equal(Object.keys(targets).length, 8005);
		assert.ok(targets.吋.routes.includes("dwaaaa"));
		assert.ok(targets.吋.routes.includes("dwoooo"));
		assert.equal(
			targets.吋.routes.filter((code: string) => /^dw[aviuo]{1,4}$/u.test(code))
				.length,
			780,
		);
		assert.ok(
			!targets.嗯.routes.includes("reaaaa"),
			"有部件字不得获得任意补辅码",
		);
		const all = new Set(codes);
		for (const target of Object.values(targets) as { routes: string[] }[])
			for (const code of target.routes)
				for (let length = 1; length <= code.length; length++)
					assert.ok(all.has(code.slice(0, length)));
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("莲道规范读音对照排除扩展异读，仍保留直出和新三级入口", () => {
	const directory = mkdtempSync(join(tmpdir(), "snow-liandao-readings-"));
	try {
		const path = join(directory, "input.json");
		const result = spawnSync(
			"bun",
			[
				rootPath("scripts/prepare-character-conflict-probes.ts"),
				path,
				"--schema",
				"snow_liandao",
				"--normative-8105",
				"--current-layout",
				"--tygf-readings",
			],
			{ cwd: rootPath(), encoding: "utf8" },
		);
		assert.equal(result.status, 0, result.stderr);
		const { targets } = JSON.parse(readFileSync(path, "utf8")).schemas
			.snow_liandao;
		assert.equal(Object.keys(targets).length, 8105);
		assert.ok(targets.李.routes.includes("lgv"));
		assert.ok(!targets.李.routes.includes("lbv"));
		assert.ok(targets.的.routes.includes(";"));
		assert.ok(targets.堆.routes.includes("dzv"));
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});
