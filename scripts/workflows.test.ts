import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "js-yaml";
import { releaseSourceUrl } from "./lib/release-source";
import { ROOT } from "./lib/paths";

const read = (file: string) =>
	readFileSync(join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

test("特殊音节部署单独扩大候选采样，普通部署仍全部执行且保持默认采样", () => {
	const workflow = read(".github/workflows/functional.yml");
	expect(workflow).toContain(
		"MIRA_CANDIDATE_LIMIT=2048 mira -C build -R '^marginal_syllables$'",
	);
	const normalPattern = workflow.match(
		/mira -C build -R '(\^\(\?!marginal_syllables\$\)[^']*)'/,
	)?.[1];
	expect(normalPattern).toBeDefined();
	const pattern = new RegExp(normalPattern!);
	expect(pattern.test("marginal_syllables")).toBe(false);
	for (const deploy of ["popping", "encoding", "connection_navigation"])
		expect(pattern.test(deploy)).toBe(true);
});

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

test("各隔离任务在使用索引前从源码生成，不依赖另一个任务的工作区", () => {
	const workflow = read(".github/workflows/functional.yml");
	for (const [start, end] of [
		["  dictionary:", "  validate-shenyun:"],
		["  validate-shenyun:", "  keymaps:"],
		["  test:", ""],
	]) {
		const section = workflow.slice(
			workflow.indexOf(start),
			end ? workflow.indexOf(end) : undefined,
		);
		expect(section).toContain("bun scripts/prepare-runtime-assets.ts");
	}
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
});

test("发布同时依赖本地功能、性能和键位图门禁", () => {
	const workflow = read(".github/workflows/release.yml");
	expect(workflow).toContain(
		"bun scripts/package-release.ts --helper-dir=output/desktop-bin --output-dir=.",
	);
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain(
		"needs: [functional, latency, keymap-helper, chaoyue]",
	);
	expect(workflow).toContain("path: optional/snow-pinyin-desktop.zip");
	expect(workflow).toContain('snow_*.fixed.txt -x "lua/snow/bin/*"');
	expect(workflow).toContain(
		"github.event_name == 'workflow_dispatch' && inputs.release_tag || github.ref_name",
	);
});

test("八个正式附件在预览打包后、创建或覆盖发布前统一校验", () => {
	const { jobs } = load(read(".github/workflows/release.yml")) as {
		jobs: { build: { steps: { run?: string; uses?: string; if?: string }[] } };
	};
	const steps = jobs.build.steps;
	const check = steps.findIndex(
		(step) =>
			step.run?.trim() ===
			"bun scripts/publish-gitee-release.ts --check-assets",
	);
	const pack = steps.findIndex((step) =>
		step.run?.includes("zip -r snow-pinyin-build.zip"),
	);
	expect(pack).toBeGreaterThanOrEqual(0);
	expect(check).toBeGreaterThan(pack);
	expect(steps[check].if).toBeUndefined();
	for (const publish of [
		steps.findIndex((step) => step.uses?.includes("create-release-action")),
		steps.findIndex((step) => step.uses?.includes("upload-release-action")),
		steps.findIndex((step) => step.run?.includes("gh release upload")),
	])
		expect(publish).toBeGreaterThan(check);
});

test("上游仅允许标签发布，手动覆盖和 Gitee 同步限指定 fork", () => {
	const workflow = read(".github/workflows/release.yml");
	const { jobs, on } = load(workflow) as {
		on: { push: { tags: string[] }; workflow_dispatch: unknown };
		jobs: Record<
			string,
			{
				if: string;
				needs: string;
				steps: {
					uses?: string;
					if?: string;
					with?: Record<string, string>;
					env?: Record<string, string>;
					run?: string;
				}[];
			}
		>;
	};
	expect(on.push.tags).toEqual(["*"]);
	expect(on.workflow_dispatch).toBeDefined();
	const fork = "github.repository == 'ChenZhu-Xie/rime-snow-pinyin'";
	expect(jobs.build.if).toBe(
		fork +
			" || (github.repository == 'rimeinn/rime-snow-pinyin' && github.event_name == 'push' && github.ref_type == 'tag')",
	);
	expect(jobs.mirror.needs).toBe("build");
	expect(jobs.mirror.if).toBe(fork);
	expect(jobs.mirror).not.toHaveProperty("permissions");
	expect(JSON.stringify(jobs.build)).not.toContain("GITEE_TOKEN");
	expect(workflow.match(/secrets\.GITEE_TOKEN/g)).toHaveLength(1);
	const staged = jobs.build.steps.find(
		(step) => step.with?.name === "gitee-release-assets",
	);
	expect(staged?.if).toBe(fork);
	expect(staged?.uses).toStartWith("actions/upload-artifact@");
	expect(staged?.with?.path).toBe("snow-pinyin*.zip");
	const download = jobs.mirror.steps.find(
		(step) => step.with?.name === "gitee-release-assets",
	);
	expect(download?.uses).toStartWith("actions/download-artifact@");
	const publish = jobs.mirror.steps.at(-1);
	expect(publish?.run).toBe("bun scripts/publish-gitee-release.ts");
	expect(publish?.env?.GITEE_TOKEN).toBe("${{ secrets.GITEE_TOKEN }}");
	expect(publish?.env?.RELEASE_DIRECTORY).toBe("output/gitee-release");
	expect(download?.with?.path).toBe(publish?.env?.RELEASE_DIRECTORY);
	expect(workflow).toContain('file: "*.zip"');
	expect(workflow).toContain(
		"cp skins/chaoyue/snow-pinyin-skins-chaoyue.zip .",
	);
	expect(read(".github/workflows/functional.yml")).toContain(
		"scripts/publish-gitee-release.test.ts",
	);
	expect(read(".github/workflows/test.yml")).toContain(
		"scripts/publish-gitee-release*.ts",
	);
});

