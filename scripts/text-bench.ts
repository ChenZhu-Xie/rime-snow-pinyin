import { parseArgs } from "node:util";
import { join } from "node:path";
import { benchmark, schemes, resolveSchemes } from "./lib/text-bench";
import { indexPath, compileIndex } from "./lib/text-bench-index";

const { values, positionals } = parseArgs({
	args: Bun.argv.slice(2),
	allowPositionals: true,
	options: {
		port: { type: "string", default: "3939" },
		schemes: { type: "string", default: "冰雪四拼,冰雪莲道" },
		file: { type: "string" },
		summary: { type: "boolean" },
		json: { type: "boolean" },
	},
});
const names = values.schemes!.split(/[,，、]/).map((x) => x.trim());
const command = positionals[0] ?? "serve";
if (command === "prepare") {
	for (const s of resolveSchemes(names)) {
		const path = indexPath(s);
		if (!(await Bun.file(path).exists())) await compileIndex(s, path);
		console.log(s.shortName, path);
	}
} else if (command === "run") {
	const text = values.file
		? await Bun.file(values.file).text()
		: await Bun.stdin.text();
	const result = await benchmark(text, names, values.summary);
	if (values.json) console.log(JSON.stringify(result));
	else {
		console.log(result.model);
		for (const r of result.scores) {
			const metric = (m: typeof r.ours) =>
				m.mean === null
					? "缺字 " + r.missing.join("")
					: m.keys + "/" + m.characters + " = " + m.mean.toFixed(4);
			console.log(
				r.name,
				"本仓",
				metric(r.ours),
				"小竹",
				metric(r.xiaozhu),
				"选重",
				r.selections,
			);
		}
		if (result.ours)
			console.log(
				"\n本仓回放\n" + result.ours + "\n\n小竹回放\n" + result.xiaozhu,
			);
	}
} else if (command === "serve") {
	const worker = new Worker(
		join(import.meta.dir, "lib", "text-bench-worker.ts"),
	);
	const queue = new Map<number, (r: Response) => void>();
	let serial = 0;
	worker.onmessage = ({ data }) => {
		queue.get(data.id)?.(
			new Response(data.body, {
				status: data.status,
				headers: { "Content-Type": "application/json; charset=utf-8" },
			}),
		);
		queue.delete(data.id);
	};
	worker.onerror = () => {
		for (const done of queue.values())
			done(Response.json({ error: "评测进程异常" }, { status: 500 }));
		queue.clear();
	};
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
				if (url.pathname === "/api/schemes") return Response.json(schemes);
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
			if (queue.size >= 8)
				return Response.json(
					{ error: "队列已满，请稍后重试" },
					{ status: 429 },
				);
			server.timeout(req, 0);
			const id = ++serial;
			return new Promise<Response>((done) => {
				queue.set(id, done);
				worker.postMessage({ id, input });
			});
		},
	});
	console.log("冰雪赛文评测 " + server.url);
} else throw Error("支持 serve、prepare、run");
