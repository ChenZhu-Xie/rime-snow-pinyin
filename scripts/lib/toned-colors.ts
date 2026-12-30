// 低饱和的油画底色与柔和有色文字；蓝绿保持独立色相，五辅另用金边。
const huandaoToneColors = {
	light: {
		"23": { ordinary: "#dfe8d2", auxiliary: "#8db6a0" },
		"4": { ordinary: "#d9e0f0", auxiliary: "#98aed0" },
		"01": { ordinary: "#eee3c7", auxiliary: "#c5ad78" },
	},
	dark: {
		"23": { ordinary: "#334b35", auxiliary: "#365c50" },
		"4": { ordinary: "#34415d", auxiliary: "#3d5478" },
		"01": { ordinary: "#49432f", auxiliary: "#6a5735" },
	},
} as const;

export function huandaoToneFill(
	tones: string,
	dark: boolean,
	auxiliary: boolean,
) {
	const region = (["23", "4", "01"] as const).find(
		(group) =>
			tones.length > 0 && [...tones].every((tone) => group.includes(tone)),
	);
	if (!region) throw new Error(`未知的鹮道声调色区：${tones}`);
	return huandaoToneColors[dark ? "dark" : "light"][region][
		auxiliary ? "auxiliary" : "ordinary"
	];
}

export const huandaoAuxiliaryInk = {
	light: { ink: "#304139", singleRoot: "#513725", doubleRoot: "#4e355d" },
	dark: { ink: "#c1d6ce", singleRoot: "#e6c9a5", doubleRoot: "#dac8e3" },
} as const;

export function liandaoToneFill(tones: string | undefined, dark: boolean) {
	return tones
		? huandaoToneFill(tones, dark, false)
		: dark
			? "#5e506e"
			: "#d8cce3";
}

export const tonedDetails = {
	light: {
		border: "#a88c62",
		badgeBack: "#dde9e0",
		badgeInk: "#426b59",
		hint: "#5c6963",
		plate: "#f3eee4",
	},
	dark: {
		border: "#bca77d",
		badgeBack: "#2b4039",
		badgeInk: "#b6d0bd",
		hint: "#b7c4c3",
		plate: "#252d32",
	},
} as const;

export const hasTonedDiagram = (image: string) =>
	["snow_liandao", "snow_huandao", "snow_chandao", "snow_liudao"].includes(
		image,
	);
