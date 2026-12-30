import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "js-yaml";
import { ROOT } from "./lib/paths";

const read = (file: string) =>
	readFileSync(join(ROOT, file), "utf8").replace(/\r\n/g, "\n");

test("特殊音节部署单独扩大候选采样，普通部署仍全部执行且保持默认采样", () => {
	const workflow = read(".github/workflows/functional.yml");
	expect(workflow).toContain(
		"MIRA_CANDIDATE_LIMIT=2048 ./mira -C build -R '^marginal_syllables$'",
	);
	const normalPattern = workflow.match(
		/\.\/mira -C build -R '(\^\(\?!marginal_syllables\$\)[^']*)'/,
	)?.[1];
	expect(normalPattern).toBeDefined();
	const pattern = new RegExp(normalPattern!);
	expect(pattern.test("marginal_syllables")).toBe(false);
	for (const deploy of ["popping", "encoding", "connection_navigation"])
		expect(pattern.test(deploy)).toBe(true);
});

test("21×26 短码及索引连接审计接入本地语料和双内核矩阵，测试改动不会跳过审计", () => {
	const workflow = read(".github/workflows/functional.yml");
	const section = workflow.slice(workflow.indexOf("      - name: 审计 21×26"));
	expect(section).toContain(
		"bun scripts/run-shenyun-candidate-audit.ts output/shenyun-collision.test.yaml output/shenyun-audit",
	);
	expect(section).toContain(
		"bun test ./scripts/generate-shenyun-candidate-audit.test.ts ./scripts/candidate-audit-batches.test.ts",
	);
	expect(section).not.toContain("!inputs.tests_only");
	expect(section).toContain(
		"AUDIT_SHARD_COUNT: ${{ matrix.scheme.auditShardCount }}",
	);
	expect(section).toContain("output/shenyun-audit/");
	expect(workflow).toContain("inputs.deploy != 'shenyun_shortcuts'");
	const trigger = read(".github/workflows/test.yml");
	for (const path of [
		"scripts/generate-shenyun-candidate-audit*.ts",
		"scripts/run-shenyun-candidate-audit.ts",
		"scripts/candidate-audit-batches.test.ts",
		"scripts/generate-shortcut-owners.ts",
		"scripts/connector-shortcuts.test.ts",
		"scripts/shortcut-allocation.test.ts",
	])
		expect(trigger).toContain(path);
	const command = JSON.parse(read("scripts/package.json")).scripts[
		"test:corpus"
	];
	for (const path of [
		"generate-shortcut-owners.ts --check",
		"./connector-shortcuts.test.ts",
		"./connector-short-optimization.test.ts",
		"optimize-short-connectors.ts --check",
		"generate-connector-doc.ts --check",
		"./shortcut-allocation.test.ts",
		"./generate-shenyun-candidate-audit.test.ts",
		"./candidate-audit-batches.test.ts",
	])
		expect(command).toContain(path);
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
		"needs: [dictionary, validate-shenyun, runtimes]\n    if: ${{ !cancelled() && !failure() && !inputs.skins_only }}",
	);
});

test("皮肤专项只运行移动静态矩阵，跳过内核、词典、候选与桌面程序", () => {
	const workflow = read(".github/workflows/functional.yml");
	expect(workflow).toContain("skins_only:");
	expect(workflow).toContain("runtimes:\n    if: ${{ !inputs.skins_only }}");
	for (const job of ["dictionary", "validate-shenyun"])
		expect(workflow).toContain(
			`${job}:\n    if: inputs.deploy == '' && inputs.schema == '' && !inputs.tests_only && !inputs.skins_only`,
		);
	expect(workflow).toContain("fixed-corpus/test/toned-skins.test.ts");
	expect(workflow).toContain(
		"- name: 安装 Rust\n        if: ${{ !inputs.skins_only }}",
	);
	expect(workflow).toContain(
		"- name: 检查桌面 helper\n        if: ${{ !inputs.skins_only }}",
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
		"bun scripts/package-release.ts --require-helpers --output-dir=.",
	);
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain(
		"needs: [functional, latency, keymap-helper, chaoyue]",
	);
	expect(workflow).toContain("needs: [functional, chaoyue, keymap-helper]");
	expect(workflow).toContain(
		"github.event_name == 'workflow_dispatch' && inputs.release_tag || github.ref_name",
	);
});

