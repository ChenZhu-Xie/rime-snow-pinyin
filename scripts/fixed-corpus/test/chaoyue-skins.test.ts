import { beforeAll, expect, test } from "bun:test";
import { uppercaseDetailPages } from "../../lib/keymap-uppercase";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { strFromU8, strToU8, unzipSync } from "fflate";
import { releaseSourceUrl } from "../../lib/release-source";
import { dump, load } from "js-yaml";
import { rootPath } from "../../lib/paths";
import { skinCatalog } from "../../skin/catalog";
import {
	generateChaoyueSkin,
	validateChaoyueTheme,
	writeChaoyueBundle,
} from "../../skin/chaoyue";
import { generateChaoyueColorProbe } from "../../generate-chaoyue-color-probe";
import { keymapSchemes, withKeymaps } from "../../skin/keymaps";

const directory = rootPath("output/chaoyue-validation");
const skins: ReturnType<typeof generateChaoyueSkin>[] = [];
let bundle: ReturnType<typeof writeChaoyueBundle>;
beforeAll(() => {
	mkdirSync(directory, { recursive: true });
	for (const skin of skinCatalog)
		skins.push(
			generateChaoyueSkin(
				directory,
				skin.id,
				skin.name,
				withKeymaps(skin.keyboards),
			),
		);
	bundle = writeChaoyueBundle(directory, skins);
	// 此钩子生成九款完整主题和全部查图；共享 macOS runner 的字体栅格化较慢。
}, 300_000);

test("九款独立主题及合集均可回读，主题内不夹带方案或全局用户配置", () => {
	const archives = unzipSync(bundle.archive);
	expect(skins).toHaveLength(10);
	expect(
		Object.keys(archives)
			.filter((name) => name.endsWith(".zip"))
			.sort(),
	).toEqual(skinCatalog.map((skin) => `${skin.id}.zip`).sort());
	for (const skin of skins) {
		const files = unzipSync(archives[`${skin.id}.zip`]);
		const info = load(strFromU8(files[`${skin.id}/info.yaml`])) as {
			url: string;
		};
		expect(info.url).toBe(releaseSourceUrl());
		const theme = validateChaoyueTheme(files, skin.id);
		expect(theme).toEqual(skin.theme);
		expect(
			Object.keys(files).every(
				(file) => file.startsWith(`${skin.id}/`) && !file.includes(".."),
			),
		).toBe(true);
		expect(
			Object.keys(files)
				.filter((file) => file.endsWith(".yaml"))
				.sort(),
		).toEqual([`${skin.id}/info.yaml`, `${skin.id}/theme.yaml`]);
		for (const mode of ["light", "dark"])
			expect(files[`${skin.id}/res/demo-${mode}.png`].length).toBeGreaterThan(
				1000,
			);
	}
});

