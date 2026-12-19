import { rootPath } from "./paths";
import type { Evidence, Requests } from "./text-bench-audit";
import type { Route } from "./text-bench-solver";

// Serialize writes to each schema's oracle cache. Different schemas use
// independent subprocesses under the same resource budget as index builds.
const pending = new Map<string, Promise<unknown>>();
const cache = new Map<string, Map<string, Route[]>>();
export function cachedWords(schema: string, text: string): Evidence {
	const result: Evidence = {};
	for (const [word, rows] of cache.get(schema) ?? [])
		if (text.includes(word)) result[word] = rows;
	return result;
}
export async function nativeEvidence(
	schema: string,
	requests: Requests,
	run: (task: () => Promise<Evidence>) => Promise<Evidence>,
) {
	const previous = pending.get(schema);
	const job = (async () => {
		await previous?.catch(() => {});
		let known = cache.get(schema);
		if (!known) cache.set(schema, (known = new Map()));
		const missing = Object.fromEntries(
			Object.entries(requests).filter(([word]) => !known.has(word)),
		);
		const result: Evidence = {};
		for (const word of Object.keys(requests))
			if (known.has(word)) result[word] = known.get(word)!;
		if (Object.keys(missing).length) {
			const fresh = await run(async () => {
				const child = Bun.spawn(
					[
						process.execPath,
						rootPath("scripts/experiments/text-bench-rime.ts"),
						schema,
					],
					{
						stdin: new Blob([JSON.stringify(missing)]),
						stdout: "pipe",
						stderr: "inherit",
					},
				);
				const [status, output] = await Promise.all([
					child.exited,
					new Response(child.stdout).text(),
				]);
				if (status !== 0)
					throw Error(
						schema + " librime 核验失败，请检查 RIME_DLL、共享数据和子模块",
					);
				const data = JSON.parse(output);
				if (
					data.schema !== schema ||
					!Object.keys(missing).every((word) =>
						Array.isArray(data.evidence?.[word]),
					)
				)
					throw Error("核验结果不完整");
				return data.evidence as Evidence;
			});
			Object.assign(result, fresh);
			for (const [word, rows] of Object.entries(fresh)) known.set(word, rows);
			while (known.size > 4096) known.delete(known.keys().next().value!);
		}
		return { evidence: result, fresh: Object.keys(missing).length };
	})();
	pending.set(schema, job);
	try {
		return await job;
	} finally {
		if (pending.get(schema) === job) pending.delete(schema);
	}
}
