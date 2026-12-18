import { expect, test } from "bun:test";
import {
	candidateAuditBatches,
	executeAuditBatches,
	auditBatchExitCode,
	type CandidateAudit,
} from "./lib/candidate-audit-batches";
import {
	candidateAudit,
	auditSchemas,
} from "./generate-shenyun-candidate-audit";
import { miraDefaultFiles } from "./lib/mira-default-custom";
import { ROOT } from "./lib/paths";
import { load } from "js-yaml";

test("隔离部署保留基础default.yaml，且只启用目标方案及测试热键", () => {
	const files = miraDefaultFiles(ROOT, "snow_hedao");
	const base = load(files["default.yaml"]) as any;
	const custom = load(files["default.custom.yaml"]) as any;
	expect(base.ascii_composer.switch_key.Shift_L).toBe("inline_ascii");
	expect(base).toHaveProperty("recognizer.patterns");
	expect(custom.patch.schema_list).toEqual([{ schema: "snow_hedao" }]);
	expect(custom.patch["switcher/hotkeys"]).toContain("Control+Shift+grave");
});

test("退出码零仍须全部断言通过，Lua 异常、少跑或重复运行不能冒充成功", () => {
	const output = "- case::a... PASS\n- case::b... PASS\r\n";
	expect(auditBatchExitCode(0, output, 2)).toBe(0);
	for (const log of [
		"",
		output + "- case::c... PASS\n",
		output + "stack overflow\n",
		output + "LuaTranslation::Next error(2): failed\n",
		output + "- case::c... FAIL\n",
	])
		expect(auditBatchExitCode(0, log, 2)).not.toBe(0);
	expect(auditBatchExitCode(7, output, 2)).toBe(7);
});

for (const schema of auditSchemas)
	test(`${schema} 分批与分片并集严格等于全部原断言，各输入只执行一次`, () => {
		const spec = candidateAudit(schema);
		const before = JSON.stringify(spec);
		const expected = Object.entries(spec.deploy).flatMap(([name, d]) =>
			d.tests.map((t, i) => JSON.stringify([name, i, t])),
		);
		const actual: string[] = [];
		const ids: number[] = [];
		for (let shard = 0; shard < 8; shard++) {
			const plan = candidateAuditBatches(spec, 512, shard, 8);
			expect(plan.total).toBe(expected.length);
			for (const batch of plan.batches) {
				ids.push(batch.id);
				const deployed = batch.spec.deploy[batch.deployment];
				expect(deployed.tests.length).toBeLessThanOrEqual(512);
				expect(deployed.patch).toEqual(
					spec.deploy[batch.deployment as keyof typeof spec.deploy].patch,
				);
				expect(batch.spec.script).toBe(spec.script);
				actual.push(
					...deployed.tests.map((t, i) =>
						JSON.stringify([batch.deployment, batch.offset + i, t]),
					),
				);
			}
		}
		expect(new Set(ids).size).toBe(ids.length);
		expect(actual.sort()).toEqual(expected.sort());
		expect(JSON.stringify(spec)).toBe(before);
		const failed = candidateAuditBatches(spec)
			.batches.flatMap((b) =>
				Object.values(b.spec.deploy).flatMap((d) => d.tests),
			)
			.find((t) => t.send === "cjM");
		expect(failed?.assert).toContain("cand[1].text ==");
	});

test("非法参数和依赖学习的部署不能静默拆分", () => {
	const spec = candidateAudit("snow_hedao");
	for (const args of [
		[0, 0, 1],
		[1025, 0, 1],
		[512, -1, 1],
		[512, 1, 1],
		[512, 0, 9999],
		[512, 0, 0],
	])
		expect(() =>
			candidateAuditBatches(spec, ...(args as [number, number, number])),
		).toThrow();
	const stateful: CandidateAudit = {
		...spec,
		deploy: {
			learning: { patch: { "translator/enable_user_dict": true }, tests: [] },
		},
	};
	expect(() => candidateAuditBatches(stateful)).toThrow("学习依赖");
});

test("独立 worker 串行缓存，失败或启动异常仍执行所有批次并保留失败", async () => {
	const active = new Set<number>(),
		seen: number[] = [];
	const results = await executeAuditBatches(
		[0, 1, 2, 3, 4, 5],
		2,
		async (batch, worker) => {
			expect(active.has(worker)).toBe(false);
			active.add(worker);
			seen.push(batch);
			await new Promise((resolve) => setTimeout(resolve, 1));
			active.delete(worker);
			if (batch === 2) throw new Error("模拟启动失败");
			return batch === 4 ? 1 : 0;
		},
	);
	expect(seen.sort()).toEqual([0, 1, 2, 3, 4, 5]);
	expect(
		results
			.filter((r) => r.code !== 0)
			.map((r) => r.batch)
			.sort(),
	).toEqual([2, 4]);
	expect(results.find((r) => r.batch === 2)?.error).toContain("模拟启动失败");
});
