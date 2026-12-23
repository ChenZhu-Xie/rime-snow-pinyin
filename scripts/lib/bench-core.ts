import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { createRequire } from "node:module";
import { rootPath } from "./paths";

type Kind = "wasm" | "native";
type Kernel = {
	kind: Kind;
	// Borrowed until the next synchronous call on this worker.
	run: (words: number[], length: number, mode: number) => Uint32Array;
};
type Wasm = {
	memory: WebAssembly.Memory;
	reserve: (words: number) => number;
	path: (length: number, mode: number) => number;
};
function load(kind: Kind): Kernel {
	const source = rootPath("scripts/lib/bench-core.rs");
	const digest = createHash("sha256")
		.update(readFileSync(source))
		.digest("hex");
	const dir = rootPath("output/bench-core");
	const ffi =
		kind === "native"
			? (createRequire(import.meta.url)("bun:ffi") as typeof import("bun:ffi"))
			: undefined;
	const ext = ffi
		? process.platform + "-" + process.arch + "." + ffi.suffix
		: "wasm";
	const target = join(dir, digest + "." + ext);
	if (!existsSync(target)) {
		mkdirSync(dir, { recursive: true });
		const stage = mkdtempSync(join(dir, "build-"));
		const temp = join(stage, "core." + ext);
		try {
			const build = spawnSync(
				"rustc",
				[
					"--edition=2021",
					"--crate-type=cdylib",
					...(kind === "wasm" ? ["--target=wasm32-unknown-unknown"] : []),
					"-O",
					"-C",
					"strip=symbols",
					source,
					"-o",
					temp,
				],
				{ windowsHide: true, encoding: "utf8" },
			);
			if (build.status !== 0) throw Error(build.error?.message ?? build.stderr);
			try {
				renameSync(temp, target);
			} catch (error) {
				if (!existsSync(target)) throw error;
			}
		} finally {
			rmSync(stage, { force: true, recursive: true });
		}
	}
	if (ffi) {
		const lib = ffi.dlopen(target, {
			bench_run: { args: ["ptr", "u32", "u32", "u32"], returns: "u32" },
		});
		let data = new Uint32Array(256);
		return {
			kind,
			run(words, length, mode) {
				if (!words.length) return data.subarray(0, 0);
				if (data.length < words.length)
					data = new Uint32Array(Math.max(data.length * 2, words.length));
				data.set(words);
				const count = lib.symbols.bench_run(data, words.length, length, mode);
				return data.subarray(0, count);
			},
		};
	}
	const wasm = new WebAssembly.Instance(
		new WebAssembly.Module(readFileSync(target)),
	).exports as unknown as Wasm;
	return {
		kind,
		run(words, length, mode) {
			const offset = wasm.reserve(words.length);
			new Uint32Array(wasm.memory.buffer, offset, words.length).set(words);
			const count = wasm.path(length, mode);
			// A solver may grow memory, invalidating the input view.
			return new Uint32Array(wasm.memory.buffer, offset, count);
		},
	};
}
const instances = new Map<Kind, Kernel>();
const failures = new Map<Kind, unknown>();
export function benchCore(): Kernel | null {
	const requested = process.env.SNOW_BENCH_CORE ?? "auto";
	if (requested === "ts") return null;
	const kind = requested === "rust" ? "wasm" : requested;
	if (kind !== "auto" && kind !== "wasm" && kind !== "native")
		throw Error("SNOW_BENCH_CORE 仅支持 auto、native、wasm、rust、ts");
	for (const backend of kind === "auto"
		? (["wasm", "native"] as const)
		: ([kind] as const)) {
		const hit = instances.get(backend);
		if (hit) return hit;
		if (!failures.has(backend)) {
			try {
				const kernel = load(backend);
				instances.set(backend, kernel);
				return kernel;
			} catch (error) {
				failures.set(backend, error);
			}
		}
		if (kind !== "auto") throw failures.get(backend);
	}
	return null;
}
export function rustPath(
	kernel: Kernel,
	length: number,
	edges: number[],
	mode: 0 | 1 | 2 | 6 | 7 | 8,
) {
	return kernel.run(edges, length, mode);
}
if (import.meta.main) {
	if (process.argv.includes("--rust")) process.env.SNOW_BENCH_CORE = "wasm";
	if (process.argv.includes("--native")) process.env.SNOW_BENCH_CORE = "native";
	console.log(benchCore()?.kind ?? "TypeScript");
}
