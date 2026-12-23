import { previousIndex } from "./text-bench-refresh";

import { unpackSentences } from "./text-bench-transfer";
import { benchCore } from "./bench-core";
import { dictionary } from "./text-bench-dictionary";
import { isResident } from "./text-bench-resident";
import { cachedWords, nativeEvidence, warmEngine } from "./text-bench-native";
import { freemem } from "node:os";
import type { Evidence, Requests } from "./text-bench-audit";
import { BenchScheduler } from "./text-bench-scheduler";
import { basename, join } from "node:path";
import {
	analyze as solveText,
	type SolverScheme,
	type Strategy,
	strategies,
	isStrategy,
	type Route,
} from "./text-bench-solver";
export { solve, confirms, type Route } from "./text-bench-solver";

import { routesReady } from "./text-bench-routes";
import {
	ALL_BENCHMARK_SCHEMES,
	suffixOutputCodes,
	supportsStructuralAbbreviations,
	type BenchmarkScheme,
} from "./benchmark-schemes";

import { renderTokenReplays } from "./benchmark-replay";
import { compileIndex, indexPath } from "./text-bench-index";

export const schemes = ALL_BENCHMARK_SCHEMES.map((s) => ({
	id: s.schemaId,
	name: s.shortName,
}));
export function resolveSchemes(names: string[]) {
	if (!Array.isArray(names) || !names.length) throw Error("至少选择一个方案");
	return [
		...new Set(
			names.map((name) => {
				const scheme = ALL_BENCHMARK_SCHEMES.find(
					(s) =>
						s.schemaId === name ||
						s.shortName === name ||
						s.shortName.slice(2) === name,
				);
				if (!scheme) throw Error("未知方案 " + String(name).slice(0, 50));
				return scheme;
			}),
		),
	];
}

function config(s: BenchmarkScheme, strategy: Strategy): SolverScheme {
	return {
		...s,
		strategy,
		structural: supportsStructuralAbbreviations(s.id),
		tails: suffixOutputCodes(s.id),
	};
}
export function analyze(
	text: string,
	s: BenchmarkScheme,
	lookup: (word: string) => Route[],
	strategy: Strategy = "default",
) {
	return solveText(text, config(s, strategy), lookup);
}
type Result = ReturnType<typeof solveText> & {
	staleIndex?: string;
	evidence?: Record<string, Route[]>;
	audit: {
		words: number;
		live: number;
		eligible: number;
		cached: number;
		frozen: number;
		fresh: number;
	};
};
export type Progress = {
	id: string;
	name: string;
	phase: "waiting" | "building" | "running" | "done";
	detail?: string;
	score?: Omit<Result, "sentences" | "evidence">;
};

function concurrency(key: string, fallback: number) {
	const n = Number(process.env[key]);
	return Number.isInteger(n) && n >= 1 ? Math.min(n, schemes.length) : fallback;
}
export const threads = concurrency("BENCH_THREADS", schemes.length);
export const builders = concurrency("BENCH_BUILDERS", schemes.length);
const scheduler = new BenchScheduler({
	solve: threads,
	build: builders,
	native: concurrency("BENCH_ENGINES", threads),
});
type BuildListener = (phase: Progress["phase"], detail?: string) => void;
const builds = new Map<
	string,
	{ job: Promise<void>; listeners: Set<BuildListener>; detail?: string }
>();
export function canPrebuild() {
	return scheduler.canPrebuild();
}
export async function prewarm(s: BenchmarkScheme) {
	await warmEngine(s.schemaId, (task) =>
		scheduler.run("native", async () => {
			if (freemem() < 3 * 2 ** 30) throw Error("空闲内存不足 3 GiB，跳过预热");
			dictionary();
			return task();
		}),
	);
}
export async function prepare(s: BenchmarkScheme, report?: BuildListener) {
	const path = indexPath(s);
	if (routesReady(path)) return path;
	let pending = builds.get(path);
	if (!pending) {
		const listeners = new Set<BuildListener>();
		const update = (detail: string) => {
			const state = builds.get(path);
			if (state) state.detail = detail;
			for (const notify of listeners) notify("building", detail);
		};
		const job = scheduler
			.run("build", async () => {
				if (routesReady(path)) return;
				update("准备词典");
				console.error("建立离线索引 · " + s.shortName);
				await compileIndex(s, path, update);
			})
			.finally(() => builds.delete(path));
		pending = { job, listeners };
		builds.set(path, pending);
	}
	if (report) {
		pending.listeners.add(report);
		report(pending.detail ? "building" : "waiting", pending.detail);
	}
	try {
		await pending.job;
	} finally {
		if (report) pending.listeners.delete(report);
	}
	return path;
}

