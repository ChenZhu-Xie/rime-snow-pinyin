/** 逐个词码解码。旧版 ?A 表示 Shift+A，词尾的 ? 则是实际的 Shift+/。 */
export function replayKeys(code: string): string {
	return physicalReplayKeys(code.replace(/\?(?=[A-Z])/gu, ""));
}

/** 当前编码中的问号始终表示 Shift 加斜线。 */
export function physicalReplayKeys(code: string): string {
	return code
		.replace(/⇧/gu, "")
		.replace(/\{PageDown\}/gu, "\uff56")
		.replace(/\{PageUp\}/gu, "\uff55")
		.replace(/\[Space\]/gu, " ")
		.replace(/\[([0-9])\]/gu, "$1")
		.replaceAll("_", " ");
}
