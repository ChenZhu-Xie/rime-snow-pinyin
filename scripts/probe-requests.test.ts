import { expect, test } from "bun:test";
import { probeRequestCodes } from "./lib/probe-requests";
test("原始与确认请求独立保留，组合键不拆成花括号前缀", () => {
	const input = ["b[", "b[ ", "b[{Control+j} ", "b["];
	expect(probeRequestCodes(input, true)).toEqual(input.slice(0, 3));
});
test("默认诊断继续采集逐级前缀，不改变既有调用", () => {
	expect(probeRequestCodes(["ba", "bb"], false)).toEqual(["b", "ba", "bb"]);
});