type PoolWorker = Worker & Pick<Bun.Worker, "ref" | "unref">;
const idle: { worker: PoolWorker; path: string }[] = [];
function acquire(path: string) {
	const i = idle.findIndex((entry) => entry.path === path);
	if (i !== -1) return idle.splice(i, 1)[0].worker;
	return (
		idle.pop()?.worker ??
		(new Worker(join(import.meta.dir, "text-bench-worker.ts")) as PoolWorker)
	);
}
function evaluate(
	text: string,
	s: BenchmarkScheme,
	path: string,
	summary: boolean,
	report: (phase: Progress["phase"]) => void,
	limit: number,
	strategy: Strategy,
	live?: Evidence,
	checked?: string[],
	stale = false,
) {
	const lexicon = !stale && text.length >= 2048 ? dictionary() : undefined;
	return scheduler.run(
		"solve",
		() =>
			new Promise<{ result: Result; requests: Requests }>((resolve, reject) => {
				report("running");
				const worker = acquire(path);
				worker.ref();
				worker.onmessage = ({ data }) => {
					worker.onmessage = null;
					worker.onerror = null;
					worker.unref();
					idle.push({ worker, path });
					if (data.error) reject(Error(data.error));
					else {
						if (data.packed)
							data.result.sentences = unpackSentences(data.packed);
						resolve(data);
					}
				};
				worker.onerror = (event) => {
					worker.terminate();
					reject(Error(event.message || "评测线程异常"));
				};
				worker.postMessage({
					text,
					s: config(s, strategy),
					path,
					summary,
					limit,
					live,
					checked,
					stale,
					bits: lexicon?.bits,
					lengths: lexicon?.lengths,
					core: benchCore()?.kind ?? "ts",
				});
			}),
	);
}
export async function benchmark(
	text: string,
	names: string[],
	summary = false,
	progress?: (update: Progress) => void,
	limit = process.env.BENCH_RIME_WORDS === "auto"
		? 512
		: Number(process.env.BENCH_RIME_WORDS ?? 0),
	strategy: Strategy = "default",
	allowStale = false,
) {
	if (!isStrategy(strategy)) throw Error("未知切分策略");
	if (!Number.isInteger(limit) || limit < 0 || limit > 512)
		throw Error("实时核验词数须为 0～512 的整数");
	if (
		typeof text !== "string" ||
		!/\p{Script=Han}/u.test(text) ||
		text.length > 100000
	)
		throw Error("请输入含汉字的赛文，最多 100000 个 UTF-16 单元");
	text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

	const selected = resolveSchemes(names);
	benchCore(); // Compile once in the parent before launching the workers.
	const results = await Promise.all(
		selected.map(async (s) => {
			const report = (phase: Progress["phase"], score?: Progress["score"]) =>
				progress?.({ id: s.schemaId, name: s.shortName, phase, score });
			const target = indexPath(s);
			const stale =
				allowStale && !limit && !routesReady(target)
					? previousIndex(target, s.schemaId)
					: undefined;
			const path =
				stale ??
				(await prepare(s, (phase, detail) =>
					progress?.({ id: s.schemaId, name: s.shortName, phase, detail }),
				));
			// Fast estimates use all observations. During an audit nativeEvidence
			// reuses the same cache, but only for words in this request's plan.
			const cached: Evidence =
				limit || stale ? {} : cachedWords(s.schemaId, text);
			// Start from the same static baseline on every request. Re-plan
			// after each correction, including when a rejected word splits.
			let pass = await evaluate(
				text,
				s,
				path,
				summary,
				report,
				limit,
				strategy,
				limit ? undefined : cached,
				undefined,
				!!stale,
			);
			const checked: string[] = [];
			let totalFresh = 0;
			while (Object.keys(pass.requests).length) {
				const words = Object.keys(pass.requests);
				progress?.({
					id: s.schemaId,
					name: s.shortName,
					phase: "running",
					detail: `按赛文核验 · 本批 ${words.length} 词，已查 ${checked.length} 词`,
				});
				const { evidence, fresh } = await nativeEvidence(
					s.schemaId,
					pass.requests,
					async (task, lane) => {
						// An idle engine can time out while waiting for a CPU slot.
						if (isResident(s.schemaId, lane)) {
							const reused = await scheduler.run("resident", async () =>
								isResident(s.schemaId, lane) ? task() : undefined,
							);
							if (reused) return reused;
						}
						return scheduler.run("native", task);
					},
					Math.min(
						concurrency("BENCH_LANES", 4),
						Math.floor(scheduler.nativeSlots() / selected.length),
					),
				);
				checked.push(...words);
				totalFresh += fresh;
				// Unchecked words may remain at the budget cap. Never replace
				// their known corrections (including vetoes) with static guesses.
				if (checked.length === limit)
					Object.assign(cached, cachedWords(s.schemaId, text));
				Object.assign(cached, evidence);
				pass = await evaluate(
					text,
					s,
					path,
					summary,
					report,
					limit - checked.length,
					strategy,
					cached,
					checked,
				);
			}
			const result = pass.result;
			if (stale) result.staleIndex = basename(stale);
			else if (indexPath(s) !== target)
				throw Error(s.shortName + " 评测期间输入已变化，请重新评测");
			if (limit) {
				Object.assign(result.audit, {
					live: checked.length,
					fresh: totalFresh,
					cached: result.audit.cached - totalFresh,
				});
			}
			const { sentences, evidence, ...score } = result;
			report("done", score);
			return result;
		}),
	);
	const scores = results.map(({ sentences, evidence, ...score }) => score);
	const lines = summary
		? []
		: results[0].sentences.map(({ text }, i) =>
				text === "\n"
					? { continuous: "", segmented: "" }
					: renderTokenReplays(
							text,
							results.map((r) => ({
								name: r.name,
								tokens: r.sentences[i].tokens,
							})),
						),
			);
	const continuous = lines.map((line) => line.continuous).join("\n\n");
	return {
		model:
			(limit
				? "静态预测 + 按赛文核验"
				: scores.some((s) => s.staleIndex)
					? "静态预测 · 含旧索引"
					: "静态预测 + 实测缓存") +
			" · " +
			strategies[strategy],
		strategy,
		scores,
		...(summary
			? {}
			: {
					results,
					ours: continuous,
					xiaozhu: continuous,
					segmented: lines.map((line) => line.segmented).join("\n\n"),
				}),
	};
}
