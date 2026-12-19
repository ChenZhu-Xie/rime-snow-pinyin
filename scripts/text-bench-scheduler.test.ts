import { expect, test } from "bun:test";
import { budget, spareCores, BenchScheduler } from "./lib/text-bench-scheduler";
const start = { idle: 100, total: 1000, count: 32 };
const end = { idle: 900, total: 4200, count: 32 };
const max = { solve: 10, build: 10, native: 10 };
test("根据区间空闲时间计算绝对空闲核数，受可用 CPU 上限约束", () => {
	expect(spareCores(start, end, 32)).toBe(8);
	expect(spareCores(start, end, 3)).toBe(3);
	expect(spareCores(start, { ...end, idle: 100 }, 32)).toBe(0);
	expect(spareCores(start, start, 32)).toBe(1);
	expect(spareCores(start, { ...end, count: 16 }, 16)).toBe(1);
});
test("建库与评测共享 CPU 余量，单独估算内存和用户上限", () => {
	expect(budget(32, 8, 16, { native: 0, build: 0, solve: 0 }, max)).toEqual({
		slots: 8,
		build: 2,
		native: 7,
		resident: 8,
		solve: 8,
	});
	expect(budget(8, 5, 8, { native: 0, build: 1, solve: 5 }, max)).toEqual({
		slots: 2,
		build: 0,
		native: 0,
		resident: 0,
		solve: 0,
	});
	expect(budget(8, 0, 1, { native: 0, build: 0, solve: 1 }, max).slots).toBe(0);
	expect(budget(8, 0, 1, { native: 0, build: 0, solve: 0 }, max).slots).toBe(1);
	expect(budget(8, 5, 3, { native: 0, build: 0, solve: 1 }, max).native).toBe(
		0,
	);
	expect(
		budget(
			16,
			12,
			64,
			{ native: 0, build: 1, solve: 2 },
			{ native: 0, build: 1, solve: 3 },
		),
	).toEqual({ slots: 12, solve: 1, build: 0, native: 0, resident: 0 });
	const warm = budget(
		16,
		8,
		3,
		{ native: 0, build: 0, solve: 0 },
		{ ...max, native: 4 },
		2,
	);
	expect(warm.native).toBe(0);
	expect(warm.resident).toBe(2);
});
test("加载就绪只释放启动内存，重复通知和失败都不多释放并发名额", async () => {
	const scheduler = new BenchScheduler({ solve: 1, build: 1, native: 1 });
	const order: string[] = [];
	let late = () => {};
	const events = await Promise.allSettled([
		scheduler.run("native", async (ready) => {
			late = ready;
			ready();
			ready();
			order.push("ready");
			await Bun.sleep(20);
			order.push("failed");
			throw Error("test");
		}),
		scheduler.run("native", async (ready) => {
			late();
			ready();
			order.push("next");
		}),
		scheduler.run("resident", async () => order.push("resident")),
	]);
	expect(events.map((e) => e.status)).toEqual([
		"rejected",
		"fulfilled",
		"fulfilled",
	]);
	expect(order.indexOf("next")).toBeGreaterThan(order.indexOf("failed"));
	expect(order.indexOf("failed") - order.indexOf("ready")).toBe(1);
});
test("同批就绪的评测优先，任务失败时正确释放并发名额", async () => {
	const scheduler = new BenchScheduler({ solve: 1, build: 1, native: 1 });
	const order: string[] = [];
	const results = await Promise.allSettled([
		scheduler.run("build", async () => order.push("build")),
		scheduler.run("solve", async () => {
			order.push("first");
			throw Error("test");
		}),
		scheduler.run("solve", async () => order.push("second")),
	]);
	expect(order[0]).toBe("first");
	expect(results.map((r) => r.status)).toEqual([
		"fulfilled",
		"rejected",
		"fulfilled",
	]);
});
