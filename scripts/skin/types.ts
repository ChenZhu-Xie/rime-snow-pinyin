export interface Config {
	colorful: boolean;
	dark: boolean;
	label: boolean;
	keymapMenu?: string;
	symbol?: boolean;
	keyInfos: KeyInfo[][];
	specialCharacters?: string;
}

export interface KeyInfo {
	action: string;
	name?: string;
	label?: string;
	up?: string;
	upLabel?: string;
	down?: string;
	downLabel?: string;
	hold?: string;
	image?: string;
	keycap?: "snow_liandao" | "snow_huandao" | "snow_liudao";
	width?: string;
	stack?: KeyInfo[];
}

export type KeyboardType =
	| "pinyin"
	| "alphabetic"
	| "numeric"
	| "symbolic"
	| string;
export type KeyboardCollection = Record<KeyboardType, Omit<Config, "dark">>;
