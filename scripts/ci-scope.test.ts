import { expect, test } from "bun:test";
import { scopeForFiles, scopeOutputs, schemes } from "./ci-scope";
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
test("documentation alone requires no Rime jobs", () => {
	expect(scopeForFiles(["docs/release.md", "GEMINI.md"]).schemes).toEqual([]);
});

test("超越专用输入变化才追加实际安装包部署验证", () => {
	for (const path of [
		"scripts/package-chaoyue.ts",
		"scripts/verify-chaoyue-package.ts",
		".github/workflows/chaoyue.yml",
		"config/chaoyue/example.yaml",
	]) {
		const files = ["docs/release.md", path];
		expect(scopeOutputs(scopeForFiles(files), files)).toContain("chaoyue=true");
	}
	for (const path of [
		"spec/snow_sanpin.test.yaml",
		"docs/chaoyue-skins.md",
		"scripts/skin/trime.ts",
	]) {
		expect(scopeOutputs(scopeForFiles([path]), [path])).toContain(
			"chaoyue=false",
		);
	}
});

test("生成文档仅按需补检，不扩大候选或性能验证范围", () => {
	const outputs = (...files: string[]) =>
		scopeOutputs(scopeForFiles(files), files).trim().split("\n");
	const shengbi = "docs/shengbi.md";
	const connector = "docs/connector-trial.md";
	for (const docs of [[], [shengbi], [connector], [shengbi, connector]]) {
		const lines = outputs("docs/release.md", ...docs);
		expect(lines).toContain("functional=false");
		expect(lines).toContain("latency=false");
		expect(lines).toContain(`shengbi-doc=${docs.includes(shengbi)}`);
		expect(lines).toContain(`connector-doc=${docs.includes(connector)}`);
	}
	const mixed = outputs(shengbi, connector, "spec/snow_hepin.test.yaml");
	expect(mixed).toContain("functional=true");
	expect(mixed).toContain("latency=false");
	expect(mixed).toContain("connector-doc=true");
	expect(mixed).toContain("shengbi-doc=true");
	expect(mixed).toContain(
		`schemes=${JSON.stringify(schemes.filter((s) => s.schema === "snow_hepin"))}`,
	);
	const full = outputs(shengbi, connector, "config/connector-trial.json");
	expect(full).toContain("functional=true");
	expect(full).toContain("latency=true");
	expect(full).toContain("connector-doc=false");
	expect(full).toContain("shengbi-doc=false");
});

test("21×26 审计探针改动选三套双内核，混合共享依赖仍保守全量", () => {
	const generator = "scripts/generate-shenyun-candidate-audit.ts";
	const scope = scopeForFiles([
		generator,
		"scripts/generate-shenyun-candidate-audit.test.ts",
	]);
	expect(scope.testsOnly).toBe(true);
	expect(scope.schemes.map((s) => s.schema).sort()).toEqual([
		"snow_hedao",
		"snow_hepin",
		"snow_huandao",
	]);
	expect(
		scopeForFiles([generator, "spec/snow_landao.test.yaml"]).schemes,
	).toHaveLength(4);
	for (const dependency of [
		"lua/snow/shortcut_priority.lua",
		"scripts/lib/connector-shortcuts.ts",
		"config/connector-trial.json",
		"scripts/generate-shortcut-owners.ts",
	]) {
		expect(scopeForFiles([generator, dependency])).toEqual({
			testsOnly: false,
			schemes,
		});
	}
	expect(scopeForFiles([generator], () => false)).toEqual({
		testsOnly: false,
		schemes,
	});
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
