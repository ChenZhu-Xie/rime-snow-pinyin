import { expect, test } from "bun:test";
import { load } from "js-yaml";
import { execFileSync } from "node:child_process";
import { strFromU8, unzipSync, zipSync } from "fflate";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./lib/paths";
import {
	collectDesktopFiles,
	HELPER_FILES,
	collectRimeFiles,
	EXTRA_SCHEMAS,
	MAIN_SCHEMAS,
	splitReleaseFiles,
	validateInstallation,
} from "./lib/release-package";
import { prepareRuntimeAssets, runtimeAssetFiles } from "./lib/runtime-assets";

const source = collectRimeFiles(ROOT);
const { main, extra, full } = splitReleaseFiles(source);

test("Plum 按原路径安装全部源码资源，补齐生成索引后与完整版一致", () => {
	const recipe = load(readFileSync(join(ROOT, "recipe.yaml"), "utf8")) as {
		install_files: string[];
		download_files: string[];
	};
	const patterns = recipe.install_files.map((path) => new Bun.Glob(path));
	const matches = (path: string) =>
		patterns.some((pattern) => pattern.match(path));
	const tracked = execFileSync("git", ["ls-files", "-z"], {
		cwd: ROOT,
		encoding: "utf8",
	})
		.split("\0")
		.filter(Boolean);
	const downloads = recipe.download_files.map(
		(url) => new URL(url).pathname.split("/").pop()!,
	);
	const paths = [...tracked, ...downloads];
	// 旧版 Plum 用 ls 展开配方，匹配目录时会丢失子文件的路径前缀。
	const directories = new Set<string>();
	for (const path of paths) {
		const parts = path.split("/");
		while (parts.length > 1) {
			parts.pop();
			directories.add(parts.join("/"));
		}
	}
	for (const dir of directories) expect(matches(dir), dir).toBe(false);
	for (const [index, pattern] of patterns.entries())
		expect(
			paths.some((path) => pattern.match(path)),
			recipe.install_files[index],
		).toBe(true);
	expect([...paths.filter(matches), ...runtimeAssetFiles(ROOT)].sort()).toEqual(
		Object.keys(full).sort(),
	);
	for (const name of [
		"default.yaml",
		"default.custom.yaml",
		"snow_sipin.custom.yaml",
		"lua/snow/bin/snow-keymap-windows.exe",
	])
		expect(matches(name), name).toBe(false);
});

test("主包可选上游快捷键，兼容补丁不自动覆盖用户配置", () => {
	expect(main["snow_upstream_keys.yaml"]).toBeDefined();
	for (const id of MAIN_SCHEMAS)
		expect(main[id + ".custom.yaml"]).toBeUndefined();
});

test("分组快捷键表按主包五套、extra 六套分发，完整版包含十一套", () => {
	for (const [schemas, files] of [
		[MAIN_SCHEMAS, main],
		[EXTRA_SCHEMAS, extra],
	] as const) {
		for (const schema of schemas) {
			const path = `lua/snow/shortcuts/${schema}.svg`;
			expect(files[path]).toBeDefined();
			expect(strFromU8(full[path])).toContain("快捷键");
		}
	}
	expect(
		Object.keys(full).filter((path) => path.startsWith("lua/snow/shortcuts/")),
	).toHaveLength(11);
});

test("完整版可独立安装十一套方案，内容等于主包叠加 extra", () => {
	validateInstallation(full, [...MAIN_SCHEMAS, ...EXTRA_SCHEMAS]);
	expect(Object.keys(full).sort()).toEqual(
		Object.keys({ ...main, ...extra }).sort(),
	);
	for (const [name, data] of Object.entries({ ...main, ...extra }))
		expect(full[name]).toBe(data);
	expect(full["snow_pinyin.tencent.dict.yaml"]).toBeDefined();
	expect(full["lua/snow/snow.lua"]).toBeDefined();
	expect(full["snow_lanpin.fixed.630.txt"]).toBeUndefined();
	expect(full["scripts/data/snow_lanpin.fixed.630.txt"]).toBeUndefined();
	expect(extra["snow_lanpin.fixed.txt"]).toBeDefined();
	expect(full["radical_pinyin.schema.yaml"]).toBeDefined();
});

test("主包可独立安装五套方案，extra 只补充六套番外且不覆盖主包", () => {
	validateInstallation(main, MAIN_SCHEMAS);
	validateInstallation({ ...main, ...extra }, [
		...MAIN_SCHEMAS,
		...EXTRA_SCHEMAS,
	]);
	for (const schema of MAIN_SCHEMAS)
		expect(main[`${schema}.schema.yaml`]).toBeDefined();
	for (const schema of EXTRA_SCHEMAS) {
		expect(main[`${schema}.schema.yaml`]).toBeUndefined();
		expect(extra[`${schema}.schema.yaml`]).toBeDefined();
	}
	expect(Object.keys(extra).filter((name) => name in main)).toEqual([]);
	expect(Object.keys({ ...main, ...extra }).sort()).toEqual(
		Object.keys(source).sort(),
	);
	expect(extra["snow_pinyin.tencent.dict.yaml"]).toBeUndefined();
	expect(extra["lua/snow/snow.lua"]).toBeUndefined();
	expect(main["lua/snow/brackets/words.txt"]).toBeDefined();
	expect(main["lua/snow/fixed_portable.lua"]).toBeDefined();
	expect(main["lua/snow/short_codes.lua"]).toBeDefined();
	expect(main["lua/snow/sbb_candidates.lua"]).toBeDefined();
	for (const schema of ["snow_jiandao", "snow_sanpin"]) {
		expect(main[`lua/snow/sbb_candidates/${schema}.txt`]).toBeDefined();
		expect(extra[`lua/snow/sbb_candidates/${schema}.txt`]).toBeUndefined();
	}
	for (const schema of ["snow_landao", "snow_lanpin", "snow_liandao"]) {
		expect(main[`lua/snow/sbb_candidates/${schema}.txt`]).toBeUndefined();
		expect(extra[`lua/snow/sbb_candidates/${schema}.txt`]).toBeDefined();
	}
	for (const schema of ["snow_hedao", "snow_hepin", "snow_huandao"]) {
		const path = `lua/snow/connector_firsts/${schema}.txt`;
		expect(main[path]).toBeUndefined();
		expect(extra[path]).toBeDefined();
		expect(full[path]).toBeDefined();
	}
	// 原有两套经典方案也使用这两份名称带番外前缀的笔画依赖。
	expect(main["snow_landao_bihua.schema.yaml"]).toBeDefined();
	expect(main["snow_lanpin_bihua.schema.yaml"]).toBeDefined();
});

