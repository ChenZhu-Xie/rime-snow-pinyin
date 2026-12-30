/** 输入中的 Shift 符号与可跨平台使用的索引文件名分开。 */
export const connectorUpper = (key: string) =>
	key.toUpperCase().replaceAll(";", ":").replaceAll("/", "?");
export const connectorFileKey = (key: string) =>
	key === ";" ? "semicolon" : key === "/" ? "slash" : key;
