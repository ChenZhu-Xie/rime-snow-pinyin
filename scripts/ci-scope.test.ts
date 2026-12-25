import { expect, test } from "bun:test";
import { needsChaoyueCheck, scopeForFiles, schemes } from "./ci-scope";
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
test("共享代码与候选用例混合变更仍保留全部门禁", () => {
	for (const file of [
		"scripts/fixed-corpus/algebra.ts",
		"scripts/lib/runtime-assets.ts",
		"scripts/tsconfig.json",
		"lua/snow/snow.lua",
	])
		expect(scopeForFiles(["spec/snow_sanpin.test.yaml", file])).toEqual({
			testsOnly: false,
			schemes,
		});
});

test("documentation alone requires no Rime jobs", () => {
	expect(scopeForFiles(["docs/release.md", "GEMINI.md"]).schemes).toEqual([]);
});

test("超越安装包与共享打包依赖变更须验证实际 ZIP，纯候选和文档不触发", () => {
	for (const path of [
		"scripts/package-chaoyue.ts",
		"scripts/verify-chaoyue-package.ts",
		"scripts/lib/release-package.ts",
		"scripts/lib/release-source.ts",
		"scripts/lib/rime-dependencies.ts",
		"scripts/lib/runtime-assets.ts",
		"scripts/ci-scope.ts",
		"config/chaoyue/default.yaml",
		".github/workflows/chaoyue.yml",
	]) {
		expect(needsChaoyueCheck(["spec/snow_liandao.test.yaml", path]), path).toBe(
			true,
		);
	}
	expect(
		needsChaoyueCheck(["spec/snow_liandao.test.yaml", "docs/shengbi.md"]),
	).toBe(false);
	expect(needsChaoyueCheck(["tools/keymap-helper/src/main.rs"])).toBe(false);
});

function scopeOutput(event: string, base: string, target = "") {
	const result = spawnSync(
		process.execPath,
		[rootPath("scripts/ci-scope.ts")],
		{
			cwd: ROOT,
			env: {
				...process.env,
				EVENT_NAME: event,
				BASE_SHA: base,
				TARGET_SCHEMA: target,
				TARGET_DEPLOY: "",
				HEAD_SHA: "HEAD",
				GITHUB_OUTPUT: "",
			},
			encoding: "utf8",
			windowsHide: true,
		},
	);
	expect(result.status).toBe(0);
	return result.stdout;
}

test("新分支和强推缺少基线时保留全部门禁", () => {
	for (const base of ["0".repeat(40), "f".repeat(40)]) {
		const output = scopeOutput("push", base);
		expect(output).toContain("tests-only=false");
		expect(output).toContain("functional=true");
		expect(output).toContain("latency=true");
		expect(output).toContain("chaoyue=true");
		expect(output).toContain(`schemes=${JSON.stringify(schemes)}`);
	}
});

test("手动指定单方案不扩大到超越打包或性能验证", () => {
	const output = scopeOutput("workflow_dispatch", "", "snow_liandao");
	expect(output).toContain("chaoyue=false");
	expect(output).toContain("latency=false");
	expect(output).toContain("tests-only=true");
	expect(output).toContain(
		`schemes=${JSON.stringify(schemes.filter((s) => s.schema === "snow_liandao"))}`,
	);
});
