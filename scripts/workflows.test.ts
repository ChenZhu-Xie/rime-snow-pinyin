import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib/paths";

const read = (file: string) =>
	readFileSync(join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

test("性能对照在同一控制台与宿主机串行执行，并分开保留基线与当前报告", () => {
	const workflow = read(".github/workflows/latency.yml");
	expect(workflow).toContain("compare_ref:");
	expect(workflow).toContain("fetch-depth: 0");
	expect(workflow).toContain('test -n "$TARGET_SCHEMA"');
	expect(workflow).toContain('test -n "$TARGET_CASE"');
	expect(workflow.indexOf("--output-dir output/latency-baseline")).toBeLessThan(
		workflow.indexOf("--output-dir output/latency-ci"),
	);
	expect(workflow).toContain('"${args[@]}" --ref "$COMPARE_REF"');
	expect(workflow).toContain("|| test -s output/latency-baseline/report.json");
	expect(workflow).toContain('"$TARGET_SCHEMA" = 21x21');
	expect(workflow).toContain(
		'args=(snow_landao snow_lanpin snow_liandao snow_jiandao snow_sanpin --case "$TARGET_CASE" --rounds 200 --max-p99-ms 50)',
	);
	expect(workflow).toContain(
		"name: latency-baseline-${{ github.run_id }}-${{ github.run_attempt }}",
	);
});

test("指定部署的回归跳过无关全量任务，但仍运行候选测试", () => {
	const workflow = read(".github/workflows/functional.yml");
	for (const job of ["dictionary", "validate-shenyun", "keymaps"])
		expect(workflow).toContain(`${job}:\n    if: inputs.deploy == ''`);
	expect(workflow).toContain(
		"needs: [dictionary, validate-shenyun, runtimes]\n    if: ${{ !cancelled() && !failure() }}",
	);
});

test("运行时门禁验证实际加载内核，并拒绝复用同一库冒充双版本", () => {
	const workflow = read(".github/workflows/mira-runtime.yml");
	expect(workflow).toContain("version: ['1.13.1', '1.17.0']");
	expect(workflow).toContain("mira-runtime.py compare");
	expect(workflow).toContain("needs: build");
	const action = read(".github/actions/setup-mira/action.yml");
	expect(action).toContain("mira-runtime.py' verify");
	expect(action).not.toContain("releases/download/latest/");
	const config = JSON.parse(read("config/mira-runtimes.json"));
	expect(new Set(Object.values(config.runtimes)).size).toBe(2);
	for (const workflow of [
		"sbs",
		"character-first-choice-probes",
		"character-first-choice-regressions",
		"character-budgeted-probes",
		"sbxh-character-strokes",
		"character-conflict-probes",
	]) {
		const source = read(`.github/workflows/${workflow}.yml`);
		expect(source).toContain("/.github/actions/setup-mira");
		expect(source).not.toContain("releases/download/latest/mira");
	}
});

test("发布同时依赖本地功能、性能和键位图门禁", () => {
	const workflow = read(".github/workflows/release.yml");
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain(
		"needs: [functional, latency, keymap-helper, chaoyue]",
	);
	expect(workflow).toContain(
		"github.event_name == 'workflow_dispatch' && inputs.release_tag || github.ref_name",
	);
});

test("发布使用经双内核与缺分包验证的同一个超越预编译包", () => {
	const workflow = read(".github/workflows/release.yml");
	expect(workflow).toContain("uses: ./.github/workflows/chaoyue.yml");
	expect(workflow).toContain("name: chaoyue-1.13.1");
	expect(workflow).toContain(
		"cp output/chaoyue-release/snow-pinyin-chaoyue-prebuilt.zip snow-pinyin-chaoyue.zip",
	);
	expect(workflow).not.toContain(
		"bun scripts/package-chaoyue.ts snow-pinyin-chaoyue.zip",
	);
	const validation = read(".github/workflows/chaoyue.yml");
	expect(validation).toContain("workflow_call:");
	expect(validation).toContain("needs: package");
	expect(validation).toContain(
		"--archive output/input-package/snow-pinyin-chaoyue-prebuilt.zip",
	);
	expect(validation).toContain(
		"built: '1.13.1'\n            runtime: '1.17.0'",
	);
	expect(validation).toContain(
		"built: '1.17.0'\n            runtime: '1.13.1'",
	);
	expect(read(".github/workflows/functional.yml")).toContain(
		"scripts/package-chaoyue.test.ts",
	);
	expect(read(".github/workflows/test.yml")).toContain("config/chaoyue/**");
});

test("分支与 PR 复用十方案功能门禁并监听门禁实现", () => {
	const workflow = read(".github/workflows/test.yml");
	expect(workflow).toContain("pull_request:");
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain("uses: ./.github/workflows/latency.yml");
	expect(workflow).toContain("scripts/benchmark-latency*.ts");
	expect(workflow).toContain("scripts/version*.ts");
	expect(workflow).toContain(".github/workflows/**");
	expect(workflow).toContain("config/bracket-trial.json");
	expect(workflow).toContain("scripts/generate-brackets.ts");
	expect(workflow).toContain("scripts/generate-brackets.test.ts");

	const functional = read(".github/workflows/functional.yml");
	expect(functional).toContain(
		"bun test ./scripts/generate-brackets.test.ts ./scripts/fixed-corpus/test/benchmark-brackets.test.ts",
	);
	for (const schema of [
		"snow_sipin",
		"snow_lanpin",
		"snow_yipin",
		"snow_landao",
		"snow_qingyun",
		"snow_hedao",
		"snow_hepin",
		"snow_jiandao",
		"snow_sanpin",
		"snow_liandao",
		"snow_huandao",
	])
		expect(functional).toContain(`"schema":"${schema}"`);
	expect(functional).toContain("version: 1.13.1");
	expect(functional).toContain("version: '1.17.0'");
	expect(functional).toContain("uses: ./.github/actions/setup-mira");
	expect(functional).toContain("uses: ./.github/workflows/mira-runtime.yml");
	expect(functional).not.toContain("releases/download/latest/");
});
