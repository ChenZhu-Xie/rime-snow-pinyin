import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rootPath } from "./lib/paths";

test("当前布局全字集采集不混入旧路径，保留完整笔画、固定字和所有前缀", () => {
	const directory = mkdtempSync(join(tmpdir(), "snow-current-characters-"));
	try {
		const destination = join(directory, "input.json");
		const result = spawnSync(
			process.execPath,
			[
				rootPath("scripts/prepare-character-conflict-probes.ts"),
				destination,
				"--normative-8105",
				"--current-layout",
				"--schema",
				"snow_hepin",
			],
			{ encoding: "utf8" },
		);
		expect(result.status, result.stderr).toBe(0);
		const input = JSON.parse(readFileSync(destination, "utf8"));
		const { targets, codes } = input.schemas.snow_hepin;
		const normative = new Set(
			readFileSync(rootPath("scripts/data/tygf-pinyin.tsv"), "utf8")
				.trim()
				.split(/\r?\n/u)
				.map((line) => line.split("\t")[0]),
		);
		expect(new Set(Object.keys(targets))).toEqual(normative);
		expect(normative.size).toBe(8105);
		for (const target of Object.values(targets) as {
			previousMinimum: string;
		}[])
			expect(target.previousMinimum).toBe("NA");
		expect(
			targets["黡"].routes.some((code: string) => code.startsWith("wl")),
		).toBe(false);
		expect(targets["疫"].routes).toContain("wiaoeuoeuaao");
		expect(targets["的"].routes).toContain(";");
		expect(targets["了"].routes).toContain("/");
		expect(targets["不"].routes).toContain("b");
		const codeSet = new Set(codes);
		for (const { routes } of Object.values(targets) as { routes: string[] }[])
			for (const route of routes)
				for (let length = 1; length <= route.length; length++)
					expect(codeSet.has(route.slice(0, length))).toBe(true);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("当前布局模式必须明确选择完整字集", () => {
	const result = spawnSync(
		process.execPath,
		[
			rootPath("scripts/prepare-character-conflict-probes.ts"),
			"--current-layout",
		],
		{ encoding: "utf8" },
	);
	expect(result.status).not.toBe(0);
	expect(result.stderr).toContain("需要指定完整字集");
});
