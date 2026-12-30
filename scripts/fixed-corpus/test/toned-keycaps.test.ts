import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, expect, test } from "bun:test";
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import UPNG from "upng-js";
import { Resvg } from "@resvg/resvg-js";
import { rootPath } from "../../lib/paths";
import { keymapLinkColorDistance } from "../../lib/keymap-link-colors";
import { tonedDetails } from "../../lib/toned-colors";
import { unzipSync } from "fflate";
import { skinCatalog } from "../../skin/catalog";
import { makeChaoyueTheme } from "../../skin/chaoyue";
import { generateHamsterSkin, makeHamsterSkin } from "../../skin/hamster";
import { makeTrimeSkin } from "../../skin/trime";
import {
	keycapImageName,
	renderTonedKeycap,
	tonedKeyAppearance,
	tonedKeycapImages,
} from "../../skin/toned-keycaps";

// 首次渲染带韵母的键面会扫描系统字体，并缓存三套方案全部韵母的轮廓尺寸。
// 在准备阶段完成，避免第一个调用渲染器的断言承担字体初始化耗时。
beforeAll(() => {
	renderTonedKeycap({ keycap: "snow_liandao", action: "q" }, true);
}, 120_000);

function luminance(color: string) {
	const channels = color
		.slice(1)
		.match(/../g)!
		.map((channel) => {
			const value = Number.parseInt(channel, 16) / 255;
			return value <= 0.04045
				? value / 12.92
				: ((value + 0.055) / 1.055) ** 2.4;
		});
	return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

test("暗色五辅比同调普通键明亮，全部字母、声韵和字根保留可读对比", () => {
	const contrast = (foreground: string, background: string) => {
		const a = luminance(foreground),
			b = luminance(background);
		return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
	};
	for (const schema of ["snow_liandao", "snow_huandao"] as const) {
		const keys = [..."abcdefghijklmnopqrstuvwxyz"].map((key) =>
			tonedKeyAppearance(schema, key, true),
		);
		const auxiliary = keys.filter((key) => key.auxiliary.stroke);
		expect(auxiliary).toHaveLength(5);
		for (const key of auxiliary) {
			expect(luminance(key.background)).toBeGreaterThan(0.08);
			const ordinary = keys.filter(
				(other) =>
					!other.auxiliary.stroke && (!key.tones || other.tones === key.tones),
			);
			for (const other of ordinary)
				expect(luminance(key.background)).toBeGreaterThan(
					luminance(other.background),
				);
		}
		for (const key of keys) {
			const background = luminance(key.background);
			expect(background).toBeGreaterThan(0.045);
			expect(contrast(key.ink, key.background)).toBeGreaterThanOrEqual(4.5);
			for (const label of [...key.initials, ...key.finals])
				expect(
					contrast(label.color, tonedDetails.dark.plate),
				).toBeGreaterThanOrEqual(4.5);
			for (const [kind, label] of Object.entries(key.auxiliary))
				expect(
					contrast(
						label.color,
						kind === "stroke" ? tonedDetails.dark.badgeBack : key.background,
					),
				).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("三套手机暗色键帽与桌面图的主字母和迁入声母逐项同色，按下也保留链色", () => {
	for (const schema of [
		"snow_liandao",
		"snow_huandao",
		"snow_liudao",
	] as const) {
		const svg = readFileSync(
			rootPath("lua/snow/keymaps", `${schema}.dark.svg`),
			"utf8",
		);
		for (const key of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
			const group = svg.match(
				new RegExp(
					`<g data-key="${key}"[\\s\\S]*?(?=<g data-key=|<text x="24" y="535")`,
					"u",
				),
			)![0];
			const model = tonedKeyAppearance(schema, key, true);
			const ink = group.match(
				/<text\b[^>]*fill="(#[0-9a-f]{6})"[^>]*data-key-label="true"/u,
			)![1];
			expect(model.ink).toBe(ink);
			for (const label of model.initials) {
				expect(group).toContain(`fill="${label.color}">${label.text}</text>`);
				for (const pressed of [false, true])
					expect(
						renderTonedKeycap({ keycap: schema, action: key }, true, pressed),
					).toContain(`fill="${label.color}"`);
			}
		}
	}
});

test("暗色韵组颜色保持明显色度与组间差异，宝石色五辅上的韵色也不变", () => {
	for (const schema of ["snow_liandao", "snow_huandao"] as const) {
		const colors = new Map<string, string>();
		for (const key of "abcdefghijklmnopqrstuvwxyz") {
			const model = tonedKeyAppearance(schema, key, true);
			for (const label of model.finals) {
				const channels = label.color
					.slice(1)
					.match(/../g)!
					.map((value) => Number.parseInt(value, 16));
				expect(Math.max(...channels) - Math.min(...channels)).toBeGreaterThan(
					25,
				);
				if (colors.has(label.text))
					expect(label.color).toBe(colors.get(label.text)!);
				colors.set(label.text, label.color);
			}
			if (model.finals.length)
				expect(
					renderTonedKeycap({ keycap: schema, action: key }, true),
				).toContain('data-kind="final-backdrop"');
		}
		for (const a of colors.values())
			for (const b of colors.values()) {
				if (a === b) continue;
				const channels = (color: string) =>
					color
						.slice(1)
						.match(/../g)!
						.map((value) => Number.parseInt(value, 16));
				const other = channels(b);
				expect(
					Math.hypot(
						...channels(a).map((value, index) => value - other[index]),
					),
				).toBeGreaterThan(15);
			}
	}
});

test("鹮道明暗均以宝石色与金边识别五辅，蓝绿有足够的色相距离", () => {
	const saturation = (color: string) => {
		const channels = color
			.slice(1)
			.match(/../g)!
			.map((value) => Number.parseInt(value, 16) / 255);
		return (
			(Math.max(...channels) - Math.min(...channels)) / Math.max(...channels)
		);
	};
	for (const dark of [false, true]) {
		const blue = tonedKeyAppearance("snow_huandao", "a", dark);
		const green = tonedKeyAppearance("snow_huandao", "i", dark);
		const plainBlue = tonedKeyAppearance("snow_huandao", "s", dark);
		const plainGreen = tonedKeyAppearance("snow_huandao", "q", dark);
		expect(
			keymapLinkColorDistance(blue.background, green.background),
		).toBeGreaterThan(0.075);
		expect(
			keymapLinkColorDistance(plainBlue.background, plainGreen.background),
		).toBeGreaterThan(0.04);
		for (const key of ["a", "e", "i", "o", "u"]) {
			const model = tonedKeyAppearance("snow_huandao", key, dark);
			const ordinary = model.tones === "4" ? plainBlue : plainGreen;
			expect(saturation(model.background)).toBeGreaterThan(0.15);
			expect(saturation(model.background)).toBeLessThan(0.55);
			expect(
				keymapLinkColorDistance(model.background, ordinary.background),
			).toBeGreaterThan(0.045);
			expect(model.border).toBe(tonedDetails[dark ? "dark" : "light"].border);
			const bg = luminance(model.background);
			for (const label of [
				model.ink,
				model.auxiliary["single-root"]!.color,
				model.auxiliary["double-root"]!.color,
			]) {
				// 避免重新退回亮色近白字、暗色近黑字。
				expect(luminance(label)).toBeGreaterThan(0.03);
				expect(luminance(label)).toBeLessThan(0.82);
				const fg = luminance(label);
				expect(
					(Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05),
				).toBeGreaterThanOrEqual(4.5);
			}
		}
	}
});

test("三套带调方案明暗韵母衬底逐行贴合实际字宽", () => {
	const widths = new Map<string, number>();
	for (const schema of ["snow_liandao", "snow_huandao", "snow_liudao"] as const)
		for (const dark of [false, true])
			for (const key of schema === "snow_liudao"
				? "abcdefghijklmnopqrstuvwxyz;/"
				: "abcdefghijklmnopqrstuvwxyz") {
				const model = tonedKeyAppearance(schema, key, dark);
				const svg = renderTonedKeycap({ keycap: schema, action: key }, dark);
				const boxes = [
					...svg.matchAll(/<rect\b[^>]*data-kind="final-backdrop"[^>]*>/gu),
				].map(([tag]) => {
					expect(tag).toContain(
						`fill="${tonedDetails[dark ? "dark" : "light"].plate}"`,
					);
					expect(tag).not.toContain("stroke=");
					return {
						x: Number(tag.match(/\bx="([^"]+)"/u)![1]),
						y: Number(tag.match(/\by="([^"]+)"/u)![1]),
						width: Number(tag.match(/\bwidth="([^"]+)"/u)![1]),
						height: Number(tag.match(/\bheight="([^"]+)"/u)![1]),
					};
				});
				expect(boxes).toHaveLength(model.finals.length);
				for (const [index, box] of boxes.entries()) {
					expect(box.x).toBeGreaterThanOrEqual(2);
					expect(box.x + box.width).toBeLessThanOrEqual(138);
					expect(Math.abs(box.x + box.width / 2 - 70)).toBeLessThan(2);
					if (index > 0)
						expect(box.y).toBeGreaterThanOrEqual(
							boxes[index - 1].y + boxes[index - 1].height,
						);
					if (model.finals.length === 1 && schema === "snow_huandao")
						widths.set(model.finals[index].text, box.width);
				}
			}
	const narrow = widths.get("i")!,
		rounded = widths.get("u")!,
		long = widths.get("a/er/ong")!;
	// i 与 u 都是一个字母，轮廓测量也必须体现实际宽度差。
	expect(narrow).toBeLessThan(rounded);
	expect(rounded).toBeLessThan(widths.get("an")!);
	expect(widths.get("an")!).toBeLessThan(long);
	expect(narrow).toBeLessThan(20);
});

test("五辅大字根统一位于左上角，小字根逐项换行且避开中央主字母", () => {
	for (const schema of ["snow_liandao", "snow_huandao"] as const)
		for (const key of "abcdefghijklmnopqrstuvwxyz") {
			const model = tonedKeyAppearance(schema, key);
			if (!model.auxiliary.stroke) continue;
			for (const dark of [false, true]) {
				const svg = renderTonedKeycap({ keycap: schema, action: key }, dark);
				const single = svg.match(
					/<text\b[^>]*data-kind="single-root"[^>]*>([^<]+)<\/text>/u,
				)!;
				expect(single[0]).toMatch(/x="8" y="26"/u);
				expect(single[1]).toBe(model.auxiliary["single-root"]!.text);
				const doubles = [
					...svg.matchAll(
						/<text\b[^>]*data-kind="double-root"[^>]*>([^<]+)<\/text>/gu,
					),
				];
				expect(doubles.map((match) => match[1])).toEqual(
					model.auxiliary["double-root"]!.text.split(/\s*·\s*/u),
				);
				for (const [index, match] of doubles.entries()) {
					expect(match[0]).toContain(`x="8" y="${39 + index * 11}"`);
					const width = [...match[1]].reduce(
						(sum, character) =>
							sum + (/[\u2e80-\u9fff]/u.test(character) ? 10 : 6),
						0,
					);
					expect(8 + width).toBeLessThanOrEqual(52);
				}
			}
		}
});

test("三前端绑定各自方案的亮暗与按下键面，主字母仍为原生标签", () => {
	for (const schema of ["snow_huandao", "snow_liandao"] as const) {
		const configs = skinCatalog.find(
			(skin) => skin.id === `${schema}35`,
		)!.keyboards;
		const key = configs.pinyin.keyInfos
			.flat()
			.find((key) => key.action === "i")!;
		const trime = makeTrimeSkin("test", configs);
		const android = trime.preset_keyboards.pinyin.keys.find(
			(key) => trime.preset_keys[key.click].send === "i",
		)!;
		expect(
			(android as unknown as { key_text_size: number }).key_text_size,
		).toBe(15);
		expect(trime.preset_color_schemes.default[android.key_back_color]).toBe(
			`${keycapImageName(key, false)}.png`,
		);
		expect(trime.preset_color_schemes.dark[android.key_back_color]).toBe(
			`${keycapImageName(key, true)}.png`,
		);
		expect(
			trime.preset_color_schemes.dark[android.hilited_key_back_color],
		).toBe(`${keycapImageName(key, true, true)}.png`);
		expect(android.key_text_color).not.toBe("#00000000");
		const hamster = makeHamsterSkin({ ...configs.pinyin, dark: false });
		const cell = hamster.i as {
			foregroundStyle: string[];
			uppercasedStateForegroundStyle: string[];
		};
		expect(cell.foregroundStyle).toContain("iKeycap");
		expect(cell.foregroundStyle).toEqual(["iKeycap", "iLabel"]);
		expect(cell.uppercasedStateForegroundStyle).toEqual(["iKeycap", "iShift"]);
		expect(cell.uppercasedStateForegroundStyle).toContain("iKeycap");
		expect(hamster.iLabel).toMatchObject({
			buttonStyleType: "text",
			text: "I",
			fontSize: 15,
		});
		expect(hamster.iKeycap).toMatchObject({
			normalImage: { file: keycapImageName(key, false) },
			highlightImage: { file: keycapImageName(key, false, true) },
		});
		const chaoyue = makeChaoyueTheme(configs);
		const hongmeng = chaoyue.preset_keyboards.default.keys.find(
			(key) => chaoyue.preset_keys[key.click].send === "i",
		)!;
		expect(
			chaoyue.preset_color_schemes.dark.specified_name[hongmeng.name],
		).toMatchObject({
			key_back_image: `res/${keycapImageName(key, true)}.png`,
			hilited_key_back_image: `res/${keycapImageName(key, true, true)}.png`,
		});
		expect(
			chaoyue.preset_color_schemes.dark.specified_name[hongmeng.name]
				.key_text_color,
		).not.toBe(0);
	}
});

test("两套全部冻结韵组逐键保留，同韵跨调同色，声调不随手机位置改变", () => {
	const rhymeColors = [
		"#a84944",
		"#78602a",
		"#556d9b",
		"#825699",
		"#397f69",
		"#ad632d",
		"#438098",
		"#a54f7a",
		"#778132",
		"#6853a0",
	];
	for (const [schema, file] of [
		["snow_huandao", "snow-huandao-mapping.json"],
		["snow_liandao", "snow-jiandao-toned-mapping.json"],
	] as const) {
		const mapping = JSON.parse(readFileSync(rootPath("config", file), "utf8"));
		const expectedByKey = new Map<string, string[]>();
		for (const [index, group] of mapping.rhymeGroups.entries()) {
			const label =
				schema === "snow_liandao"
					? group.label.replaceAll("v", "ü")
					: group.roots
							.map(
								(root: string) =>
									({ ng: "ing", n: "in/ün", v: "ü" })[root] ?? root,
							)
							.join("/");
			for (const key of Object.values(group.keys) as string[]) {
				const expected = expectedByKey.get(key) ?? [];
				expected.push(label);
				expectedByKey.set(key, expected);
				const model = tonedKeyAppearance(schema, key);
				expect(model.finals.find((item) => item.text === label)?.color).toBe(
					rhymeColors[index],
				);
				// 暗色仍保持同韵的跨键关系。
				const dark = tonedKeyAppearance(schema, key, true);
				const first = tonedKeyAppearance(
					schema,
					(Object.values(group.keys) as string[])[0],
					true,
				);
				expect(dark.finals.find((item) => item.text === label)?.color).toBe(
					first.finals.find((item) => item.text === label)?.color,
				);
			}
		}
		for (const key of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
			expect(
				tonedKeyAppearance(schema, key).finals.map((item) => item.text),
			).toEqual(expectedByKey.get(key) ?? []);
		for (const [syllable, code] of Object.entries(
			mapping.referenceTonedCodes,
		) as [string, string][]) {
			const tone = syllable.endsWith("5") ? "0" : syllable.slice(-1);
			expect(tonedKeyAppearance(schema, code[1]).tones).toContain(tone);
		}
	}
});

test("声母位移的源键与目标注释继承桌面同色，辅键不冒充声调键", () => {
	expect(tonedKeyAppearance("snow_liandao", "K").ink).toBe("#00acc1");
	expect(tonedKeyAppearance("snow_liandao", "S").initials).toEqual([
		{ text: "k", color: "#00acc1" },
	]);
	expect(tonedKeyAppearance("snow_liandao", "R").initials).toEqual([
		{ text: "p", color: "#e64a19" },
	]);
	expect(tonedKeyAppearance("snow_huandao", "P").initials).toEqual([
		{ text: "k", color: "#00acc1" },
	]);
	expect(tonedKeyAppearance("snow_liandao", "V").tones).toBeUndefined();
	expect(() => tonedKeyAppearance("snow_liandao", "/")).toThrow("无效的带调键");
	for (const [schema, source, target, initial] of [
		["snow_liandao", "K", "S", "k"],
		["snow_liandao", "P", "R", "p"],
		["snow_huandao", "K", "P", "k"],
		["snow_huandao", "S", "C", "s"],
	] as const) {
		const model = tonedKeyAppearance(schema, target, true);
		expect(tonedKeyAppearance(schema, source, true).ink).toBe(
			model.initials.find((label) => label.text === initial)!.color,
		);
	}
});

test("生成环境必须实际画出中文字根，不能把不同汉字固化成同一缺字框", () => {
	const svg = renderTonedKeycap({ action: "i", keycap: "snow_huandao" });
	const other = svg.replace(">人<", ">字<");
	expect(other).not.toBe(svg);
	const original = new Resvg(svg).render().pixels;
	const changed = new Resvg(other).render().pixels;
	expect(Buffer.from(original).equals(Buffer.from(changed))).toBe(false);
}, 30_000);

test("图集切片保持键位对应、亮暗及按下反馈，PNG 中央保留给原生字母", () => {
	const config = skinCatalog.find((skin) => skin.id === "snow_huandao35")!
		.keyboards.pinyin;
	const images = tonedKeycapImages(config, false);
	expect(Object.keys(images)).toHaveLength(52);
	for (const [letter, expected] of [
		["q", [223, 232, 210, 255]],
		["a", [152, 174, 208, 255]],
		["z", [238, 227, 199, 255]],
	] as const) {
		const key = config.keyInfos.flat().find((key) => key.action === letter)!;
		const png = images[keycapImageName(key, false)];
		const decoded = UPNG.decode(
			png.buffer.slice(
				png.byteOffset,
				png.byteOffset + png.byteLength,
			) as ArrayBuffer,
		);
		expect([decoded.width, decoded.height]).toEqual([280, 280]);
		const rgba = new Uint8Array(UPNG.toRGBA8(decoded)[0]);
		const center = (140 * 280 + 140) * 4;
		expect([...rgba.subarray(center, center + 4)]).toEqual([...expected]);
		expect(images[keycapImageName(key, false, true)].equals(png)).toBe(false);
	}
}, 30_000);

test("兼韵键逐项着色，形辅保留笔画与两级字根，不能把调区当作韵组", () => {
	const key = { action: "i", keycap: "snow_huandao" as const };
	expect(tonedKeyAppearance("snow_huandao", "I")).toMatchObject({
		background: "#8db6a0",
		tones: "23",
		finals: [{ text: "en/ing/o/ü", color: "#a54f7a" }],
		auxiliary: {
			stroke: { text: "竖 丨" },
			"single-root": { text: "人" },
			"double-root": { text: "艹 ii · 手 iu · 金 io" },
		},
	});
	expect(tonedKeyAppearance("snow_liandao", "V")).toMatchObject({
		background: "#d8cce3",
		finals: [],
		auxiliary: {
			stroke: { text: "横 一" },
			"single-root": { text: "木" },
			"double-root": { text: "土/士 vo" },
		},
	});
	const h = tonedKeyAppearance("snow_huandao", "H");
	expect(h.finals.map((item) => item.text)).toEqual(["u", "ai/in/ün"]);
	expect(new Set(h.finals.map((item) => item.color)).size).toBe(2);
	const svg = renderTonedKeycap(key);
	expect(svg).toContain('data-kind="double-root"');
	expect(svg).toContain('fill="#a54f7a"');
	for (const entry of ["艹 ii", "手 iu", "金 io"])
		expect(svg).toContain(`>${entry}</text>`);
	expect(renderTonedKeycap(key, true)).not.toBe(svg);
	expect(renderTonedKeycap(key, false, true)).not.toBe(svg);
});

test("带调皮肤以实际声调而非手机列号分配底色", () => {
	for (const [schema, keys] of [
		["snow_huandao", "qaz"],
		["snow_liandao", "swx"],
	] as const) {
		const config = skinCatalog.find(
			(skin) => skin.id === `${schema}35`,
		)!.keyboards;
		const theme = makeChaoyueTheme(config);
		const colors = [...keys].map((letter) => {
			const key = theme.preset_keyboards.default.keys.find(
				(key) => theme.preset_keys[key.click].send === letter,
			)!;
			return theme.preset_color_schemes.light.specified_name[key.name]
				.key_back_color;
		});
		expect(colors).toEqual([
			0xffdfe8d2,
			schema === "snow_huandao" ? 0xff98aed0 : 0xffd9e0f0,
			0xffeee3c7,
		]);
	}
});

test("元书无需系统 zip 即可打包完整 Unicode 根目录，中文和间隔点不变成转义文件名", () => {
	const directory = rootPath("output/hamster-package-validation");
	const name = "带调皮肤・中文路径";
	const result = spawnSync(
		process.execPath,
		[
			"-e",
			'import { generateHamsterSkin } from "./scripts/skin/hamster"; generateHamsterSkin(process.argv[1], process.argv[2], {pinyin:{colorful:false,label:true,keyInfos:[[{action:"q"}]]}});',
			directory,
			name,
		],
		{
			cwd: rootPath(),
			env: { ...process.env, PATH: "", Path: "" },
			encoding: "utf8",
			windowsHide: true,
		},
	);
	expect(result.status).toBe(0);
	const files = unzipSync(readFileSync(`${directory}/${name}.cskin`));
	expect(files[`${name}/config.yaml`]).toBeDefined();
	expect(Object.keys(files).every((file) => file.startsWith(`${name}/`))).toBe(
		true,
	);
}, 30_000);

test("元书重复生成移除旧包退出的页面，保留用户新增和修改的文件", () => {
	const directory = mkdtempSync(join(tmpdir(), "snow-hamster-"));
	try {
		const name = "元书・升级";
		const pinyin = {
			colorful: false,
			label: true,
			keyInfos: [[{ action: "q" }]],
		};
		generateHamsterSkin(directory, name, { pinyin, obsolete: pinyin });
		const light = join(directory, name, "light", "obsolete.yaml");
		const dark = join(directory, name, "dark", "obsolete.yaml");
		const custom = join(directory, name, "my.txt");
		expect(existsSync(light)).toBe(true);
		writeFileSync(dark, "edited");
		writeFileSync(custom, "mine");
		generateHamsterSkin(directory, name, { pinyin });
		expect(existsSync(light)).toBe(false);
		expect(readFileSync(dark, "utf8")).toBe("edited");
		expect(readFileSync(custom, "utf8")).toBe("mine");
		const files = unzipSync(readFileSync(join(directory, name + ".cskin")));
		expect(
			Object.keys(files).some(
				(key) => key.endsWith("obsolete.yaml") || key.endsWith("my.txt"),
			),
		).toBe(false);
	} finally {
		rmSync(directory, { force: true, recursive: true });
	}
}, 30000);