for (const variant of skinCatalog) {
	test(`${variant.name}：九宫格、九张图、返回与输入导航完整`, () => {
		const { theme, id, files } = skins.find((skin) => skin.id === variant.id)!;
		const grid = theme.preset_keyboards.keymaps.keys.slice(
			6,
			6 + keymapSchemes.length,
		);
		expect(grid.map((key) => theme.preset_keys[key.click].label)).toEqual(
			keymapSchemes.map(([, name]) => name),
		);
		for (const [index, [schema]] of keymapSchemes.entries()) {
			expect(theme.preset_keys[grid[index].click].select).toBe(
				`keymap_${schema}`,
			);
			for (const mode of ["light", "dark"])
				expect(
					theme.preset_color_schemes[mode].specified_name[grid[index].name]
						.key_back_image,
				).toBe(`res/cover_${schema}_${mode}.png`);
			const page = theme.preset_keyboards[`keymap_${schema}`];
			expect(theme.preset_keys[page.keys[6].click].select).toBe("keymaps");
			expect(theme.preset_keys[page.keys[6].swipe_up!].select).toBe("default");
			expect(files[`${id}/res/${schema}.png`]).toBeDefined();
			const images = [
				schema,
				...uppercaseDetailPages(schema).map((page) => page.image),
			];
			for (const [position, image] of images.entries()) {
				const detail = theme.preset_keyboards[`keymap_${image}`].keys[6];
				expect(theme.preset_keys[detail.click].select).toBe("keymaps");
				expect(theme.preset_keys[detail.swipe_up!].select).toBe("default");
				expect(Buffer.from(files[`${id}/res/${image}.png`])).toEqual(
					readFileSync(rootPath(`lua/snow/keymaps/${image}.png`)),
				);
				if (images.length > 1)
					expect(theme.preset_keys[detail.swipe_down!].select).toBe(
						`keymap_${images[(position + 1) % images.length]}`,
					);
			}
			if (["snow_liandao", "snow_huandao", "snow_liudao"].includes(schema)) {
				expect(Buffer.from(files[`${id}/res/${schema}_dark.png`])).toEqual(
					readFileSync(rootPath(`lua/snow/keymaps/${schema}.dark.png`)),
				);
				expect(
					theme.preset_color_schemes.dark.specified_name[page.keys[6].name]
						.key_back_image,
				).toBe(`res/${schema}_dark.png`);
			}
		}
		for (const [boardId, board] of Object.entries(theme.preset_keyboards)) {
			const tonedMain =
				boardId === "default" &&
				variant.keyboards.pinyin.keyInfos.flat().some((key) => key.keycap);
			const navigation = board.keys
				.slice(0, 6)
				.map((key) => theme.preset_keys[key.click]);
			expect(navigation.map((action) => action.label)).toEqual([
				"设置",
				"编辑",
				tonedMain ? "中/英" : "中文",
				tonedMain ? "123" : "ABC",
				"键位图",
				"收起",
			]);
		}
		// 空闲 e/v 仍发送字母，不被切页动作抢占。
		const main = theme.preset_keyboards.default;
		for (const letter of ["e", "v"])
			expect(
				main.keys.some((key) => theme.preset_keys[key.click].send === letter),
			).toBe(true);
	});
}

test("大小写、顶功标点及词长键发给 Rime；鸿蒙开关使用原生命令", () => {
	for (const { theme } of skins) {
		const actions = Object.values(theme.preset_keys);
		for (const key of [";", "/", "[", "]", "<", ">", "Shift+a"])
			expect(
				actions.some((action) => action.send === key && !action.commit),
			).toBe(true);
		expect(
			actions.some(
				(action) =>
					action.command === "rime.switches" && action.option === "ascii_mode",
			),
		).toBe(true);
		expect(
			actions.some(
				(action) =>
					action.command === "rime.switches" &&
					action.option === "traditionalization",
			),
		).toBe(true);
		expect(actions.some((action) => action.send === "F4")).toBe(true);
		expect(
			actions.some(
				(action) => action.send === "Eisu_toggle" && action.select === "number",
			),
		).toBe(true);
	}
});

test("亮暗配色独立，无刻只隐藏输入键，导航和图片保持可用", () => {
	for (const { theme, id } of skins) {
		const light = theme.preset_color_schemes.light,
			dark = theme.preset_color_schemes.dark;
		expect(light.keyboard_back_color).not.toBe(dark.keyboard_back_color);
		const isBlank = id.endsWith("_blank");
		for (const key of theme.preset_keyboards.default.keys.slice(6)) {
			expect(light.specified_name[key.name].key_text_color === 0).toBe(isBlank);
			expect(dark.specified_name[key.name].key_text_color === 0).toBe(isBlank);
		}
		expect(theme.preset_styles.light.color_schema).toBe("light");
		expect(theme.preset_styles.dark.color_schema).toBe("dark");
		expect(theme.style.hmos.keyboards).toEqual([
			"default",
			"english",
			"number",
			"symbols",
		]);
	}
});

