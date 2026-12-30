import { readFileSync, statSync } from "node:fs";
import type { BenchmarkScheme } from "./benchmark-schemes";
import { rootPath } from "./paths";

const memo = new Map<string, { stamp: string; digest: string }>();
export function digest(file: string, schema: string) {
	const path = rootPath(file);
	const st = statSync(path, { bigint: true });
	const stamp = [st.size, st.mtimeNs, st.ctimeNs, st.ino].join("/");
	const section = file === "config/shengbi-shortcuts.json";
	const key = section ? file + schema : file;
	const old = memo.get(key);
	if (old?.stamp === stamp) return old.digest;
	const bytes = readFileSync(path);
	const data = section
		? JSON.stringify(
				JSON.parse(bytes.toString()).schemas[schema]?.strokeCodes ?? [],
			)
		: bytes;
	const value = new Bun.CryptoHasher("sha256").update(data).digest("hex");
	memo.set(key, { stamp, digest: value });
	return value;
}

// Match the inputs consumed by benchmark-schemes, including fallback spellings.
export function indexInputs(s: BenchmarkScheme) {
	const files = new Set([
		s.fixedFile,
		s.schemaId + ".schema.yaml",
		"scripts/lib/algebra.ts",
		"scripts/固顶编译器.ts",
		"scripts/lib/benchmark-ranking.ts",
		"scripts/lib/benchmark-schemes.ts",
		"config/benchmark-schemes.json",
		"scripts/lib/text-bench-index.ts",
		"scripts/lib/text-bench-routes.ts",
		"scripts/lib/text-bench-blocks.ts",
		"scripts/lib/text-bench-index-key.ts",
		"scripts/lib/benchmark-dictionary.ts",
	]);
	switch (s.soundLayout) {
		case "oc23":
			files
				.add("snow_zhupin.schema.yaml")
				.add("config/shenyun-23x23-mapping.json");
			break;
		case "oc21":
			files
				.add("docs/shenyun-10aaf1dda23f-mapping.json")
				.add("snow_lanpin.schema.yaml");
			break;
		case "classic":
			files.add(
				"scripts/data/legacy-schemes/3658e22/schemas/snow_sanpin.schema.yaml",
			);
			break;
		case "rc26":
			files.add("snow_shenyun_common.yaml");
			break;
		case "liudao":
			files.add("snow_liudao_common.yaml");
			files.add("config/snow-liudao-mapping.json");
			break;
		case "liandao":
			files.add("snow_liandao_common.yaml");
			break;
		case "sipin":
			files
				.add("snow_bihua.dict.yaml")
				.add("snow_bushou.dict.yaml")
				.add("lua/snow/radical_sipin.txt");
			break;
		case "qingyun":
			files.add("snow_qingyun.dict.yaml");
			break;
	}
	if (
		s.capacity === "21x21" ||
		s.capacity === "23x23" ||
		s.capacity === "21x26" ||
		s.capacity === "23x30"
	) {
		files
			.add("scripts/lib/auxiliary-semantics.ts")
			.add("scripts/lib/auxiliary-semantics-core.js")
			.add(
				"config/shenyun-" +
					(s.capacity === "23x30" ? "21x26" : s.capacity) +
					"-mapping.json",
			);
		if (s.auxiliaryMode === "shape")
			files
				.add("config/shenyun-21x21-mapping.json")
				.add("snow_landao_chaifen.dict.yaml")
				.add("lua/snow/radical_jiandao.txt");
		else {
			files.add("snow_bihua.dict.yaml");
			if (s.capacity === "21x21" || s.capacity === "23x23")
				files.add("config/shengbi-shortcuts.json");
		}
	}
	return [...files];
}
export function indexKey(
	s: BenchmarkScheme,
	dictionaries: readonly string[],
	read = digest,
) {
	const rows = [...dictionaries, ...indexInputs(s)].map((file) => [
		file,
		read(file, s.schemaId),
	]);
	return new Bun.CryptoHasher("sha256")
		.update(JSON.stringify([s.id, rows]))
		.digest("hex")
		.slice(0, 32);
}
