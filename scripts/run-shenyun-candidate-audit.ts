// GitHub Actions 专用：全部原断言分批运行，避免固定 librime-lua 初始化栈累积。
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
	constants,
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
	candidateAuditBatches,
	executeAuditBatches,
	auditBatchExitCode,
	type CandidateAudit,
} from "./lib/candidate-audit-batches";
import { miraDefaultFiles } from "./lib/mira-default-custom";
import { ROOT } from "./lib/paths";
import { copyRimeDependencies } from "./lib/rime-dependencies";
import { runtimeAssetFiles } from "./lib/runtime-assets";
import { auditSchemas } from "./generate-shenyun-candidate-audit";

if (import.meta.main) {
	if (process.env.GITHUB_ACTIONS !== "true")
		throw new Error("真实 Mira 审计只允许在 GitHub Actions 运行");
	const [input, destination] = process.argv.slice(2);
	if (!input || !destination)
		throw new Error(
			"用法：bun scripts/run-shenyun-candidate-audit.ts <完整探针 JSON> <报告目录>",
		);
	const spec = JSON.parse(
		readFileSync(resolve(input), "utf8"),
	) as CandidateAudit;
	if (!auditSchemas.includes(spec.schema))
		throw new Error(`不支持的审计方案：${spec.schema}`);
	const shardIndex = Number(process.env.AUDIT_SHARD_INDEX || 0),
		shardCount = Number(process.env.AUDIT_SHARD_COUNT || 1);
	const plan = candidateAuditBatches(spec, 512, shardIndex, shardCount);
	const workers = 2;
	const output = resolve(destination);
	const runtime = JSON.parse(
		readFileSync(
			join(dirname(realpathSync(join(ROOT, "mira"))), "manifest.json"),
			"utf8",
		),
	);
	if (
		!["1.13.1", "1.17.0"].includes(runtime.version) ||
		!runtime.binarySha256 ||
		!runtime.librarySha256
	)
		throw new Error("缺少已核验的双内核运行时证明");
	if (existsSync(join(output, "manifest.json")))
		throw new Error("禁止覆盖已有审计报告");
	mkdirSync(output, { recursive: true });
	const scratch = mkdtempSync(join(tmpdir(), "snow-candidate-audit-"));
	const source = join(scratch, "source");
	const listed = spawnSync("git", ["ls-files", "-z", "--cached"], {
		cwd: ROOT,
		encoding: "utf8",
		windowsHide: true,
	});
	if (listed.status !== 0)
		throw new Error(`无法准备隔离源码：${listed.stderr}`);
	for (const file of new Set([
		...listed.stdout.split("\0"),
		...runtimeAssetFiles(ROOT, spec.schema),
	])) {
		const src = join(ROOT, file);
		if (!file || !existsSync(src) || !statSync(src).isFile()) continue;
		const dst = join(source, file);
		mkdirSync(dirname(dst), { recursive: true });
		copyFileSync(src, dst, constants.COPYFILE_FICLONE);
	}
	// CI 准备的 OpenCC 二进制和反查依赖不一定在 Git 跟踪列表里。
	if (existsSync(join(ROOT, "opencc")))
		cpSync(join(ROOT, "opencc"), join(source, "opencc"), { recursive: true });
	copyRimeDependencies(ROOT, source);
	for (const [name, content] of Object.entries(
		miraDefaultFiles(ROOT, spec.schema),
	))
		writeFileSync(join(source, name), content);
	for (let worker = 0; worker < workers; worker++) {
		const dir = join(scratch, `worker-${worker}`);
		mkdirSync(join(dir, "tmp"), { recursive: true });
		if (existsSync(join(ROOT, "build")))
			cpSync(join(ROOT, "build"), join(dir, "cache"), { recursive: true });
		else mkdirSync(join(dir, "cache"));
	}
	const hash = (value: unknown) =>
		createHash("sha256").update(JSON.stringify(value)).digest("hex");
	const manifest = {
		schema: spec.schema,
		commit: process.env.GITHUB_SHA,
		runtime,
		shardIndex,
		shardCount,
		expectedTotal: plan.total,
		totalBatches: plan.batchCount,
		selectedTests: plan.batches.reduce(
			(n, b) => n + Object.values(b.spec.deploy)[0].tests.length,
			0,
		),
		batchSize: 512,
		workers,
		specSha256: hash(spec),
		status: "running",
		batches: plan.batches.map((b) => ({
			id: b.id,
			deployment: b.deployment,
			offset: b.offset,
			count: Object.values(b.spec.deploy)[0].tests.length,
			sha256: hash(b.spec),
		})),
		results: [] as {
			id: number;
			worker: number;
			code: number;
			error?: string;
		}[],
	};
	const save = () =>
		writeFileSync(
			join(output, "manifest.json"),
			JSON.stringify(manifest, null, 2) + "\n",
		);
	save();
	console.log(
		`${spec.schema}: shard ${shardIndex + 1}/${shardCount}, ${manifest.selectedTests}/${plan.total} assertions, ${plan.batches.length} fresh processes`,
	);
	const results = await executeAuditBatches(
		plan.batches,
		workers,
		async (batch, worker) => {
			const name = `batch-${String(batch.id).padStart(3, "0")}`;
			const file = join(output, `${name}.json`);
			writeFileSync(
				file,
				JSON.stringify({ ...batch.spec, source_dir: source }) + "\n",
			);
			const stdout = join(output, `${name}.stdout.log`),
				stderr = join(output, `${name}.stderr.log`);
			const proc = Bun.spawn(
				[
					join(ROOT, "mira"),
					"-C",
					join(scratch, `worker-${worker}`, "cache"),
					file,
				],
				{
					cwd: ROOT,
					env: {
						...process.env,
						TMPDIR: join(scratch, `worker-${worker}`, "tmp"),
						MIRA_FIRST_CHOICE_ONLY: "1",
					},
					stdout: Bun.file(stdout),
					stderr: Bun.file(stderr),
				},
			);
			const exit = await proc.exited;
			const text = readFileSync(stdout, "utf8") + readFileSync(stderr, "utf8");
			// Lua 异常即使没有触发当前首选断言，也不能被视作通过。
			const code = auditBatchExitCode(
				exit,
				text,
				Object.values(batch.spec.deploy)[0].tests.length,
			);
			manifest.results.push({ id: batch.id, worker, code });
			save();
			console.log(
				`${code === 0 ? "PASS" : "FAIL"} ${name}: ${batch.deployment} ${batch.offset} + ${Object.values(batch.spec.deploy)[0].tests.length}`,
			);
			if (code !== 0)
				console.error(
					text
						.split("\n")
						.filter((line) => !/\.\.\. PASS$/.test(line))
						.slice(-100)
						.join("\n"),
				);
			return code;
		},
	);
	for (const result of results)
		if (result.error)
			manifest.results.push({
				id: result.batch.id,
				worker: result.worker,
				code: result.code,
				error: result.error,
			});
	const failed = results.filter((r) => r.code !== 0);
	manifest.status = failed.length ? "failure" : "success";
	save();
	console.log(
		`${spec.schema}: ${results.length}/${plan.batches.length} batches completed, ${failed.length} failed; logs ${output}`,
	);
	if (failed.length) process.exitCode = 1;
}