test("两款带调主题的全部亮暗与按下键面独立随包分发，缺图时拒绝打包", () => {
	for (const schema of ["snow_huandao", "snow_liandao"]) {
		const skin = skins.find((skin) => skin.id === `${schema}35`)!;
		const keycaps = Object.keys(skin.files).filter((path) =>
			path.includes("/res/keycap_"),
		);
		expect(keycaps).toHaveLength(104);
		for (const mode of ["light", "dark"])
			for (const key of skin.theme.preset_keyboards.default.keys) {
				const send = skin.theme.preset_keys[key.click].send;
				if (!send || !/^[a-z]$/.test(send)) continue;
				const style =
					skin.theme.preset_color_schemes[mode].specified_name[key.name];
				expect(style.key_back_image).toBe(
					`res/keycap_${schema}_${send}_${mode}.png`,
				);
				expect(style.hilited_key_back_image).toBe(
					`res/keycap_${schema}_${send}_${mode}_pressed.png`,
				);
				expect(
					skin.files[`${skin.id}/${style.key_back_image}`]?.length,
				).toBeGreaterThan(100);
				expect(
					skin.files[`${skin.id}/${style.hilited_key_back_image}`]?.length,
				).toBeGreaterThan(100);
			}
		const missing = { ...skin.files };
		delete missing[keycaps[0]];
		expect(() => validateChaoyueTheme(missing, skin.id)).toThrow("keycap_");
	}
});

test("指定键样式同时绑定布局和动作名，回退配色及固顶选单均有入口", () => {
	for (const { theme } of skins) {
		expect(theme.preset_color_schemes.default).toEqual(
			theme.preset_color_schemes.light,
		);
		for (const key of theme.preset_keyboards.default.keys.slice(6)) {
			expect(theme.preset_keys[key.click].name).toBe(key.name);
			expect(
				theme.preset_color_schemes.light.specified_name[key.name],
			).toBeDefined();
		}
		const controls = theme.preset_keyboards.keymaps.keys.slice(
			6 + keymapSchemes.length,
			9 + keymapSchemes.length,
		);
		expect(controls.map((key) => theme.preset_keys[key.click].send)).toEqual([
			"F4",
			"Escape",
			"Eisu_toggle",
		]);
		const settings = theme.preset_keyboards.default.keys[0];
		expect(theme.preset_keys[settings.long_click![0]].send).toBe("F4");
	}
});

test("独立配色探针区分布局名、动作名、RGB、ARGB、PNG 与官方键名", () => {
	const probe = generateChaoyueColorProbe(join(directory, "probe"));
	const theme = validateChaoyueTheme(unzipSync(probe.archive), probe.id);
	const keys = theme.preset_keyboards.default.keys.slice(6);
	const styles = theme.preset_color_schemes.light.specified_name;
	expect(theme.preset_keys[keys[1].click].name).toBeUndefined();
	expect(styles[keys[1].name].key_back_color).toBe(0xef9a9a);
	expect(styles[keys[2].name]).toBeUndefined();
	expect(styles[theme.preset_keys[keys[2].click].name!].key_back_color).toBe(
		0xa5d6a7,
	);
	expect(styles[keys[3].name].key_back_color).toBe(0x90caf9);
	expect(styles[keys[4].name].key_back_color).toBe(0xffffcc80);
	expect(styles[keys[5].name].key_back_image).toBe("res/probe-yellow.png");
	expect(theme.preset_keys[keys[6].click].send).toBe("g");
	expect(styles.return.key_back_color).toBe(0xce93d8);
}, 30_000);

test("缺图、失效跳转、错误动作及越界按键行都拒绝进入安装包", () => {
	const skin = skins[0];
	const missing = { ...skin.files };
	delete missing[`${skin.id}/res/snow_sipin.png`];
	expect(() => validateChaoyueTheme(missing, skin.id)).toThrow(
		"snow_sipin.png",
	);
	for (const damage of [
		(theme: typeof skin.theme) => {
			theme.preset_keys.snow_home.select = "missing";
		},
		(theme: typeof skin.theme) => {
			theme.preset_keys.snow_home.send = "SWITCH_CHARSET";
		},
		(theme: typeof skin.theme) => {
			theme.preset_keyboards.default.keys[0].width = 101;
		},
		(theme: typeof skin.theme) => {
			theme.preset_color_schemes.light.specified_name[
				theme.preset_keyboards.default.keys[6].name
			].key_back_image = "res/../../private.png";
		},
	]) {
		const theme = structuredClone(skin.theme);
		damage(theme);
		expect(() =>
			validateChaoyueTheme(
				{ ...skin.files, [`${skin.id}/theme.yaml`]: strToU8(dump(theme)) },
				skin.id,
			),
		).toThrow();
	}
});
