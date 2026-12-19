import { availableParallelism, cpus, freemem } from "node:os";

export type Sample = { idle: number; total: number; count: number };
function sample(): Sample {
	const cores = cpus();
	let idle = 0,
		total = 0;
	for (const { times: t } of cores) {
		idle += t.idle;
		total += t.idle + t.user + t.sys + t.nice + t.irq;
	}
	return { idle, total, count: cores.length };
}

// The OS counters are cumulative. Measure spare logical cores over an interval.
export function spareCores(prev: Sample, now: Sample, capacity: number) {
	const elapsed = now.total - prev.total;
	if (elapsed <= 0 || prev.count !== now.count) return 1;
	const spare = Math.floor((now.count * (now.idle - prev.idle)) / elapsed);
	return Math.min(capacity, Math.max(0, spare));
}

type Kind = "build" | "solve" | "native";
type Limits = Record<Kind, number>;
export function budget(
	cores: number,
	spare: number,
	freeGiB: number,
	active: Limits,
	limits: Limits,
) {
	const busy = active.build + active.solve + active.native;
	// Additional slots only. Never interrupt running tasks. Always allow one job to make progress.
	const floor = busy === 0 ? 1 : 0;
	const slots = Math.max(floor, Math.min(cores - busy, spare));
	const headroom = Math.max(
		0,
		freeGiB - 1 - active.native * 2 - active.build * 7 - active.solve / 3,
	);
	const solve = Math.max(
		0,
		Math.min(
			slots,
			limits.solve - active.solve,
			Math.max(floor, Math.floor(headroom * 3)),
		),
	);
	// A compiler can grow to several GiB after its first pass. Reserve for in-flight builds as well.
	const build = Math.max(
		0,
		Math.min(
			slots,
			limits.build - active.build,
			Math.max(floor, Math.floor(headroom / 7)),
		),
	);
	const native = Math.max(
		0,
		Math.min(
			slots,
			limits.native - active.native,
			Math.max(floor, Math.floor(headroom / 2)),
		),
	);
	return { slots, solve, build, native };
}

// Take the first sample before loading the code tables, including for short CLI runs.
const initial = sample();
const initialAt = performance.now();
export class BenchScheduler {
	private previous = initial;
	private readonly queues: Record<Kind, Array<() => void>> = {
		build: [],
		solve: [],
		native: [],
	};
	private readonly active: Limits = { build: 0, solve: 0, native: 0 };
	private capacity = availableParallelism();
	private ceiling = 0;
	private timer: ReturnType<typeof setInterval>;
	constructor(private limits: Limits) {
		const refresh = () => {
			const current = sample();
			this.capacity = availableParallelism();
			const spare = spareCores(this.previous, current, this.capacity);
			this.previous = current;
			this.ceiling = Math.min(
				this.capacity,
				this.active.build + this.active.solve + this.active.native + spare,
			);
			this.dispatch();
		};
		this.timer = setInterval(refresh, 400);
		if (performance.now() - initialAt >= 100) refresh();
		this.timer.unref();
	}
	private dispatch() {
		if (
			!this.queues.solve.length &&
			!this.queues.build.length &&
			!this.queues.native.length
		) {
			this.timer.unref();
			return;
		}
		// Recalculate after each class so two classes cannot reserve the
		// same free memory. An isolated engine is lighter than an index build.
		for (const kind of ["solve", "native", "build"] as const) {
			if (!this.queues[kind].length) continue;
			const busy = this.active.solve + this.active.build + this.active.native;
			const room = budget(
				this.capacity,
				this.ceiling - busy,
				freemem() / 2 ** 30,
				this.active,
				this.limits,
			);
			while (room.slots > 0 && room[kind] > 0 && this.queues[kind].length) {
				room.slots--;
				room[kind]--;
				this.active[kind]++;
				this.queues[kind].shift()!();
			}
		}
		if (
			!this.queues.solve.length &&
			!this.queues.build.length &&
			!this.queues.native.length
		)
			this.timer.unref();
	}
	async run<T>(kind: Kind, job: () => Promise<T>): Promise<T> {
		await new Promise<void>((resolve) => {
			this.queues[kind].push(resolve);
			this.timer.ref();
			setImmediate(() => this.dispatch());
		});
		try {
			return await job();
		} finally {
			this.active[kind]--;
			this.dispatch();
		}
	}
}
