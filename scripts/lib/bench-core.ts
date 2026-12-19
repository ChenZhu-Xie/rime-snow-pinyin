import { createHash, randomUUID } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { rootPath } from "./paths";

type Kernel = {
	memory: WebAssembly.Memory;
	reserve: (words: number) => number;
	path: (length: number, mode: number) => number;
	single: (space: number) => void;
};
let instance: Kernel | null | undefined;
export function benchCore() {
	const requested = process.env.SNOW_BENCH_CORE ?? "auto";
	if (requested === "ts") return null;
	if (requested !== "rust" && requested !== "auto")
		throw Error("SNOW_BENCH_CORE 仅支持 auto、rust、ts");
	if (instance) return instance;
	if (instance === null && requested === "auto") return null;
	const source = rootPath("scripts/lib/bench-core.rs");
	const digest = createHash("sha256")
		.update(readFileSync(source))
		.digest("hex");
	const dir = rootPath("output/bench-core"),
		target = rootPath(dir, digest + ".wasm");
	if (!existsSync(target)) {
		mkdirSync(dir, { recursive: true });
		const temp = target + "." + randomUUID();
		try {
			const build = spawnSync(
				"rustc",
				[
					"--edition=2021",
					"--crate-type=cdylib",
					"--target=wasm32-unknown-unknown",
					"-O",
					"-C",
					"strip=symbols",
					source,
					"-o",
					temp,
				],
				{ windowsHide: true, encoding: "utf8" },
			);
			if (build.status !== 0) {
				if (requested === "rust")
					throw Error(build.error?.message ?? build.stderr);
				console.error(
					"未能编译 Rust 评测核心，使用 TypeScript。可运行 rustup target add wasm32-unknown-unknown",
				);
				return (instance = null);
			}
			// Parallel collectors may finish compiling the same source at once.
			try {
				renameSync(temp, target);
			} catch (error) {
				if (!existsSync(target)) throw error;
			}
		} finally {
			rmSync(temp, { force: true });
		}
	}
	const mod = new WebAssembly.Module(readFileSync(target));
	return (instance = new WebAssembly.Instance(mod)
		.exports as unknown as Kernel);
}
export function transfer(kernel: Kernel, words: number[]) {
	const offset = kernel.reserve(words.length);
	new Uint32Array(kernel.memory.buffer, offset, words.length).set(words);
	// Rust can grow memory during a call, so reacquire the view for results.
	return (count: number) =>
		new Uint32Array(kernel.memory.buffer, offset, count);
}
export function rustPath(
	kernel: Kernel,
	length: number,
	edges: number[],
	mode: 0 | 1 | 2,
) {
	const read = transfer(kernel, edges);
	return read(kernel.path(length, mode));
}
if (import.meta.main) {
	if (process.argv.includes("--rust")) process.env.SNOW_BENCH_CORE = "rust";
	console.log(benchCore() ? "Rust/Wasm" : "TypeScript");
}
