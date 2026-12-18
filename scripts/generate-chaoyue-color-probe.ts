import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { strToU8, unzipSync, zipSync } from "fflate";
import {
	generateChaoyueSkin,
	renderChaoyuePreview,
	serializeChaoyueTheme,
	validateChaoyueTheme,
} from "./skin/chaoyue";

// 这是实验主题，单独输出，不加入正式皮肤目录或发布合集。
export function generateChaoyueColorProbe(prefix: string) {
	const skin = generateChaoyueSkin(
		prefix,
		"snow_color_probe",
		"冰雪・超越配色诊断",
		{
			pinyin: {
				colorful: false,
				label: true,
				keyInfos: [
					[..."abcdefg"].map((action, index) => ({
						action,
						label: String(index + 1),
					})),
				],
			},
		},
	);
	const keys = skin.theme.preset_keyboards.default.keys.slice(6, 13);
	skin.theme.preset_keyboards.default.height = 52;
	skin.theme.preset_keyboards.default.height_land = 40;
	const keyNames = keys.map((key) => key.name);
	delete skin.theme.preset_keys[keys[1].click].name; // 2：仅布局名。
	keys[2].name = "probe_layout_without_style"; // 3：仅动作名。
	keys[6].name = "return"; // 7：官方已有名称，仍只发送 g。
	skin.theme.preset_keys[keys[6].click].name = "return";
	for (const scheme of new Set(
		Object.values(skin.theme.preset_color_schemes),
	)) {
		scheme.keyboard_back_color = 0xe8edf4;
		scheme.key_back_color = 0xcccccc;
		scheme.key_text_color = 0x202020;
		const styles = keys.map((_, i) => ({
			...scheme.specified_name[keyNames[i]],
			key_text_color: 0x202020,
			hilited_key_text_color: 0x202020,
			key_back_color: [
				0xcccccc, 0xef9a9a, 0xa5d6a7, 0x90caf9, 0xffffcc80, 0xcccccc, 0xce93d8,
			][i],
		}));
		for (const name of keyNames) delete scheme.specified_name[name];
		for (let i = 1; i < 7; i++) {
			styles[i].hilited_key_back_color = styles[i].key_back_color;
			scheme.specified_name[i === 6 ? "return" : keyNames[i]] = styles[i];
		}
		styles[5].key_back_image = styles[5].hilited_key_back_image =
			"res/probe-yellow.png";
	}
	const png = new Resvg(
		'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#ffee58"/></svg>',
	)
		.render()
		.asPng();
	skin.files[`${skin.id}/res/probe-yellow.png`] = png;
	skin.files[`${skin.id}/theme.yaml`] = strToU8(
		serializeChaoyueTheme(skin.theme),
	);
	for (const mode of ["light", "dark"] as const)
		skin.files[`${skin.id}/res/demo-${mode}.png`] = renderChaoyuePreview(
			skin.theme,
			skin.files,
			skin.id,
			mode,
		);
	const archive = zipSync(skin.files);
	validateChaoyueTheme(unzipSync(archive), skin.id);
	for (const [name, bytes] of Object.entries(skin.files))
		writeFileSync(join(prefix, name), bytes);
	const path = join(prefix, `${skin.id}.zip`);
	writeFileSync(path, archive);
	const instructions =
		"配色诊断主题，非日用皮肤。先记录超越版本、鸿蒙版本、亮暗模式，导入并选择「冰雪・超越配色诊断」。\n第一行 1～7 的预期底色：灰、红、绿、蓝、橙、黄（PNG）、紫。点击只会向 Rime 发送 a～g，请在空白输入框观察。\n1：全局 RGB 灰；2：仅布局 name + RGB 红；3：仅动作 name + RGB 绿；4：双 name + RGB 蓝；5：双 name + ARGB 橙；6：双 name + PNG 黄；7：官方 return 名称 + RGB 紫（发送 g，不是回车）。\n全灰且键盘底色未变：先确认选择了本主题、重新部署、清理该主题编译缓存后再比较。1 灰且 2～7 全灰：指定键样式可能未被当前前端读取；2/3 差异定位 name 来源；4/5 差异定位 RGB/ARGB；6 单独黄说明图片路径有效；7 单独紫提示指定名称受限。按下态也请比较。\n生成预览只是配置示意，不能证明真机支持。把观察结果和版本号一并反馈；不用修改方案声韵映射。\n";
	writeFileSync(join(prefix, "配色诊断说明.txt"), instructions);
	return { ...skin, archive, path };
}

if (import.meta.main) {
	const prefix = resolve(process.argv[2] ?? "output/chaoyue-color-probe");
	mkdirSync(prefix, { recursive: true });
	console.log(generateChaoyueColorProbe(prefix).path);
}
