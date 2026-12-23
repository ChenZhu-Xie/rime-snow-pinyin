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

type Kind = "build" | "solve" | "native" | "resident";
type Limits = Record<Exclude<Kind, "resident">, number>;
export function budget(
	cores: number,
	spare: number,
	freeGiB: number,
	active: Limits,
	limits: Limits,
	resident = 0,
) {
	const busy = active.build + active.solve + active.native + resident;
	// Additional slots only. Never interrupt running tasks. Always allow one job to make progress.
	const floor = busy === 0 ? 1 : 0;
	const slots = Math.max(floor, Math.min(cores - busy, spare));
	const headroom = Math.max(
		0,
		freeGiB -
			1 -
			active.native * 2 -
			active.build * 7 -
			(active.solve + resident) / 3,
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
			limits.native - active.native - resident,
			Math.max(floor, Math.floor(headroom / 2)),
		),
	);
	const warm = Math.max(
		0,
		Math.min(
			slots,
			limits.native - active.native - resident,
			Math.max(floor, Math.floor(headroom * 3)),
		),
	);
	return { slots, solve, build, native, resident: warm };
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
		resident: [],
	};
	private readonly active = { build: 0, solve: 0, native: 0, resident: 0 };
	private get busy() {
		return (
			this.active.solve +
			this.active.build +
			this.active.native +
			this.active.resident
		);
	}
	private get waiting() {
		return Object.values(this.queues).some((q) => q.length);
	}
	private capacity = availableParallelism();
	private ceiling = 0;
	private timer: ReturnType<typeof setInterval>;
	constructor(private limits: Limits) {
		const refresh = () => {
			const current = sample();
			this.capacity = availableParallelism();
			const spare = spareCores(this.previous, current, this.capacity);
			this.previous = current;
			this.ceiling = Math.min(this.capacity, this.busy + spare);
			this.dispatch();
		};
		this.timer = setInterval(refresh, 400);
		if (performance.now() - initialAt >= 100) refresh();
		this.timer.unref();
	}
	canPrebuild() {
		return (
			!this.busy &&
			!this.waiting &&
			this.ceiling >= 2 &&
			freemem() >= 8 * 2 ** 30
		);
	}
	nativeSlots() {
		// A short first solve can complete before the first 400 ms sample.
		if (this.previous === initial) {
			const current = sample();
			this.ceiling = Math.min(
				this.capacity,
				this.busy + spareCores(initial, current, this.capacity),
			);
			this.previous = current;
		}
		return budget(
			this.capacity,
			this.ceiling - this.busy,
			freemem() / 2 ** 30,
			this.active,
			this.limits,
			this.active.resident,
		).native;
	}
	private dispatch() {
		if (!this.waiting) {
			this.timer.unref();
			return;
		}
		// Recalculate after each class so two classes cannot reserve the
		// same free memory. An isolated engine is lighter than an index build.
		for (const kind of ["solve", "resident", "native", "build"] as const) {
			if (!this.queues[kind].length) continue;
			const busy = this.busy;
			const room = budget(
				this.capacity,
				this.ceiling - busy,
				freemem() / 2 ** 30,
				this.active,
				this.limits,
				this.active.resident,
			);
			// A running compiler's allocated pages already reduce freemem. Keep
			// one small foreground solve moving even near the build reservation.
			if (
				kind === "solve" &&
				this.active.build &&
				!this.active.solve &&
				freemem() >= 3 * 2 ** 30
			)
				room.solve = Math.max(room.solve, 1);
			while (room.slots > 0 && room[kind] > 0 && this.queues[kind].length) {
				room.slots--;
				room[kind]--;
				this.active[kind]++;
				this.queues[kind].shift()!();
			}
		}
		if (!this.waiting) this.timer.unref();
	}
	async run<T>(
		kind: Kind,
		job: (engineReady: () => void) => Promise<T>,
	): Promise<T> {
		await new Promise<void>((resolve) => {
			this.queues[kind].push(resolve);
			this.timer.ref();
			setImmediate(() => this.dispatch());
		});
		let reservation: Kind | undefined = kind;
		const engineReady = () => {
			// The process now owns its dictionaries. freemem already accounts for
			// their pages, so only reserve query growth without releasing its CPU.
			if (reservation !== "native") return;
			this.active.native--;
			this.active.resident++;
			reservation = "resident";
			this.dispatch();
		};
		try {
			return await job(engineReady);
		} finally {
			this.active[reservation]--;
			reservation = undefined;
			this.dispatch();
		}
	}
}
