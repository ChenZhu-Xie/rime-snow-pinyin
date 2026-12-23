import {
	benchmark,
	canPrebuild,
	prepare,
	prewarm,
	resolveSchemes,
} from "./text-bench";
import { enableResidentEngines } from "./text-bench-resident";
import { indexPath } from "./text-bench-index";
import type { Strategy } from "./text-bench-solver";

export type Job =
	| { kind: "prepare" | "warm"; schema: string; path: string }
	| {
			kind: "bench";
			text: string;
			names: string[];
			summary: boolean;
			limit: number;
			strategy: Strategy;
			allowStale: boolean;
			paths: string[];
	  };

enableResidentEngines();
self.onmessage = async ({
	data: { id, job },
}: MessageEvent<{ id: number; job: Job }>) => {
	try {
		if (job.kind === "bench") {
			const { text, names, summary, limit, strategy, allowStale, paths } = job;
			if (resolveSchemes(names).some((s, i) => indexPath(s) !== paths[i]))
				throw Error("评测输入正在变化，请重试");
			const result = await benchmark(
				text,
				names,
				summary,
				(progress) => self.postMessage({ id, progress }),
				limit,
				strategy,
				allowStale,
			);
			self.postMessage({ id, result });
		} else {
			const [s] = resolveSchemes([job.schema]);
			if (indexPath(s) !== job.path) throw Error("方案输入已变化");
			if (job.kind === "warm") await prewarm(s);
			else if (canPrebuild()) await prepare(s);
			self.postMessage({ id });
		}
	} catch (e) {
		self.postMessage({ id, error: e instanceof Error ? e.message : String(e) });
	}
};
