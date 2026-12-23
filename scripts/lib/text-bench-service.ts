import { join } from "node:path";
import {
	ALL_BENCHMARK_SCHEMES,
	type BenchmarkScheme,
} from "./benchmark-schemes";
import { indexPath } from "./text-bench-index";
import { refreshQueue } from "./text-bench-refresh";
import { resolveSchemes, type benchmark, type Progress } from "./text-bench";
import type { Job } from "./text-bench-session";

type Result = Awaited<ReturnType<typeof benchmark>>;
type Listener = (p: Progress) => void;

// Each generation owns its lexicon, code tables, audit cache and native children.
// Drain existing requests before retiring a worker; never reuse an old engine
// for a newly published dictionary.
function session(version: string) {
	const worker = new Worker(join(import.meta.dir, "text-bench-session.ts"));
	const pending = new Map<
		number,
		{
			resolve: (r: Result) => void;
			reject: (e: Error) => void;
			progress?: Listener;
		}
	>();
	let serial = 0,
		retired = false;
	function drain() {
		if (retired && !pending.size) worker.terminate();
	}
	worker.onmessage = ({ data: { id, progress, error, result } }) => {
		const item = pending.get(id);
		if (!item) return;
		if (progress) {
			item.progress?.(progress);
			return;
		}
		pending.delete(id);
		if (error) item.reject(Error(error));
		else item.resolve(result);
		drain();
	};
	worker.onerror = (e) => {
		retired = true;
		for (const item of pending.values())
			item.reject(Error(e.message || "评测服务异常"));
		pending.clear();
		drain();
	};
	return {
		version,
		get retired() {
			return retired;
		},
		retire() {
			retired = true;
			drain();
		},
		run(job: Job, progress?: Listener) {
			return new Promise<Result>((resolve, reject) => {
				const id = ++serial;
				pending.set(id, { resolve, reject, progress });
				try {
					worker.postMessage({ id, job });
				} catch (e) {
					pending.delete(id);
					reject(e);
				}
			});
		},
	};
}

export function startBenchService(
	list: readonly BenchmarkScheme[],
	warm: readonly BenchmarkScheme[],
	busy: () => boolean,
) {
	let current: ReturnType<typeof session> | undefined;
	function refresh() {
		const version = ALL_BENCHMARK_SCHEMES.map(indexPath).join("\n");
		if (!current || current.retired || current.version !== version) {
			const next = session(version);
			current?.retire();
			current = next;
		}
		return current;
	}
	const queue = refreshQueue();
	const initial = refresh();
	for (const s of warm)
		void initial
			.run({ kind: "warm", schema: s.schemaId, path: indexPath(s) })
			.then(
				() => console.log(s.shortName + " 核验预热完成"),
				(e) => console.warn(s.shortName + " 核验预热失败", e.message),
			);
	async function tick() {
		let delay = 5000;
		try {
			if (busy()) {
				delay = 2000;
				return;
			}
			const items = list.map((s) => ({ id: s.schemaId, path: indexPath(s) }));
			const id = queue.next(items, Date.now());
			const item = items.find((x) => x.id === id);
			if (item) {
				delay = 2000;
				try {
					await refresh().run({
						kind: "prepare",
						schema: item.id,
						path: item.path,
					});
				} catch (e) {
					queue.failed(item.id, Date.now());
					console.warn(item.id + " 后台建库失败", e);
				}
			}
		} catch (e) {
			console.warn("暂时无法检查赛文索引", e);
		} finally {
			setTimeout(tick, delay).unref();
		}
	}
	if (list.length) setTimeout(tick, 5000).unref();
	return async (
		text: string,
		names: string[],
		summary: boolean,
		progress: Listener | undefined,
		limit: number,
		strategy: Parameters<typeof benchmark>[5],
		allowStale: boolean,
	) => {
		const paths = resolveSchemes(names).map(indexPath);
		return refresh().run(
			{
				kind: "bench",
				text,
				names,
				summary,
				limit,
				strategy: strategy ?? "default",
				paths,
				allowStale,
			},
			progress,
		);
	};
}
