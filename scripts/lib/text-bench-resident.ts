import { freemem } from "node:os";
import { rootPath } from "./paths";
import { expandRequests } from "./text-bench-expand";
import { dictionary } from "./text-bench-dictionary";
import {
	snapshotMissExit,
	type Requests,
	type Evidence,
} from "./text-bench-audit";

// librime owns process-global state. Only the queue in text-bench-native
// dispatches work here, with at most one in-flight batch per schema and lane.
export class MissingDeployment extends Error {}
const idle = new Map<string, ReturnType<typeof start>>();
let keepAlive = 0;
function engineKey(schema: string, lane: number) {
	return schema + ":" + lane;
}
export function isResident(schema: string, lane = 0) {
	return idle.has(engineKey(schema, lane));
}
export function enableResidentEngines(idleMs = 180000) {
	keepAlive = idleMs;
}
export async function closeIdleEngines() {
	await Promise.all([...idle.values()].map((engine) => engine.close()));
}
function start(schema: string, lane: number) {
	const key = engineKey(schema, lane);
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
			String(lane),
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
			onExit(_, code) {
				connected = false;
				if (idle.get(key) === engine) idle.delete(key);
				clearTimeout(timer);
				batch?.reject(
					!ready && lane > 0 && code === snapshotMissExit
						? new MissingDeployment("核验快照尚未就绪")
						: Error(
								schema +
									" librime 核验进程断开，请检查 RIME_DLL、共享数据和子模块",
							),
				);
			},
		},
	);
	const engine = {
		close() {
			clearTimeout(timer);
			if (idle.get(key) === engine) idle.delete(key);
			if (connected) {
				connected = false;
				child.disconnect();
			}
			return child.exited;
		},
		async query(
			requests: Requests,
			onReady?: () => void,
			next?: () => Requests | undefined,
		) {
			clearTimeout(timer);
			idle.delete(key);
			try {
				const merged: Evidence = {};
				for (;;) {
					const words = Object.keys(requests);
					const expanded = words.length
						? expandRequests(
								schema,
								requests,
								words.flatMap((word) => dictionary().lines(word)),
							)
						: requests;
					const evidence = await new Promise<Evidence>((resolve, reject) => {
						const send = () => {
							try {
								child.send({ requests: expanded });
								onReady?.();
							} catch (error) {
								reject(error);
							}
						};
						batch = { send, resolve, reject };
						if (ready) send();
					});
					batch = undefined;
					if (!words.every((word) => Array.isArray(evidence[word])))
						throw Error("核验结果不完整");
					Object.assign(merged, evidence);
					const more = next?.();
					if (!more) break;
					requests = more;
					onReady = undefined;
				}
				if (keepAlive && connected && freemem() > 2 * 2 ** 30) {
					idle.set(key, engine);
					timer = setTimeout(() => engine.close(), keepAlive);
					timer.unref();
				} else await engine.close();
				return merged;
			} catch (error) {
				batch = undefined;
				await engine.close();
				throw error;
			}
		},
	};
	return engine;
}
export async function queryResident(
	schema: string,
	requests: Requests,
	lane = 0,
	onReady?: () => void,
	next?: () => Requests | undefined,
) {
	const key = engineKey(schema, lane);
	const existing = idle.get(key);
	if (existing) return existing.query(requests, onReady, next);
	// Evict the least recently used engine first. A full purge forces
	// every other schema in the next request to start over as well.
	while (freemem() < 3 * 2 ** 30 && idle.size)
		await idle.values().next().value!.close();
	return start(schema, lane).query(requests, onReady, next);
}
