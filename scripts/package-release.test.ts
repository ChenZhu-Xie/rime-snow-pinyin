import { expect, test } from "bun:test";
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
	collectRimeFiles,
	EXTRA_SCHEMAS,
	HELPER_FILES,
	MAIN_SCHEMAS,
	splitReleaseFiles,
	validateInstallation,
} from "./lib/release-package";
import { prepareRuntimeAssets, runtimeAssetFiles } from "./lib/runtime-assets";

const source = collectRimeFiles(ROOT);
const { main, extra, full } = splitReleaseFiles(source);

test("发布包含 Windows 原生目录查询 DLL，不携带本机桌面路径缓存", () => {
	expect(HELPER_FILES).toContain("snow_path_provider.dll");
	expect(HELPER_FILES).not.toContain("snow-pinyin-desktop-path.txt");
});

test("只有完整桌面组件随主包和完整版启用新版通信协议", () => {
	const marker = "lua/snow/bin/desktop-v4.enabled";
	expect(source[marker]).toBeUndefined();
	const directory = mkdtempSync(join(tmpdir(), "snow-desktop-"));
	try {
		for (const file of HELPER_FILES) writeFileSync(join(directory, file), file);
		const desktop = collectDesktopFiles(directory);
		const packages = splitReleaseFiles({ ...source, ...desktop });
		for (const file of [
			...HELPER_FILES.map((name) => "lua/snow/bin/" + name),
			marker,
		]) {
			expect(packages.main[file]).toBeDefined();
			expect(packages.full[file]).toBe(packages.main[file]);
			expect(packages.extra[file]).toBeUndefined();
		}
		expect(strFromU8(desktop[marker])).toBe("v4\n");
		writeFileSync(join(directory, "snow_keymap_launcher.dll"), "");
		expect(() => collectDesktopFiles(directory)).toThrow("桌面程序文件为空");
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("分组快捷键表按主包五套、extra 十套分发，完整版包含十五套", () => {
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
	).toHaveLength(15);
});

test("完整版可独立安装十五套方案，内容等于主包叠加 extra", () => {
	validateInstallation(full, [...MAIN_SCHEMAS, ...EXTRA_SCHEMAS]);
	expect(Object.keys(full).sort()).toEqual(
		Object.keys({ ...main, ...extra }).sort(),
	);
	for (const [name, data] of Object.entries({ ...main, ...extra }))
		expect(full[name]).toBe(data);
	expect(full["snow_lanpin.fixed.txt"]).toBeDefined();
	expect(source["snow_lanpin.fixed.630.txt"]).toBeUndefined();
	expect(source["scripts/data/snow_lanpin.fixed.630.txt"]).toBeUndefined();
	expect(full["snow_pinyin.tencent.dict.yaml"]).toBeDefined();
	expect(full["lua/snow/snow.lua"]).toBeDefined();
	expect(full["radical_pinyin.schema.yaml"]).toBeDefined();
});

test("主包可独立安装五套方案，extra 只补充十套番外且不覆盖主包", () => {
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
	// 原有两套经典方案也使用这两份名称带番外前缀的笔画依赖。
	expect(main["snow_landao_bihua.schema.yaml"]).toBeDefined();
	expect(main["snow_lanpin_bihua.schema.yaml"]).toBeDefined();
});

test("四套飞码的连接首选索引按方案准备，随 extra 和 full 分发", () => {
	for (const schema of [
		"snow_hedao",
		"snow_hepin",
		"snow_huandao",
		"snow_chandao",
	]) {
		const path = `lua/snow/connector_firsts/${schema}.txt`;
		expect(
			runtimeAssetFiles(ROOT, schema).filter((file) =>
				file.includes("/connector_firsts/"),
			),
		).toEqual([path]);
		expect(main[path]).toBeUndefined();
		expect(extra[path]).toBeDefined();
		expect(full[path]).toBeDefined();
	}
	expect(
		runtimeAssetFiles(ROOT, "snow_lanpin").some((file) =>
			file.includes("/connector_firsts/"),
		),
	).toBe(false);
});

test("仅缺首选索引时按方案补建，索引齐全时跳过生成", () => {
	const root = mkdtempSync(join(tmpdir(), "snow-connectors-"));
	try {
		for (const dir of [
			"config",
			"scripts",
			"lua/snow/connectors",
			"lua/snow/connector_firsts",
		])
			mkdirSync(join(root, dir), { recursive: true });
		writeFileSync(
			join(root, "config/connector-trial.json"),
			JSON.stringify({ schemas: { snow_hedao: { keys: { b: {} } } } }),
		);
		writeFileSync(
			join(root, "lua/snow/connectors/snow_hedao_b.txt"),
			"fixture",
		);
		const generator = join(root, "scripts/generate-connectors.ts");
		writeFileSync(
			generator,
			`import { writeFileSync } from "node:fs";
			writeFileSync("lua/snow/connector_firsts/snow_hedao.txt", process.argv[2]);`,
		);
		prepareRuntimeAssets(root, "snow_hedao");
		expect(
			readFileSync(
				join(root, "lua/snow/connector_firsts/snow_hedao.txt"),
				"utf8",
			),
		).toBe("--schema=snow_hedao");
		writeFileSync(generator, 'throw new Error("重复生成")');
		prepareRuntimeAssets(root, "snow_hedao");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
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
}, 30_000);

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

test("主包提供可选上游快捷键，不覆盖用户补丁", () => {
	expect(main["snow_upstream_keys.yaml"]).toBeDefined();
	for (const id of MAIN_SCHEMAS)
		expect(main[id + ".custom.yaml"]).toBeUndefined();
});