test("ZIP 根目录可直接叠加解压，全部索引保留原始内容", () => {
	const assets = runtimeAssetFiles(ROOT);
	const roundtrip = {
		...unzipSync(
			zipSync(
				Object.fromEntries(
					assets
						.filter((name) => name in main)
						.map((name) => [name, main[name]]),
				),
			),
		),
		...unzipSync(
			zipSync(
				Object.fromEntries(
					assets
						.filter((name) => name in extra)
						.map((name) => [name, extra[name]]),
				),
			),
		),
	};
	for (const name of assets)
		expect(strFromU8(roundtrip[name])).toBe(
			readFileSync(`${ROOT}/${name}`, "utf8"),
		);
});

test("源码安装时重建空索引，保留其余已生成的索引", () => {
	const dir = mkdtempSync(join(tmpdir(), "snow-assets-"));
	try {
		mkdirSync(join(dir, "config"));
		mkdirSync(join(dir, "scripts"));
		writeFileSync(join(dir, "config/connector-trial.json"), '{"schemas":{}}');
		const schema = "snow_jiandao";
		const target = "lua/snow/brackets/words.txt";
		for (const name of runtimeAssetFiles(dir, schema)) {
			mkdirSync(join(dir, name, ".."), { recursive: true });
			writeFileSync(join(dir, name), name === target ? "" : "kept");
		}
		writeFileSync(
			join(dir, "scripts/generate-brackets.ts"),
			`await Bun.write("${target}", "rebuilt");`,
		);
		prepareRuntimeAssets(dir, schema);
		expect(readFileSync(join(dir, target), "utf8")).toBe("rebuilt");
		expect(
			readFileSync(
				join(dir, "lua/snow/sbb_candidates/snow_jiandao.txt"),
				"utf8",
			),
		).toBe("kept");
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("拆分安装包前明确指出缺失的主方案", () => {
	const broken = { ...source };
	delete broken["snow_sipin.schema.yaml"];
	expect(() => splitReleaseFiles(broken)).toThrow("snow_sipin.schema.yaml");
});

test("安装前拒绝缺失或为空的固顶、共享组件和各方案运行时索引", () => {
	for (const [files, schemas, name] of [
		[main, MAIN_SCHEMAS, "snow_jiandao.fixed.txt"],
		[main, MAIN_SCHEMAS, "lua/snow/sorted_index.lua"],
		[main, MAIN_SCHEMAS, "lua/snow/component_lifecycle.lua"],
		[main, MAIN_SCHEMAS, "lua/snow/runtime_profile.lua"],
		[main, MAIN_SCHEMAS, "lua/snow/sound_buckets.lua"],
		[main, MAIN_SCHEMAS, "lua/snow/brackets/words.txt"],
		[main, MAIN_SCHEMAS, "lua/snow/sbb_candidates/snow_sanpin.txt"],
		[full, EXTRA_SCHEMAS, "lua/snow/connectors/snow_hepin_single.txt"],
		[full, EXTRA_SCHEMAS, "lua/snow/connector_firsts/snow_huandao.txt"],
	] as const) {
		expect(files[name].length).toBeGreaterThan(0);
		const broken = { ...files, [name]: new Uint8Array() };
		expect(() => validateInstallation(broken, schemas)).toThrow(name);
		delete broken[name];
		expect(() => validateInstallation(broken, schemas)).toThrow(name);
	}
});

test("缺主包依赖或只安装 extra 会被拒绝", () => {
	expect(() => validateInstallation(extra, EXTRA_SCHEMAS)).toThrow();
	const broken = { ...main };
	delete broken["snow_lanpin_bihua.schema.yaml"];
	expect(() => validateInstallation(broken, MAIN_SCHEMAS)).toThrow(
		"snow_lanpin_bihua.schema.yaml",
	);
});

test("原生工具仅随独立桌面包提供，缺件时拒绝生成启用标记", () => {
	for (const files of [main, extra, full])
		expect(
			Object.keys(files).some((name) => name.startsWith("lua/snow/bin/")),
		).toBe(false);
	const dir = mkdtempSync(join(tmpdir(), "snow-desktop-"));
	try {
		expect(() => collectDesktopFiles(dir)).toThrow();
		for (const name of HELPER_FILES) writeFileSync(join(dir, name), name);
		const files = collectDesktopFiles(dir);
		expect(Object.keys(files).sort()).toEqual(
			[...HELPER_FILES, "desktop-v4.enabled"]
				.map((name) => "lua/snow/bin/" + name)
				.sort(),
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