test("超越安装包和主题链接随构建仓库切换", () => {
	for (const owner of ["rimeinn", "ChenZhu-Xie"])
		expect(releaseSourceUrl(owner + "/rime-snow-pinyin")).toBe(
			"https://github.com/" + owner + "/rime-snow-pinyin",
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
	const testWorkflow = read(".github/workflows/test.yml");
	expect(testWorkflow).toContain("config/chaoyue/**");
	expect(testWorkflow).toContain("if: needs.scope.outputs.chaoyue == 'true'");
	expect(testWorkflow).toContain("uses: ./.github/workflows/chaoyue.yml");
});

test("分支与 PR 复用十一套方案功能门禁并监听门禁实现", () => {
	const workflow = read(".github/workflows/test.yml");
	expect(workflow).toContain("pull_request:");
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain("uses: ./.github/workflows/latency.yml");
	expect(workflow).toContain("scripts/benchmark-latency*.ts");
	expect(workflow).toContain("scripts/version*.ts");
	expect(workflow).toContain(".github/workflows/**");

	const functional = read(".github/workflows/functional.yml");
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

test("移动皮肤检查覆盖原画与明暗封面的一致性", () => {
	expect(read(".github/workflows/functional.yml")).toContain(
		"bun scripts/generate-keymap-covers.ts --check",
	);
});

test("功能检查脚本与布局配置变更均触发验证", () => {
	const section = read(".github/workflows/test.yml")
		.split("    paths:\n")[1]
		.split("  pull_request:")[0];
	const patterns = Array.from(
		section.matchAll(/- '([^']+)'/g),
		(m) => new Bun.Glob(m[1]),
	);
	const inputs = Array.from(
		read(".github/workflows/functional.yml").matchAll(
			/scripts\/[\p{L}\d_./-]+\.ts/gu,
		),
		(m) => m[0],
	);
	for (const path of [
		...inputs,
		"scripts/test.ts",
		"scripts/generate-keymap-covers.ts",
		...new Bun.Glob("scripts/data/keymap-covers/**/*").scanSync(ROOT),
		"scripts/tsconfig.json",
		"scripts/research/longma-workbook/workbook.test.ts",
		"scripts/fixed-corpus/algebra.ts",
		"scripts/fixed-corpus/longma.ts",
		"scripts/migrate-schema-ids.ts",
		"scripts/audit-sbb-candidates.ts",
		"scripts/vendor/keymap-link-colors.js",
		"scripts/verify-chaoyue-package.ts",
		"scripts/generate-auxiliary-semantics.ts",
		"scripts/generate-brackets.test.ts",
		...new Bun.Glob("config/*.{yaml,json}").scanSync(ROOT),
		"scripts/link.ts",
		"scripts/migrate-user-fixed.ts",
		"scripts/data/radicals.tsv",
		"scripts/data/legacy-schemes/3658e22/manifest.json",
		"scripts/data/legacy-schemes/3658e22/schemas/snow_sanpin.schema.yaml",
		"scripts/data/neutral-word-readings.tsv",
		"scripts/data/complete-pinyin-overrides.tsv",
		"scripts/data/word-pinyin-overrides.tsv",
		"scripts/data/extra-words.tsv",
		"scripts/data/stroke-source-corrections.tsv",
		"scripts/generate-stroke-dict.ts",
		"scripts/generate-word-dicts.ts",
		"scripts/data/snow_lanpin.fixed.630.txt",
		"scripts/data/jiandao-shape-elements.tsv",
		"docs/shengbi.md",
	])
		expect(
			patterns.some((pattern) => pattern.match(path)),
			path,
		).toBe(true);
});

test("软链、同步和 Plum 均包含公共配置且不安装用户补丁", () => {
	const link = read("scripts/link.ts")
		.split("const FILE_PATTERNS = [")[1]
		.split("];")[0];
	const recipe = read("recipe.yaml").split("install_files:")[1];
	for (const patterns of [
		Array.from(link.matchAll(/"([^"]+)"/g), (m) => m[1]),
		Array.from(recipe.matchAll(/- (\S+)/g), (m) => m[1]),
	]) {
		const matches = (path: string) =>
			patterns.some((pattern) => new Bun.Glob(pattern).match(path));
		for (const file of [
			"snow_liandao_common.yaml",
			"snow_shenyun_common.yaml",
			"snow_schema_menu_default_patch.yaml",
			"snow_upstream_keys.yaml",
			"snow_liandao.schema.yaml",
			"snow_pinyin.dict.yaml",
			"snow_liandao.fixed.txt",
		])
			expect(matches(file), file).toBe(true);
		expect(matches("snow_liandao.custom.yaml")).toBe(false);
	}
});

test("普通 CI 保留全目录类型检查，工作簿依赖仅在研究目录安装", () => {
	const workflow = read(".github/workflows/test.yml");
	expect(workflow).toContain("steps.scope.outputs.typecheck");
	expect(workflow).toContain("bun run --cwd scripts typecheck");
	const pkg = JSON.parse(read("scripts/package.json"));
	expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty(
		"xlsx",
	);
	expect(read("scripts/bun.lock")).not.toContain('"xlsx"');
	expect(read("scripts/research/longma-workbook/package.json")).toContain(
		'"xlsx"',
	);
	expect(read(".github/workflows/functional.yml")).toContain(
		"scripts/generate-brackets.test.ts",
	);
});

test("经典方案与番外方案的测试入口分别指向同名用例", () => {
	const commands = JSON.parse(read("scripts/package.json")).scripts;
	for (const id of ["sanpin", "jiandao", "lanpin", "landao"])
		expect(commands["test-" + id]).toBe(
			"mira ../spec/snow_" + id + ".test.yaml",
		);
	expect(read("snow_landao_jianpin.schema.yaml")).toContain(
		"snow_landao_jianpin.custom:/patch?",
	);
});

test("发布仅给发布任务写权限，保留元书目录并排除非运行时词表", () => {
	const workflow = read(".github/workflows/release.yml");
	expect(workflow).toContain("\npermissions:\n  contents: read");
	expect(workflow).toContain(
		"  build:\n    permissions:\n      contents: write",
	);
	expect(workflow.match(/bun install --cwd scripts/g)).toHaveLength(1);
	expect(workflow).toContain("snow-pinyin-skins-hamster.zip .)");
	expect(workflow).toContain("build lua snow_*.fixed.txt");
});

test("Mira 缓存包含发行版与运行库，工作区不放二进制链接", () => {
	const action = read(".github/actions/setup-mira/action.yml");
	expect(action).toContain("getconf GNU_LIBC_VERSION");
	expect(action).toContain("steps.paths.outputs.abi");
	expect(action).not.toContain("$GITHUB_WORKSPACE/mira");
	expect(read(".github/workflows/functional.yml")).not.toContain("./mira -C");
	expect(read(".github/workflows/test.yml")).toContain(
		"bun scripts/generate-connector-doc.ts --check",
	);
});

test("CI 和发布仅使用 Ubuntu 官方软件源", () => {
	for (const file of [
		".github/actions/setup-mira/action.yml",
		".github/workflows/functional.yml",
		".github/workflows/latency.yml",
		".github/workflows/release.yml",
	]) {
		const commands = read(file)
			.split("\n")
			.filter((line) => /sudo apt(?:-get)?\s/.test(line));
		expect(commands.length).toBeGreaterThan(0);
		for (const command of commands) {
			expect(command).toContain(
				"Dir::Etc::sourcelist=/etc/apt/sources.list.d/ubuntu.sources",
			);
			expect(command).toContain("Dir::Etc::sourceparts=-");
		}
	}
});

test("网页预览仅移除腾讯扩展词库，检查十一套配置、固顶表与反查索引", () => {
	const release = read(".github/workflows/release.yml");
	expect(release).toContain("rime-prelude rime-essay");
	const edits = release.split("\n").filter((line) => line.includes("sed -i"));
	expect(edits).toHaveLength(1);
	expect(edits[0]).toContain("snow_pinyin\\.tencent");
	expect(release).toContain(
		"for schema in sipin lanpin yipin landao qingyun hedao hepin jiandao sanpin liandao huandao; do",
	);
	expect(release).toContain('test -s "build/snow_${schema}.schema.yaml"');
	expect(release).toContain('test -s "snow_${schema}.fixed.txt"');
	expect(release).toContain("test -s build/snow_pinyin.table.bin");
	expect(release).toContain("test -s build/snow_bihua.table.bin");
	expect(release).toContain(
		'zip -r snow-pinyin-build.zip build lua snow_*.fixed.txt -x "lua/snow/bin/*"',
	);
});
