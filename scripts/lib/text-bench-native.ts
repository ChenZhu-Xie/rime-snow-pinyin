import { queryResident } from "./text-bench-resident";
import type { Evidence, Requests } from "./text-bench-audit";
import type { Route } from "./text-bench-solver";

// Serialize writes to each schema's oracle cache. Different schemas use
// independent processes under the host CPU and memory scheduler.
const pending = new Map<string, Promise<unknown>>();
const cache = new Map<string, Map<string, Route[]>>();
export function cachedWords(schema: string, text: string): Evidence {
	const result: Evidence = {};
	for (const [word, rows] of cache.get(schema) ?? [])
		if (text.includes(word)) result[word] = rows;
	return result;
}
async function serialized<T>(schema: string, work: () => Promise<T>) {
	const previous = pending.get(schema);
	const job = (async () => {
		await previous?.catch(() => {});
		return work();
	})();
	pending.set(schema, job);
	try {
		return await job;
	} finally {
		if (pending.get(schema) === job) pending.delete(schema);
	}
}
export function warmEngine(
	schema: string,
	run: (task: () => Promise<Evidence>) => Promise<Evidence>,
) {
	return serialized(schema, () => run(() => queryResident(schema, {})));
}
export function partitionWords(requests: Requests, lanes: number) {
	const batches: Requests[] = Array.from({ length: lanes }, () => ({}));
	for (const [word, codes] of Object.entries(requests)) {
		// Keep all alternatives of a word together. Stable assignment across runs.
		const lane = Number(Bun.hash(word) % BigInt(lanes));
		batches[lane][word] = codes;
	}
	return batches;
}
export function wordQueue(requests: Requests, lanes: number) {
	const queues = partitionWords(requests, lanes).map((batch) =>
		Object.entries(batch),
	);
	return (lane: number): Requests | undefined => {
		let source = queues[lane];
		if (!source.length)
			source = queues.reduce((a, b) => (a.length >= b.length ? a : b));
		if (!source.length) return undefined;
		// Leave small chunks near the tail so an early finisher can help.
		const size = Math.min(12, Math.max(2, Math.ceil(source.length / 3)));
		return Object.fromEntries(source.splice(0, size));
	};
}
type Dispatch = (
	task: () => Promise<Evidence>,
	lane: number,
) => Promise<Evidence>;
async function queryBatch(
	schema: string,
	requests: Requests,
	run: Dispatch,
	lanes: number,
) {
	if (lanes <= 1) return run(() => queryResident(schema, requests), 0);
	const take = wordQueue(requests, lanes);
	const work = (lane: number, onReady?: () => void) =>
		run(() => {
			const batch = take(lane);
			return batch
				? queryResident(schema, batch, lane, onReady, () => take(lane))
				: Promise.resolve({});
		}, lane);
	// Wait for the first deployment to publish its compiled snapshot before
	// starting more engines. No scheduler slot is held by the waiting lanes.
	const ready = Promise.withResolvers<boolean>();
	const first = work(0, () => ready.resolve(true));
	first.then(
		() => ready.resolve(true),
		() => ready.resolve(false),
	);
	const jobs = [
		first,
		...Array.from({ length: lanes - 1 }, async (_, i) =>
			(await ready.promise) ? work(i + 1) : {},
		),
	];
	// Settle all writers before releasing the per-schema lock, even on failure.
	const results = await Promise.allSettled(jobs);
	const merged: Evidence = {};
	for (const part of results) {
		if (part.status === "rejected") throw part.reason;
		Object.assign(merged, part.value);
	}
	return Object.fromEntries(
		Object.keys(requests).map((word) => [word, merged[word]]),
	);
}
export function nativeEvidence(
	schema: string,
	requests: Requests,
	run: Dispatch,
	maxLanes = 1,
) {
	return serialized(schema, async () => {
		let known = cache.get(schema);
		if (!known) cache.set(schema, (known = new Map()));
		const missing = Object.fromEntries(
			Object.entries(requests).filter(([word]) => !known.has(word)),
		);
		const result: Evidence = {};
		for (const word of Object.keys(requests))
			if (known.has(word)) result[word] = known.get(word)!;
		if (Object.keys(missing).length) {
			const lanes = ["snow_hedao", "snow_hepin", "snow_huandao"].includes(
				schema,
			)
				? Math.max(
						1,
						Math.min(maxLanes, Math.floor(Object.keys(missing).length / 24)),
					)
				: 1;
			const fresh = await queryBatch(schema, missing, run, lanes);
			Object.assign(result, fresh);
			for (const [word, rows] of Object.entries(fresh)) known.set(word, rows);
			while (known.size > 4096) known.delete(known.keys().next().value!);
		}
		return { evidence: result, fresh: Object.keys(missing).length };
	});
}