test("手动发布默认完整验证，明确免验 macOS 时仍保留其他平台与三平台构建", () => {
	const release = load(read(".github/workflows/release.yml")) as any;
	const functional = load(read(".github/workflows/functional.yml")) as any;
	expect(
		release.on.workflow_dispatch.inputs.skip_macos_validation.default,
	).toBe(false);
	expect(functional.on.workflow_call.inputs.skip_macos_validation.default).toBe(
		false,
	);
	expect(release.jobs.functional.with.skip_macos_validation).toBe(
		"${{ github.event_name == 'workflow_dispatch' && inputs.skip_macos_validation }}",
	);
	const expression = functional.jobs.keymaps.strategy.matrix.os.replace(
		/^\$\{\{\s*|\s*\}\}$/g,
		"",
	);
	const select = new Function(
		"inputs",
		"fromJSON",
		"format",
		`return (${expression});`,
	);
	const matrix = (skip_macos_validation: boolean, skin_os = "") =>
		select(
			{ skip_macos_validation, skin_os },
			JSON.parse,
			(template: string, value: string) => template.replace("{0}", value),
		);
	expect(matrix(false)).toEqual([
		"ubuntu-24.04",
		"windows-latest",
		"macos-15-intel",
		"macos-15",
	]);
	expect(matrix(true)).toEqual(["ubuntu-24.04", "windows-latest"]);
	expect(matrix(true, "windows-latest")).toEqual(["windows-latest"]);
	expect(
		release.jobs["keymap-helper"].strategy.matrix.include.map(
			(entry: any) => entry.output,
		),
	).toEqual([
		"snow-keymap-windows.exe",
		"snow-keymap-macos",
		"snow-keymap-linux",
	]);
});

