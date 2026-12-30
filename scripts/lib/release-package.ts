import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { strFromU8 } from "fflate";
import { load } from "js-yaml";
import { RADICAL_SUBMODULE, RIME_DEPENDENCIES } from "./rime-dependencies";
import { ROOT } from "./paths";
import { runtimeAssetFiles } from "./runtime-assets";

export type PackageFiles = Record<string, Uint8Array>;
export const MAIN_SCHEMAS = [
	"snow_sipin",
	"snow_sanpin",
	"snow_yipin",
	"snow_jiandao",
	"snow_qingyun",
];
export const EXTRA_SCHEMAS = [
	"snow_lanpin",
	"snow_landao",
	"snow_hepin",
	"snow_hedao",
	"snow_liandao",
	"snow_zhudao",
	"snow_zhupin",
	"snow_liudao",
	"snow_huandao",
	"snow_chandao",
];
export const HELPER_FILES = [
	"snow-keymap-windows.exe",
	"snow_keymap_launcher.dll",
	"snow_path_provider.dll",
	"snow-keymap-macos",
	"snow-keymap-linux",
];

export function collectRimeFiles(
	source: string,
	helpers = false,
): PackageFiles {
	const files: PackageFiles = {};
	const tracked = execFileSync("git", ["ls-files", "-z"], {
		cwd: source,
		encoding: "utf8",
		windowsHide: true,
	}).split("\0");
	for (const name of new Set([...tracked, ...runtimeAssetFiles(source)])) {
		if (
			!(
				/^snow_[^/]+\.(?:yaml|fixed\.txt)$/.test(name) ||
				(name.startsWith("lua/") && !name.startsWith("lua/snow/bin/"))
			)
		)
			continue;
		if (existsSync(join(source, name)))
			files[name] = readFileSync(join(source, name));
	}
	for (const name of runtimeAssetFiles(source))
		if (!files[name]?.length)
			throw new Error(
				`缺少或为空的运行时索引 ${name}，请运行 bun scripts/prepare-runtime-assets.ts`,
			);
	for (const name of RIME_DEPENDENCIES) {
		const nested = join(source, RADICAL_SUBMODULE, name);
		files[name] = readFileSync(
			existsSync(nested) ? nested : join(source, name),
		);
	}
	if (helpers)
		Object.assign(files, collectDesktopFiles(join(source, "lua/snow/bin")));
	return files;
}

export function collectDesktopFiles(directory: string): PackageFiles {
	const files: PackageFiles = {};
	for (const name of HELPER_FILES) {
		const data = readFileSync(join(directory, name));
		if (!data.length) throw new Error("桌面程序文件为空：" + name);
		files["lua/snow/bin/" + name] = data;
	}
	files["lua/snow/bin/desktop-v4.enabled"] = new TextEncoder().encode("v4\n");
	return files;
}

function references(data: Uint8Array): string[] {
	const result = new Set<string>();
	function visit(node: unknown) {
		if (!node || typeof node !== "object") return;
		for (const [key, value] of Object.entries(node)) {
			if (key === "dictionary" && typeof value === "string" && value)
				result.add(`${value}.dict.yaml`);
			if (
				["dependencies", "import_tables", "packs"].includes(key) &&
				Array.isArray(value)
			)
				for (const id of value)
					result.add(
						`${id}.${key === "dependencies" ? "schema" : "dict"}.yaml`,
					);
			if (key === "__include" || key === "__patch")
				for (const ref of Array.isArray(value) ? value : [value]) {
					if (
						typeof ref !== "string" ||
						ref.endsWith("?") ||
						!ref.includes(":")
					)
						continue;
					const name = ref.split(":")[0];
					if (name && !name.startsWith("/"))
						result.add(name.endsWith(".yaml") ? name : `${name}.yaml`);
				}
			visit(value);
		}
	}
	visit(load(strFromU8(data).split(/^\.\.\.\s*$/m)[0]));
	return [...result];
}

export function validateInstallation(files: PackageFiles, schemas: string[]) {
	const required = new Set([
		"lua/snow/snow.lua",
		"lua/snow/sorted_index.lua",
		"lua/snow/component_lifecycle.lua",
		"lua/snow/runtime_profile.lua",
		"lua/snow/sound_buckets.lua",
		"snow_schema_menu_default_patch.yaml",
		"snow_upstream_keys.yaml",
	]);
	for (const id of schemas) {
		required.add(`${id}.schema.yaml`);
		required.add(`${id}.fixed.txt`);
		for (const name of runtimeAssetFiles(ROOT, id)) required.add(name);
	}
	for (const name of required)
		if (!files[name]?.length) throw new Error(`安装包缺少或为空：${name}`);
	for (const [name, data] of Object.entries(files))
		if (name.endsWith(".yaml"))
			for (const ref of references(data))
				if (!files[ref]?.length) throw new Error(`${name} 缺少依赖 ${ref}`);
}

export function splitReleaseFiles(files: PackageFiles) {
	const required = new Set(MAIN_SCHEMAS.map((id) => `${id}.schema.yaml`));
	const queue = [...required];
	for (const name of queue) {
		if (!files[name]?.length) throw new Error(`安装包缺少或为空：${name}`);
		for (const ref of references(files[name]))
			if (!required.has(ref)) {
				if (!files[ref]?.length) throw new Error(`${name} 缺少依赖 ${ref}`);
				required.add(ref);
				queue.push(ref);
			}
	}
	const main: PackageFiles = {},
		extra: PackageFiles = {};
	for (const [name, data] of Object.entries(files)) {
		const optional =
			!required.has(name) &&
			(name === "snow_shenyun_common.yaml" ||
				EXTRA_SCHEMAS.some((id) =>
					new RegExp(`(?:^|/)${id}(?:[._]|$)`).test(name),
				));
		(optional ? extra : main)[name] = data;
	}
	validateInstallation(main, MAIN_SCHEMAS);
	validateInstallation({ ...main, ...extra }, [
		...MAIN_SCHEMAS,
		...EXTRA_SCHEMAS,
	]);
	return { main, extra, full: files };
}
