export type CandidateAudit = {
	schema: string;
	source_dir: string;
	script: string;
	deploy: Record<
		string,
		{
			patch: Record<string, unknown>;
			tests: { send: string; assert: string }[];
		}
	>;
};

export function auditBatchExitCode(
	exit: number,
	text: string,
	expected: number,
): number {
	const passed = [...text.matchAll(/\.\.\. PASS(?=\r?$)/gm)].length;
	return (
		exit ||
		(passed !== expected ||
		/\.\.\. FAIL|Error evaluating Lua|error\([0-9]+\):|stack overflow|Segmentation fault/.test(
			text,
		)
			? 1
			: 0)
	);
}

/** 只允许无学习依赖的全入口审计；每个原断言原样归属唯一批次。 */
export function candidateAuditBatches(
	spec: CandidateAudit,
	batchSize = 512,
	shardIndex = 0,
	shardCount = 1,
) {
	if (
		!Number.isInteger(batchSize) ||
		batchSize < 1 ||
		batchSize > 1024 ||
		!Number.isInteger(shardCount) ||
		shardCount < 1 ||
		!Number.isInteger(shardIndex) ||
		shardIndex < 0 ||
		shardIndex >= shardCount
	)
		throw new Error("无效的审计批量或分片参数");
	const batches: {
		id: number;
		deployment: string;
		offset: number;
		spec: CandidateAudit;
	}[] = [];
	let total = 0;
	for (const [deployment, value] of Object.entries(spec.deploy)) {
		if (
			value.patch["translator/enable_user_dict"] !== false ||
			value.patch["translator/enable_schema_user_dict"] !== false
		)
			throw new Error(`不能拆分含学习依赖的部署：${deployment}`);
		total += value.tests.length;
		for (let offset = 0; offset < value.tests.length; offset += batchSize) {
			batches.push({
				id: batches.length,
				deployment,
				offset,
				spec: {
					...spec,
					deploy: {
						[deployment]: {
							...value,
							tests: value.tests.slice(offset, offset + batchSize),
						},
					},
				},
			});
		}
	}
	if (!batches.length || shardCount > batches.length)
		throw new Error("审计为空或分片数量超过批次数");
	return {
		total,
		batchCount: batches.length,
		batches: batches.filter((row) => row.id % shardCount === shardIndex),
	};
}

/** 每个 worker 串行复用自己的编译缓存，失败批次不使其余输入被跳过。 */
export async function executeAuditBatches<T>(
	batches: readonly T[],
	workers: number,
	run: (batch: T, worker: number) => Promise<number>,
) {
	if (!Number.isInteger(workers) || workers < 1 || workers > 4)
		throw new Error("无效的审计并发数");
	const results: { batch: T; worker: number; code: number; error?: string }[] =
		[];
	let next = 0;
	await Promise.all(
		Array.from(
			{ length: Math.min(workers, batches.length) },
			async (_, worker) => {
				while (next < batches.length) {
					const batch = batches[next++];
					try {
						results.push({ batch, worker, code: await run(batch, worker) });
					} catch (error) {
						results.push({ batch, worker, code: -1, error: String(error) });
					}
				}
			},
		),
	);
	return results;
}