test("主包、extra、完整版及三前端皮肤随八个附件同步到明确的双端 fork", () => {
	const workflow = read(".github/workflows/release.yml");
	expect(workflow).toContain(
		"if: github.repository == 'ChenZhu-Xie/rime-snow-pinyin'",
	);
	expect(workflow).toContain('file: "*.zip"');
	expect(workflow).toContain(
		"cp skins/chaoyue/snow-pinyin-skins-chaoyue.zip .",
	);
	const { permissions, jobs } = load(workflow) as any;
	const fork = "github.repository == 'ChenZhu-Xie/rime-snow-pinyin'";
	expect(permissions).toEqual({ contents: "read" });
	expect(jobs.build.permissions).toEqual({ contents: "write" });
	for (const [name, job] of Object.entries(jobs))
		if (name !== "build") expect(job).not.toHaveProperty("permissions");
	expect(jobs.build.if).toBe(fork);
	expect(jobs.mirror.if).toBe(fork);
	expect(jobs.mirror.needs).toBe("build");
	const artifact = "release-packages-${{ github.sha }}";
	const build = jobs.build.steps;
	const upload = build.findIndex((step: any) => step.with?.name === artifact);
	expect(upload).toBeGreaterThan(0);
	expect(build[upload].uses).toMatch(/^actions\/upload-artifact@/);
	expect(build[upload].with.overwrite).toBe(true);
	expect(build[upload].with.path.trim().split("\n")).toEqual([
		"*.zip",
		"release-source.txt",
		"release-sha256.txt",
	]);
	expect(build[upload - 1].run).toContain(
		"bun scripts/publish-gitee-release.ts --check-assets",
	);
	expect(build[upload - 1].run).toContain(
		"sha256sum ./*.zip > release-sha256.txt",
	);
	expect(
		build.findIndex((step: any) =>
			step.run?.includes('gh release upload "$RELEASE_TAG"'),
		),
	).toBeGreaterThan(upload);
	const mirror = jobs.mirror.steps;
	const directory = "output/gitee-release";
	expect(mirror[0].with["persist-credentials"]).toBe(false);
	const download = mirror.findIndex(
		(step: any) => step.with?.name === artifact,
	);
	expect(download).toBeGreaterThan(0);
	expect(mirror[download].uses).toMatch(/^actions\/download-artifact@/);
	expect(mirror[download].with.path).toBe(directory);
	const verify = mirror[download + 1];
	expect(verify["working-directory"]).toBe(directory);
	expect(verify.run).toContain(
		'test "$(cat release-source.txt)" = "$GITHUB_SHA"',
	);
	expect(verify.run).toContain("sha256sum --strict --check release-sha256.txt");
	const sync = mirror[download + 2];
	expect(sync.run).toBe("bun scripts/publish-gitee-release.ts");
	expect(sync.env.RELEASE_DIRECTORY).toBe(directory);
	expect(sync.env.GITEE_TOKEN).toBe("${{ secrets.GITEE_TOKEN }}");
	expect(workflow.match(/secrets\.GITEE_TOKEN/g)).toHaveLength(1);
	expect(read(".github/workflows/functional.yml")).toContain(
		"scripts/publish-gitee-release.test.ts",
	);
	expect(read(".github/workflows/test.yml")).toContain(
		"scripts/publish-gitee-release*.ts",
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
	const daily = read(".github/workflows/test.yml");
	expect(daily).toContain("chaoyue: ${{ steps.scope.outputs.chaoyue }}");
	expect(daily).toContain("if: needs.scope.outputs.chaoyue == 'true'");
	expect(daily).toContain("uses: ./.github/workflows/chaoyue.yml");
});

test("推送触发范围覆盖功能门禁直接调用的脚本、映射与生成输入", () => {
	const workflow = load(read(".github/workflows/test.yml")) as {
		on: { push: { paths: string[] } };
	};
	const patterns = workflow.on.push.paths.map((path) => new Bun.Glob(path));
	const functional = read(".github/workflows/functional.yml");
	const inputs = new Set([
		...Array.from(
			functional.matchAll(/scripts\/[\p{L}\d_./-]+\.ts/gu),
			(m) => m[0],
		),
		...Array.from(
			functional.matchAll(/--cwd scripts (fixed-corpus\/test\/[\w.-]+\.ts)/g),
			(m) => "scripts/" + m[1],
		),
		"config/fixed-corpus-sources.yaml",
		"config/original-jiandao-algebra.yaml",
		"config/shenyun-21x21-mapping.json",
		"config/shenyun-21x26-mapping.json",
		"config/shenyun-21x28-mapping.json",
		"scripts/link.ts",
		"scripts/migrate-user-fixed.ts",
		"scripts/generate-chaoyue-color-probe.ts",
		"scripts/data/radicals.tsv",
		"scripts/verify-chaoyue-package.ts",
		"scripts/migrate-schema-ids.ts",
		"scripts/generate-auxiliary-semantics.ts",
		"scripts/test.ts",
		"scripts/tsconfig.json",
		"scripts/audit-sbb-candidates.ts",
		"scripts/vendor/keymap-link-colors.js",
		"scripts/data/legacy-schemes/3658e22/schemas/snow_sanpin.schema.yaml",
		"scripts/fixed-corpus/algebra.ts",
		"scripts/data/keymap-covers/checksums.txt",
		"scripts/generate-keymap-covers.ts",
		"scripts/data/neutral-word-readings.tsv",
		"scripts/data/complete-pinyin-overrides.tsv",
		"scripts/data/word-pinyin-overrides.tsv",
		"scripts/data/extra-words.tsv",
		"scripts/data/stroke-source-corrections.tsv",
		"scripts/generate-stroke-dict.ts",
		"scripts/generate-word-dicts.ts",
		"scripts/data/snow_lanpin.fixed.630.txt",
		"scripts/data/jiandao-shape-elements.tsv",
		"scripts/data/marginal-syllable-baseline.json",
		"docs/shengbi.md",
		"docs/connector-trial.md",
	]);
	for (const path of inputs)
		expect(
			patterns.some((pattern) => pattern.match(path)),
			path,
		).toBe(true);
});

test("两份生成文档在完整功能门禁和按需补检中均只读核对", () => {
	const workflow = load(read(".github/workflows/test.yml")) as {
		jobs: { scope: { steps: { if?: string; run?: string }[] } };
	};
	const functional = read(".github/workflows/functional.yml");
	for (const key of ["shengbi", "connector"]) {
		const command = `bun scripts/generate-${key}-doc.ts --check`;
		const step = workflow.jobs.scope.steps.find(
			(s) => s.if === `steps.scope.outputs.${key}-doc == 'true'`,
		);
		expect(step?.run).toContain(command);
		expect(functional).toContain(command);
	}
});

test("分支与 PR 复用十四套方案功能门禁并监听门禁实现", () => {
	const workflow = read(".github/workflows/test.yml");
	expect(workflow).toContain("pull_request:");
	expect(workflow).toContain("uses: ./.github/workflows/functional.yml");
	expect(workflow).toContain("uses: ./.github/workflows/latency.yml");
	expect(workflow).toContain("scripts/benchmark-latency*.ts");
	expect(workflow).toContain("scripts/version*.ts");
	expect(workflow).toContain(".github/workflows/**");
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
		"snow_liudao",
		"snow_zhudao",
		"snow_zhupin",
		"snow_huandao",
		"snow_chandao",
	])
		expect(functional).toContain(`"schema":"${schema}"`);
	expect(functional).toContain("version: 1.13.1");
	expect(functional).toContain("version: '1.17.0'");
	expect(functional).toContain("uses: ./.github/actions/setup-mira");
	expect(functional).toContain("uses: ./.github/workflows/mira-runtime.yml");
	expect(functional).not.toContain("releases/download/latest/");
});

test("发布门禁只依赖 Ubuntu 官方软件源，网页包保留笔画并排除桌面程序", () => {
	for (const file of [
		".github/actions/setup-mira/action.yml",
		".github/workflows/functional.yml",
		".github/workflows/latency.yml",
		".github/workflows/release.yml",
	]) {
		const commands = read(file)
			.split("\n")
			.filter((line) => line.includes("sudo apt-get"));
		expect(commands.length).toBeGreaterThan(0);
		for (const command of commands) {
			expect(command).toContain(
				"Dir::Etc::sourcelist=/etc/apt/sources.list.d/ubuntu.sources",
			);
			expect(command).toContain("Dir::Etc::sourceparts=-");
		}
	}
	const release = read(".github/workflows/release.yml");
	expect(release).toContain("test -s build/snow_bihua.table.bin");
	expect(release).toContain(
		'zip -r snow-pinyin-build.zip build lua snow_*.fixed.txt -x "lua/snow/bin/*"',
	);
});
