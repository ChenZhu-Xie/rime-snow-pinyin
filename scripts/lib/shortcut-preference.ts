import { preferredEverydayWords } from "../固顶选优策略";

// Explicit, reviewable vocabulary preference; no substring-based POS guessing.
// Weights are system dictionary weights, not measured usage probabilities.
export const logicalShortcutWords = new Set(
	`
如果 假如 假若 倘若 若是 要是 只要 只有 除非 即使 即便 哪怕 无论 不论 不管
因为 由于 因此 所以 因而 从而 于是 以致 致使 使得 为此 故而
虽然 尽管 但是 然而 不过 可是 反而 反倒 却又 即便 仍然 依然 仍旧 还是
而且 并且 况且 何况 以及 及其 同时 此外 另外 乃至 甚至 尤其 特别
或者 或是 还是 要么 抑或 否则 不然
首先 其次 然后 接着 最后 最终 起初 随后 此后 之前 之后 以前 以后 期间 当时 此时
对于 关于 至于 相对 相比 比起 根据 依据 按照 依照 遵循 通过 经过 经由 借助 利用
随着 随之 随即 除了 除去 包括 包含 排除 涉及 针对 面对 为了 以便 以免 免得
直到 直至 自从 从此 自此 至今 迄今 至少 至多 至极
总之 总体 总共 总是 总算 一般 通常 往往 经常 时常 常常 偶尔 有时 一向 一直 一旦
其实 实际 当然 确实 的确 毕竟 究竟 到底 原来 本来 原本 本就 根本
显然 明显 必然 必定 一定 必须 必要 务必 应当 应该 理应 应否 是否 能否 可否
可能 也许 或许 大概 大约 大致 大体 几乎 差点 差些 未必 不必 不妨 不免 难免
已经 正在 现在 即将 将要 尚未 还未 不再 再次 重新 继续 持续 逐渐 渐渐 逐步 日益 越发
更加 更为 相当 比较 稍微 略微 尤为 格外 十分 非常 极其 极为 太过 过于 足够
完全 全部 一切 一共 任何 各自 分别 彼此 互相 共同 一起 同样 同等 不同 相同 一致
不仅 不但 不能 不会 不可 无法 无须 无需 没有 并非 并不 并未 未曾 不曾 从未
能够 可以 得以 有助 有利 不利 便于 易于 难以 难于 取决 导致 引起 产生 造成 促使
意味 表明 说明 证明 解释 推断 推论 推导 假设 设定 考虑 注意 认为 觉得 判断 比如 例如
譬如 所谓 如此 这样 那样 怎么 怎样 如何 为何 哪些 这些 那些 什么 这里 那里
有关 相关 对应 等于 大于 小于 等价 相反 反之 相应 类似 反复 直接 间接 主要 次要
依次 同理 同上 结果
既然 那么 反正 就是 只是 那就 好像 也是 更是 均为 均可 均有
作为 用于 基于 随时 早已 不如 可见 只好 一律 足以 出于 只得 用以 从来 以至 何必 何以 无非
不然的话 具体地说 之所以 如果说 无论如何 与此同时 总而言之 总的来说 换句话说 也就是说 说到底 说起来 归根结底 除此之外 不仅如此 从此以后 从今以后 要不然 要不是 只不过 不见得 不得不 不至于 以至于 这样的话 那样的话
曾经 还有 只能 如今 而已 始终 正如 如同 而非 幸好 恰好 沿着 凭着 趁着 若非 再三 索性 未能 早就 从中 何时
`
		.trim()
		.split(/\s+/u)
		.filter((word) => [...word].length >= 2 && [...word].length <= 4),
);

export const everydayShortcutWords = new Set([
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
	..."得着到起里过等跟像凭趁连",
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
