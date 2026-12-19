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
export function nativeEvidence(
	schema: string,
	requests: Requests,
	run: (task: () => Promise<Evidence>) => Promise<Evidence>,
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
			const fresh = await run(() => queryResident(schema, missing));
			Object.assign(result, fresh);
			for (const [word, rows] of Object.entries(fresh)) known.set(word, rows);
			while (known.size > 4096) known.delete(known.keys().next().value!);
		}
		return { evidence: result, fresh: Object.keys(missing).length };
	});
}
