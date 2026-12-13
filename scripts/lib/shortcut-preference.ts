import { preferredEverydayWords } from "../固顶选优策略";

// Explicit, reviewable vocabulary preference; no substring-based POS guessing.
// Weights are system dictionary weights, not measured usage probabilities.
import {
	logicalShortcutWords,
	reviewedEverydayFunctionalWords,
} from "./functional-vocabulary";
export { logicalShortcutWords } from "./functional-vocabulary";

const baseEverydayShortcutWords = new Set([
	...preferredEverydayWords,
	...`特殊 本质 反例 条件 前提 结论 原因 关系 方式 方法 程度 范围 意义 作用`.split(
		/\s+/u,
	),
	...`知道 明白 理解 了解 记得 忘记 感觉 希望 需要 想要 愿意 打算 准备 开始 结束 完成
 发现 看到 听到 找到 找出 看看 试试 试用 使用 测试 检查 确认 修改 调整 更改 增加 减少
 保留 删除 输入 输出 显示 选择 取消 返回 恢复 保存 帮忙 帮助 解决 处理 问题 答案
 时间 时候 今天 明天 昨天 目前 刚才 现在 一会 一下 一点 一些 一种 一个 两个 每个
 事情 东西 地方 大家 别人 自己 我们 你们 他们 觉得 不错 不好 很好 好像 好些 稍等
 请问 谢谢 抱歉 没事 不行 不对 没错 行吗 好吗 好吧 对吧 是吗 行了 好了`
		.trim()
		.split(/\s+/u),
]);

export const everydayShortcutWords = new Set([
	...baseEverydayShortcutWords,
	...reviewedEverydayFunctionalWords,
]);

export function shortcutPreference(
	word: string,
): "logical" | "everyday" | "other" {
	return logicalShortcutWords.has(word)
		? "logical"
		: everydayShortcutWords.has(word)
			? "everyday"
			: "other";
}

// Frequency first: useful expressions receive at most a twofold preference.
// Very rare preferred terms receive no boost, preventing low-frequency slot filling.
// 一简直接比较上游字音权重，不调用此函数；单字功能倍率仅用于其他简字路径。
export function shortcutScore(word: string, weight: number): number {
	if (weight < functionalFrequencyFloor) return weight;
	const category = shortcutPreference(word);
	if (word.length === 1) return weight * (logicalCharacters.has(word) ? 2 : 1);
	return (
		weight * (category === "logical" ? 2 : category === "everyday" ? 1.25 : 1)
	);
}

// Classification for audit only; never use this as a hard ordering tier.
export const functionalFrequencyFloor = 10_000;
export const logicalCharacters = new Set([
	..."而且并或若如因故则但却仍乃及与于以由从向对为把被按据至自当虽即既只仅就才更最很太甚亦也又再还都全各每任无未非莫别勿能可须应该将会曾已正尚犹总常往渐越愈必竟便遂让使所之其此彼何怎哪谁几多少这那不前后内外上下中除随经沿靠离比替给用",
	..."得着到起里过等跟像凭趁连和第",
]);
export function functionalTier(word: string, weight: number): number {
	return weight >= functionalFrequencyFloor &&
		(word.length === 1
			? logicalCharacters.has(word)
			: logicalShortcutWords.has(word))
		? 1
		: 0;
}
export function compareFunctional(
	a: { word: string; weight: number },
	b: { word: string; weight: number },
): number {
	return (
		shortcutScore(b.word, b.weight) - shortcutScore(a.word, a.weight) ||
		b.weight - a.weight ||
		(a.word < b.word ? -1 : a.word > b.word ? 1 : 0)
	);
}
