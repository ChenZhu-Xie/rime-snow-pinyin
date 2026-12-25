import { appendFileSync, existsSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";

export const schemes = [
	["snow_sipin", "冰雪四拼"],
	["snow_lanpin", "冰雪兰拼"],
	["snow_yipin", "冰雪一拼"],
	["snow_landao", "冰雪兰道"],
	["snow_qingyun", "冰雪清韵"],
	["snow_hedao", "冰雪鹤道"],
	["snow_hepin", "冰雪鹤拼"],
	["snow_jiandao", "冰雪键道"],
	["snow_sanpin", "冰雪三拼"],
	["snow_liandao", "冰雪莲道"],
	["snow_huandao", "冰雪鹮道"],
].map(([schema, name]) => ({ schema, name }));

export function scopeForFiles(
	files: string[],
	present: (path: string) => boolean = () => true,
) {
	const selected = new Set<string>();
	for (const path of files) {
		if (/^(?:AGENTS\.md|GEMINI\.md|README[^/]*\.md|docs\/.*\.md)$/.test(path))
			continue;
		const match = /^spec\/(snow_[a-z]+)\.test\.yaml$/.exec(path);
		if (
			!match ||
			!schemes.some((s) => s.schema === match[1]) ||
			!present(path)
		) {
			return { testsOnly: false, schemes };
		}
		selected.add(match[1]);
	}
	return {
		testsOnly: true,
		schemes: schemes.filter((s) => selected.has(s.schema)),
	};
}

// 超越双内核验证还依赖共享的文件收集、索引生成、版本与发布来源。
const chaoyueInputs = new Set([
	".github/workflows/chaoyue.yml",
	"config/mira-runtimes.json",
	"scripts/verify-chaoyue-package.ts",
	"scripts/package-chaoyue.ts",
	"scripts/ci-scope.ts",
	"scripts/version.ts",
	"scripts/lib/paths.ts",
	"scripts/lib/release-package.ts",
	"scripts/lib/release-source.ts",
	"scripts/lib/rime-dependencies.ts",
	"scripts/lib/runtime-assets.ts",
	"scripts/generate-brackets.ts",
	"scripts/generate-connectors.ts",
	"scripts/generate-sbb-candidates.ts",
	"scripts/package.json",
	"scripts/bun.lock",
]);

export function needsChaoyueCheck(files: string[]) {
	return files.some(
		(path) =>
			chaoyueInputs.has(path) ||
			path.startsWith("config/chaoyue/") ||
			path.startsWith(".github/actions/setup-mira/") ||
			path === "deps/rime-radical-pinyin",
	);
}

if (import.meta.main) {
	let checkConnectorDoc = false;
	let scope = { testsOnly: false, schemes };
	const { EVENT_NAME, BASE_SHA, HEAD_SHA, TARGET_SCHEMA, TARGET_DEPLOY } =
		process.env;
	// 新分支或强推缺少可比较的基线时，不能断定安装包未受影响。
	let checkChaoyue = EVENT_NAME !== "workflow_dispatch";
	if (EVENT_NAME === "workflow_dispatch") {
		if (TARGET_SCHEMA && !schemes.some((s) => s.schema === TARGET_SCHEMA))
			throw new Error("Unknown schema");
		if (TARGET_SCHEMA || TARGET_DEPLOY)
			scope = {
				testsOnly: true,
				schemes: schemes.filter(
					(s) => !TARGET_SCHEMA || s.schema === TARGET_SCHEMA,
				),
			};
	} else if (
		BASE_SHA &&
		!/^0+$/.test(BASE_SHA) &&
		HEAD_SHA &&
		// 改写单提交分支后，旧提交可能已不在 checkout 的可达历史中；保守跑全量。
		spawnSync("git", ["cat-file", "-e", `${BASE_SHA}^{commit}`], {
			stdio: "ignore",
			windowsHide: true,
		}).status === 0
	) {
		// PR compares against the merge base; push compares the complete pushed range.
		const range = `${BASE_SHA}${EVENT_NAME === "pull_request" ? "..." : ".."}${HEAD_SHA}`;
		const files = execFileSync(
			"git",
			["diff", "--name-only", "--no-renames", "-z", range],
			{ encoding: "utf8" },
		)
			.split("\0")
			.filter(Boolean);
		scope = scopeForFiles(files, existsSync);
		checkChaoyue = needsChaoyueCheck(files);
		// 全量功能门禁已有此检查，纯文档或混合候选变更只补跑生成校验。
		checkConnectorDoc =
			scope.testsOnly && files.includes("docs/connector-trial.md");
		if (scope.testsOnly && files.includes("docs/shengbi.md"))
			execFileSync(
				process.execPath,
				["scripts/generate-shengbi-doc.ts", "--check"],
				{
					stdio: "inherit",
				},
			);
	}
	const output = `chaoyue=${checkChaoyue}\nconnector-doc=${checkConnectorDoc}\nschemes=${JSON.stringify(scope.schemes)}\ntests-only=${scope.testsOnly}\nfunctional=${scope.schemes.length > 0}\nlatency=${!scope.testsOnly}\n`;
	if (process.env.GITHUB_OUTPUT)
		appendFileSync(process.env.GITHUB_OUTPUT, output);
	console.log(output);
}
