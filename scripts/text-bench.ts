import { isStrategy } from "./lib/text-bench-solver";
import { parseArgs } from "node:util";
import { enableResidentEngines } from "./lib/text-bench-resident";
import { join } from "node:path";
import {
	benchmark,
	schemes,
	resolveSchemes,
	prepare,
	prewarm,
	prebuildIndexes,
	threads,
	builders,
} from "./lib/text-bench";

const { values, positionals } = parseArgs({
	args: Bun.argv.slice(2),
	allowPositionals: true,
	options: {
		port: { type: "string", default: "3939" },
		schemes: { type: "string", default: "冰雪四拼,冰雪莲道" },
		file: { type: "string" },
		strategy: { type: "string", default: "default" },
		summary: { type: "boolean" },
		json: { type: "boolean" },
		"rime-words": { type: "string" },
		prewarm: { type: "string" },
		prebuild: { type: "string", default: "all" },
	},
});
if (values["rime-words"] !== undefined)
	process.env.BENCH_RIME_WORDS = values["rime-words"];
const limit =
	process.env.BENCH_RIME_WORDS === "auto"
		? 512
		: Number(process.env.BENCH_RIME_WORDS ?? 0);
if (!Number.isInteger(limit) || limit < 0 || limit > 512)
	throw Error("--rime-words 须为 auto 或 0～512 的整数");
if (!isStrategy(values.strategy)) throw Error("未知切分策略");
const names = values.schemes!.split(/[,，、]/).map((x) => x.trim());
const command = positionals[0] ?? "serve";
if (command === "prepare") {
	await Promise.all(
		resolveSchemes(names).map(async (s) =>
			console.log(s.shortName, await prepare(s)),
		),
	);
} else if (command === "run") {
	const text = values.file
		? await Bun.file(values.file).text()
		: await Bun.stdin.text();
	const result = await benchmark(
		text,
		names,
		values.summary,
		undefined,
		limit,
		values.strategy,
	);
	if (values.json) console.log(JSON.stringify(result));
	else {
		console.log(result.model);
		for (const r of result.scores) {
			const metric = (m: typeof r.ours) =>
				m.mean === null
					? "缺字 " + r.missing.join("")
					: m.keys + "/" + m.characters + " = " + m.mean.toFixed(6);
			console.log(
				r.name,
				"连打汉字",
				metric(r.continuous),
				"本仓分段",
				metric(r.ours),
				"小竹",
				metric(r.xiaozhu),
				"康斯坦丁",
				metric(r.konstantin),
				"选重",
				r.selections,
				"新增核验",
				r.audit.fresh,
				"缓存",
				r.audit.cached,
				"冻结词",
				r.audit.frozen,
			);
		}
		if (result.ours) console.log("\n实际连打\n" + result.ours);
	}
} else if (command === "serve") {
	if (values.prewarm !== undefined && !limit)
		throw Error("预热需要 --rime-words auto 或正数");
	const warm =
		values.prewarm === undefined
			? []
			: resolveSchemes(
					values.prewarm === "all"
						? schemes.map((s) => s.id)
						: values.prewarm.split(/[,，、]/),
				);
	const prebuild =
		values.prebuild === "off"
			? []
			: resolveSchemes(
					values.prebuild === "all"
						? ["四拼", "莲道", ...schemes.map((s) => s.id)]
						: values.prebuild!.split(/[,，、]/),
				);
	enableResidentEngines();
	let active = 0;
	console.log("评测线程上限", threads, "并行建库上限", builders);
	const server = Bun.serve({
		hostname: "127.0.0.1",
		port: Number(values.port),
		maxRequestBodySize: 1024 * 1024,
		async fetch(req, server) {
			const url = new URL(req.url);
			if (
				!["localhost", "127.0.0.1"].includes(url.hostname) ||
				(req.headers.get("origin") && req.headers.get("origin") !== url.origin)
			)
				return new Response(null, { status: 403 });
			if (req.method === "GET") {
				if (url.pathname === "/")
					return new Response(
						Bun.file(join(import.meta.dir, "text-bench.html")),
					);
				if (url.pathname === "/api/schemes")
					return Response.json(schemes, {
						headers: {
							"X-Rime-Words": String(limit),
							"X-Rime-Plan": "coverage",
						},
					});
				if (url.pathname === "/example")
					return new Response(
						Bun.file(join(import.meta.dir, "text-bench-example.txt")),
					);
			}
			if (req.method !== "POST" || url.pathname !== "/api/bench")
				return new Response(null, { status: 404 });
			if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
				return Response.json({ error: "请提交 JSON" }, { status: 415 });
			const input = await req.json().catch(() => null);
			if (!input) return Response.json({ error: "无效 JSON" }, { status: 400 });
			const strategy =
				input.strategy === undefined ? values.strategy : input.strategy;
			if (!isStrategy(strategy))
				return Response.json({ error: "未知切分策略" }, { status: 400 });
			const budget = input.fast === true ? 0 : limit;
			if (active >= 8)
				return Response.json(
					{ error: "队列已满，请稍后重试" },
					{ status: 429 },
				);
			server.timeout(req, 0);
			active++;
			const error = (e: unknown) => ({
				error: e instanceof Error ? e.message : "评测失败",
			});
			if (req.headers.get("accept") === "application/x-ndjson") {
				let cancelled = false;
				const stream = new ReadableStream({
					start(controller) {
						const send = (item: unknown) => {
							if (!cancelled)
								controller.enqueue(
									new TextEncoder().encode(JSON.stringify(item) + "\n"),
								);
						};
						benchmark(
							input.text,
							input.schemes,
							input.summary === true,
							(progress) => send({ progress }),
							budget,
							strategy,
						)
							.then((result) => send({ result }))
							.catch((e) => send(error(e)))
							.finally(() => {
								active--;
								if (!cancelled) controller.close();
							});
					},
					cancel() {
						cancelled = true;
					},
				});
				return new Response(stream, {
					headers: {
						"Content-Type": "application/x-ndjson; charset=utf-8",
						"Cache-Control": "no-store",
					},
				});
			}
			try {
				return Response.json(
					await benchmark(
						input.text,
						input.schemes,
						input.summary === true,
						undefined,
						budget,
						strategy,
					),
				);
			} catch (e) {
				return Response.json(error(e), { status: 400 });
			} finally {
				active--;
			}
		},
	});
	console.log("冰雪赛文评测 " + server.url);
	prebuildIndexes(prebuild, () => active > 0);
	for (const s of warm)
		void prewarm(s).then(
			() => console.log(s.shortName + " 核验预热完成"),
			(error) => console.warn(s.shortName + " 核验预热失败", error.message),
		);
} else throw Error("支持 serve、prepare、run");
