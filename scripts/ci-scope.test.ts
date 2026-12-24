import { expect, test } from "bun:test";
import { scopeForFiles, schemes } from "./ci-scope";
import { spawnSync } from "node:child_process";
import { ROOT, rootPath } from "./lib/paths";

test("candidate-only edits select exactly the affected schemas", () => {
	const scope = scopeForFiles([
		"spec/snow_hepin.test.yaml",
		"spec/snow_qingyun.test.yaml",
		"AGENTS.md",
	]);
	expect(scope.testsOnly).toBe(true);
	expect(scope.schemes.map((s) => s.schema).sort()).toEqual([
		"snow_hepin",
		"snow_qingyun",
	]);
});
test("shared code, fixtures, deleted or unknown specs retain full gates", () => {
	for (const path of [
		"lua/snow/fix.lua",
		"spec/fixtures/default.yaml",
		"spec/snow_unknown.test.yaml",
		".github/workflows/test.yml",
	])
		expect(scopeForFiles([path])).toEqual({ testsOnly: false, schemes });
	expect(
		scopeForFiles(["spec/snow_hepin.test.yaml"], () => false).testsOnly,
	).toBe(false);
});
test("可选工作簿只补类型检查，混合变更仍按实际依赖选择门禁", () => {
	const workbook = "scripts/research/longma-workbook/workbook.test.ts";
	expect(scopeForFiles([workbook])).toEqual({ testsOnly: true, schemes: [] });
	expect(
		scopeForFiles([workbook, "spec/snow_sanpin.test.yaml"]).schemes,
	).toEqual(schemes.filter((s) => s.schema === "snow_sanpin"));
	for (const file of [
		"scripts/fixed-corpus/algebra.ts",
		"scripts/lib/runtime-assets.ts",
		"scripts/tsconfig.json",
		"lua/snow/snow.lua",
	])
		expect(scopeForFiles([workbook, file])).toEqual({
			testsOnly: false,
			schemes,
		});
});

test("documentation alone requires no Rime jobs", () => {
	expect(scopeForFiles(["docs/release.md", "GEMINI.md"]).schemes).toEqual([]);
});

test("force-push with an unavailable old commit retains all gates instead of failing", () => {
	const result = spawnSync(
		process.execPath,
		[rootPath("scripts/ci-scope.ts")],
		{
			cwd: ROOT,
			env: {
				...process.env,
				EVENT_NAME: "push",
				BASE_SHA: "f".repeat(40),
				HEAD_SHA: "HEAD",
				GITHUB_OUTPUT: "",
			},
			encoding: "utf8",
			windowsHide: true,
		},
	);
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("tests-only=false");
	expect(result.stdout).toContain("functional=true");
	expect(result.stdout).toContain("latency=true");
	expect(result.stdout).toContain(`schemes=${JSON.stringify(schemes)}`);
});
