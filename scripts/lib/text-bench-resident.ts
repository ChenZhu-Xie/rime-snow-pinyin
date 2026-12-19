import { freemem } from "node:os";
import { rootPath } from "./paths";
import { dictionary } from "./text-bench-dictionary";
import type { Requests, Evidence } from "./text-bench-audit";

// librime owns process-global state. Only the queue in text-bench-native
// dispatches work here, with at most one in-flight batch per schema.
const idle = new Map<string, ReturnType<typeof start>>();
let keepAlive = 0;
export function isResident(schema: string) {
	return idle.has(schema);
}
export function enableResidentEngines(idleMs = 180000) {
	keepAlive = idleMs;
}
export async function closeIdleEngines() {
	await Promise.all([...idle.values()].map((engine) => engine.close()));
}
function start(schema: string) {
	let ready = false;
	let connected = true;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let batch:
		| {
				send: () => void;
				resolve: (value: Evidence) => void;
				reject: (error: Error) => void;
		  }
		| undefined;
	const child = Bun.spawn(
		[
			process.execPath,
			rootPath("scripts/experiments/text-bench-rime.ts"),
			schema,
			"--resident",
		],
		{
			stdin: "ignore",
			stdout: "ignore",
			stderr: "inherit",
			ipc(data: { schema: string; ready?: boolean; evidence?: Evidence }) {
				if (data.schema !== schema || !batch) return;
				if (data.ready) {
					ready = true;
					batch.send();
				} else if (data.evidence) batch.resolve(data.evidence);
				else batch.reject(Error(schema + " 核验进程返回无效消息"));
			},
			onExit() {
				connected = false;
				if (idle.get(schema) === engine) idle.delete(schema);
				clearTimeout(timer);
				batch?.reject(
					Error(
						schema + " librime 核验进程断开，请检查 RIME_DLL、共享数据和子模块",
					),
				);
			},
		},
	);
	const engine = {
		close() {
			clearTimeout(timer);
			if (idle.get(schema) === engine) idle.delete(schema);
			if (connected) {
				connected = false;
				child.disconnect();
			}
			return child.exited;
		},
		async query(requests: Requests, lines: string[]) {
			clearTimeout(timer);
			idle.delete(schema);
			try {
				const evidence = await new Promise<Evidence>((resolve, reject) => {
					const send = () => {
						try {
							child.send({ requests, lines });
						} catch (error) {
							reject(error);
						}
					};
					batch = { send, resolve, reject };
					if (ready) send();
				});
				batch = undefined;
				if (
					!Object.keys(requests).every((word) => Array.isArray(evidence[word]))
				)
					throw Error("核验结果不完整");
				if (keepAlive && connected && freemem() > 2 * 2 ** 30) {
					idle.set(schema, engine);
					timer = setTimeout(() => engine.close(), keepAlive);
					timer.unref();
				} else await engine.close();
				return evidence;
			} catch (error) {
				batch = undefined;
				await engine.close();
				throw error;
			}
		},
	};
	return engine;
}
export async function queryResident(schema: string, requests: Requests) {
	const lines = Object.keys(requests).flatMap((word) =>
		dictionary().lines(word),
	);
	const existing = idle.get(schema);
	if (existing) return existing.query(requests, lines);
	// Evict the least recently used engine first. A full purge forces
	// every other schema in the next request to start over as well.
	while (freemem() < 3 * 2 ** 30 && idle.size)
		await idle.values().next().value!.close();
	return start(schema).query(requests, lines);
}
