import { qpkr } from "./layouts";
import type { KeyInfo } from "./types";

// 借鉴 DSH「超越·速键七列 v1.3」的四行字母、双空格和七列功能行。
// 只调整触屏位置，发送给 Rime 的物理字母及方案编码不变。
export const tonedLetterRows = {
	snow_liudao: ["qwertyp", "uioajvk", "lsdfgh;", "zxcnbm/"],
	snow_liandao: ["qwertyp", "u ioj a", "lsdfghk", "zxcvbnm"],
	snow_huandao: ["qwertyp", "u ikj o", "asdfghl", "zxcvbnm"],
} as const;

function tonedLayout(
	rows: readonly string[],
	schema: NonNullable<KeyInfo["keycap"]>,
): KeyInfo[][] {
	const downRows = ["1234567", "#\"%&*'@", "890-_=+", "()[$]{}"];
	return [
		...rows.map((row, r) =>
			[...row].map(
				(letter, c): KeyInfo =>
					letter === " "
						? {
								action: "space",
								name: `toned_space_${r}_${c}`,
								up: "*F4",
								upLabel: "选单",
							}
						: {
								action: letter,
								...(letter === ";" || letter === "/"
									? {
											up: letter === ";" ? ":" : "?",
											name: `toned_${letter === ";" ? "semicolon" : "slash"}`,
										}
									: {}),
								keycap: schema,
								label: letter.toUpperCase(),
								down: downRows[r][c],
							},
			),
		),
		structuredClone(qpkr[4]).map((key, index) =>
			index === 0 ? { ...key, up: "!numeric", upLabel: "数符" } : key,
		),
	];
}

export const liandaoToned = tonedLayout(
	tonedLetterRows.snow_liandao,
	"snow_liandao",
);
export const huandaoToned = tonedLayout(
	tonedLetterRows.snow_huandao,
	"snow_huandao",
);

export const liudaoToned = tonedLayout(
	tonedLetterRows.snow_liudao,
	"snow_liudao",
);
