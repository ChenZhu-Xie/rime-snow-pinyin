// 鹮道的声调由色相表达，五辅由宝石色饱和度与金边表达。
// 桌面键位图与三个移动后端共用；不把五辅简单混白成粉彩色。
const huandaoToneColors = {
	light: {
		"23": { ordinary: "#d8edc2", auxiliary: "#217642" },
		"4": { ordinary: "#cedcfa", auxiliary: "#2857b8" },
		"01": { ordinary: "#f5e8bd", auxiliary: "#ac741d" },
	},
	dark: {
		"23": { ordinary: "#3c6228", auxiliary: "#49b766" },
		"4": { ordinary: "#2b4e80", auxiliary: "#588de8" },
		"01": { ordinary: "#686826", auxiliary: "#d5a237" },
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
	light: { ink: "#fff8e7", singleRoot: "#ffe7c3", doubleRoot: "#f4e3ff" },
	dark: { ink: "#071322", singleRoot: "#351608", doubleRoot: "#2b123c" },
} as const;
