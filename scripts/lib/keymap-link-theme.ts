import {
	buildKeymapLinkState,
	KEYMAP_LINK_COLOR_CONTRACT,
	resolveKeymapLinkColors,
	validateKeymapLinkContrast,
	type KeymapLinkColorContract,
} from "./keymap-link-colors";
import { huandaoToneFill } from "./toned-colors";

function luminance(channels: number[]) {
	const linear = channels.map((value) => {
		const encoded = value / 255;
		return encoded <= 0.04045
			? encoded / 12.92
			: ((encoded + 0.055) / 1.055) ** 2.4;
	});
	return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

const rgb = (color: string) =>
	color
		.slice(1)
		.match(/../gu)!
		.map((channel) => Number.parseInt(channel, 16));
const minimumLuminance =
	(Math.max(
		...["23", "4", "01"].map((tones) =>
			luminance(rgb(huandaoToneFill(tones, true, false))),
		),
	) +
		0.05) *
		4.5 -
	0.05;

// 先提高明度且保持 RGB 比例，再只补足可读性需要的白色；避免统一掺灰冲淡链色。
function darkLinkInk(color: string) {
	const channels = rgb(color);
	const scale = 255 / Math.max(...channels);
	const vivid = channels.map((channel) => channel * scale);
	const needsWhite = luminance(vivid) < minimumLuminance;
	const start = needsWhite ? vivid : channels;
	const end = needsWhite ? [255, 255, 255] : vivid;
	const at = (ratio: number) =>
		start.map((channel, index) =>
			Math.min(255, Math.ceil(channel + (end[index] - channel) * ratio)),
		);
	let lower = 0;
	let upper = 1;
	if (luminance(at(0)) < minimumLuminance) {
		for (let step = 0; step < 16; step++) {
			const middle = (lower + upper) / 2;
			if (luminance(at(middle)) >= minimumLuminance) upper = middle;
			else lower = middle;
		}
	} else upper = 0;
	return `#${at(upper)
		.map((channel) => channel.toString(16).padStart(2, "0"))
		.join("")}`;
}

const base = KEYMAP_LINK_COLOR_CONTRACT;
const darkContract: KeymapLinkColorContract = {
	...base,
	defaultKeycapInk: "#e1ebe5",
	defaultInitialInk: "#e1ebe5",
	defaultZeroInitialInk: "#e1ebe5",
	initialLinkInk: Object.fromEntries(
		Object.entries(base.initialLinkInk).map(([initial, ink]) => [
			initial,
			darkLinkInk(ink),
		]),
	),
	ordinaryCandidates: base.ordinaryCandidates.map(darkLinkInk),
	zeroLinkStyle: {
		W: { ...base.zeroLinkStyle.W, ink: darkLinkInk(base.zeroLinkStyle.W.ink) },
		Y: { ...base.zeroLinkStyle.Y, ink: darkLinkInk(base.zeroLinkStyle.Y.ink) },
	},
	zeroCandidates: base.zeroCandidates.map((style) => ({
		...style,
		ink: darkLinkInk(style.ink),
	})),
};

// 配色与候选池只做本仓库的暗色渲染适配，色差求解和验证仍调用冻结的共享核心。
export function resolveDarkMappingLinkColors(
	initialMap: Record<string, string>,
) {
	const state = buildKeymapLinkState(initialMap);
	const colors = resolveKeymapLinkColors(state, darkContract);
	validateKeymapLinkContrast(state, colors);
	return { state, colors };
}
