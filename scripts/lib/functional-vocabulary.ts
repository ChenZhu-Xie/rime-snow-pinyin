// 蝉道的四个声声空桶在现有白名单与大写连字去重后无归属。限定本布局，仍须验证读音和空桶。
export const chandaoInitialPairs = new Set(["仍不", "安放", "儿女", "爱吃"]);
// 仅限原有声声辅候选池。缺少读音、形辅不合或已被更短入口占用时不强填。
export const chandaoReviewedSsb = new Map([
	["/fa", ""], // 只剩人名、地名及低频称谓。
	["/fi", "偶发"],
	["/ha", "二话没说"],
	["/na", "婀娜"],
	["rse", "热衷于"],
	["rbe", "容不下"],
	["fte", "翻天覆地"],
	["rtu", "如图所示"],
]);
export const chandaoRejectedFallbacks = new Set(
	"酷睿 阿飞 俄方 洱海 阿牛 奉天 佛堂 佛祖 仁波切 瑞斯 乳头 榕城 越南".split(
		" ",
	),
);

// 只在相应声声空桶参与竞争，释放原声辅辅位。
export const reviewedZhuPairs: Record<string, ReadonlySet<string>> = {
	snow_zhudao: new Set(["问题"]),
	snow_zhupin: new Set(["问题", "发展"]),
};

// 双拼共用的通用功能表达资格与有限偏好。

// 按实测标准四码竞争关系审阅。仅在两词仍同码时为相应的可顶三码加分。
export const reviewedCollisionFactor = 1.35;
// 「履行职责／义务／承诺」有稳定后接成分，给书面前置权重，不加日常倍率。
export function competitionFactor(schema: string, word: string) {
	// 「实践」在「时间、事件」之后。「在此」的竞争词「自从」另有声辅加一简。
	if (
		(schema === "snow_zhupin" && word === "实践") ||
		(schema === "snow_zhudao" && word === "在此")
	)
		return 1.45;
	return (
		reviewedCollisionFactor *
		(schema === "snow_liudao" && word === "履行" ? 1.6 : 1)
	);
}
export const liandaoSbbCompetition = new Map([
	["不够", "不过"],
	["不但", "不断"],
	["不管", "不敢"],
	["即使", "及时"],
	["及其", "极其"],
	["构成", "过程"],
	["无限", "无线"],
	["很大", "活动"],
	["反映", "反应"],
	["说过", "收购"],
	["让她", "让他"],
	["为她", "为他"],
	["你再", "你在"],
	["全力", "权利"],
	["何时", "核实"],
	["横向", "好像"],
	["入驻", "入住"],
	["大力", "动力"],
	["终结", "抓紧"],
]);

// 声声辅单独审阅，避免同一个词在声辅辅及二简词分配时也获得倍率。
export const liandaoSsbCompetition = new Map([
	["切记", "切忌"],
	["抢救", "强劲"],
	["一句", "依据"],
]);

// 按方案和入口类型隔离。键为标准四码受压词，值为实测的同码首选。
const reviewedSbb: Record<string, ReadonlyMap<string, string>> = {
	snow_liandao: liandaoSbbCompetition,
	snow_zhudao: new Map([
		["无限", "无线"],
		["支出", "指出"],
		["那时", "那是"],
		["初始", "出示"],
		["字幕", "字母"],
		["实施", "事实"],
		["人物", "任务"],
		["证实", "正式"],
	]),
	snow_zhupin: new Map([
		["支出", "指出"],
		["实践", "时间"],
		["指导", "知道"],
		["人士", "认识"],
		["链接", "连接"],
	]),
	snow_liudao: new Map([
		["及其", "极其"],
		["即使", "及时"],
		["不够", "不过"],
		["不但", "不断"],
		["不管", "不敢"],
		["无限", "无线"],
		["让她", "让他"],
		["履行", "旅行"],
		["反映", "反应"],
	]),
	snow_landao: new Map([
		["出自", "出资"],
		["回忆", "会议"],
		["及其", "极其"],
		["即使", "及时"],
		["有时", "优势"],
		["支出", "指出"],
	]),
	snow_lanpin: new Map([
		["即使", "及时"],
		["支出", "指出"],
	]),
	snow_jiandao: new Map([
		["及其", "极其"],
		["即使", "及时"],
		["回忆", "会议"],
		["有时", "优势"],
	]),
	snow_sanpin: new Map([
		["即使", "及时"],
		["反映", "反应"],
	]),
};
const reviewedSsb: Record<string, ReadonlyMap<string, string>> = {
	snow_zhudao: new Map([["在此", "再次"]]),
	snow_zhupin: new Map([["在此", "再次"]]),
	snow_liandao: liandaoSsbCompetition,
	snow_lanpin: new Map([["其间", "期间"]]),
	snow_hedao: new Map([["哪台", "那台"]]),
	snow_huandao: new Map([["围观", "违规"]]),
};
export function reviewedCompetition(schema: string, route: "SBB" | "SSB") {
	return (route === "SBB" ? reviewedSbb : reviewedSsb)[schema];
}

// 从生产词典收集两边的完整声韵码，保留多音词的所有读音。
export function competitionTracker(competition: ReadonlyMap<string, string>) {
	const reviewed = new Set([...competition.keys(), ...competition.values()]);
	const codes = new Map<string, Set<string>>();
	return {
		reviewed,
		add(word: string, code: string) {
			if (!reviewed.has(word) || !/^[a-z;/]{4}$/.test(code)) return;
			const bucket = codes.get(word) ?? new Set<string>();
			bucket.add(code);
			codes.set(word, bucket);
		},
		bonus() {
			const bonus = new Set<string>();
			for (const [word, rival] of competition) {
				if (
					[...(codes.get(word) ?? [])].some((code) =>
						codes.get(rival)?.has(code),
					)
				)
					bonus.add(word);
			}
			return bonus;
		},
	};
}

const existingLogicalShortcutWords = new Set(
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

// 2026-12-11 按跨场景搭配能力审阅；来源与取舍见 docs/fixed-vocabulary.md。
// 资格与偏好共用此表，禁止把可构造的数量／词组模板自动扩展为固顶资格。
export const reviewedFunctionalGroups = [
	{
		role: "承接条件",
		preference: "logical",
		words:
			"而是 与其 就算 要不 不光 不止 再说 而后 倒是 再者 宁可 宁愿 如不 万一 就会 都有 都会 还要 就像 就要 就有 还会",
	},
	{
		role: "推测立场",
		preference: "logical",
		words:
			"似乎 貌似 想必 恐怕 果然 难道 何尝 简直 竟然 居然 未免 难怪 无疑 分明 着实 恰巧 肯定 绝对 以为 不禁 莫非 终于 实在 值得 可惜 据说 赶紧 多么 难得 起码 显得 正好",
	},
	{
		role: "时序进程",
		preference: "logical",
		words:
			"刚刚 暂且 尚且 以来 此前 事先 往后 往常 迟早 早晚 即刻 不断 暂时 连续 随机",
	},
	{
		role: "否定情态",
		preference: "logical",
		words:
			"不想 不够 不知 不得 不肯 不愿 不该 不敢 不要 不用 不单 非但 即可 可供 可使 可知 堪称 属于 不到 不让 还能",
	},
	{
		role: "前置范围程度",
		preference: "logical",
		words:
			"尽量 一概 一并 若干 有些 有点 全都 某些 这个 那个 这种 那种 所有 各种 某种 一边 一面 许多 更多 整个 大幅",
	},
	{
		role: "范围指代",
		preference: "everyday",
		words:
			"唯一 无比 额外 二者 两者 前者 后者 之类 之一 以内 以外 以下 以上 至此 为止 诸如 其间 当中",
	},
] as const;

// 偏后置或名词化用法显著的逻辑词：保留通用资格与日常偏好，不占用强前置 SBB 的最高倍率。
export const posteriorOrNominalLogicalWords = new Set(
	`
结果 主要 次要 同上 同理 而已 相关 有关 对应 相反 相应 类似 直接 间接 反复 依次
一样 一致 相同 不同 同等 这里 那里 期间 当时 此时 之前 之后 以前 以后 以来 此前
`
		.trim()
		.split(/\s+/u),
);

// 纯后置范围／指代词：通常接在对象之后，在可顶屏 SBB 中不加前置倍率。
export const posteriorScopeWords = new Set(
	`
以上 以下 以内 以外 之中 之上 之下 之间 之内 之外 为止 之类 之一
前者 后者 二者 两者 其间 当中 至此 的话
`
		.trim()
		.split(/\s+/u),
);

// 超高频双向核心表达（可前可后，且前置与独立使用量均极高）：在正交位置维取得双向省键系数并叠加日常度。
export const highFreqBidirectionalWords = new Set(
	`
自己 我们 你们 他们 她们 它们 大家 别人 什么 怎么 这样 那样 这些 那些
没有 可以 已经 现在 知道 觉得 今天 明天 昨天 时候 时间 问题 方式 方法 东西 事情 地方 一起 一直 一定 一般
`
		.trim()
		.split(/\s+/u),
);

// 偏书面强前置逻辑词：在可顶路径仍享强前置位置省键系数，但不叠加跨场景日常口语倍率，
// 避免中低频书面虚词压过「今天／昨天／只能／接着／不想」等高频日常表达。
export const bookishLogicalWords = new Set(
	`
基于 故而 假若 若是 倘若 若非 抑或 况且 何况 乃至 仍旧 随之 随即 经由 以便 迄今 至多 至极
理应 应否 可否 不妨 不免 难免 尚未 还未 日益 越发 尤为 格外 极其 极为 太过 过于 大幅
无须 无需 并未 未曾 不曾 从未 得以 有助 有利 不利 便于 易于 难以 难于 取决 促使
意味 表明 推断 推论 推导 假设 设定 譬如 为何 均为 均可 均有 用于 可见 一律 足以
出于 只得 用以 以至 何必 何以 无非 正如 如同 而非 沿着 凭着 趁着 再三 索性 未能
从中 何时 而后 再者 如不 貌似 想必 何尝 未免 无疑 分明 着实 恰巧 不禁 莫非 暂且
尚且 此前 事先 往后 往常 即刻 不单 非但 即可 可供 可使 可知 堪称 一概 一并 若干
致使 以致 因而 从而 针对 遵循 借助 除去 排除 涉及 面对 直至 自此 总体 时常 一向 务必
彼此 互相 引起 产生 显得 起码 连续 随机
`
		.trim()
		.split(/\s+/u),
);

export const logicalShortcutWords = new Set([
	...existingLogicalShortcutWords,
	...reviewedFunctionalGroups
		.filter((g) => g.preference === "logical")
		.flatMap((g) => g.words.split(" ")),
]);
export const reviewedEverydayFunctionalWords = new Set(
	reviewedFunctionalGroups
		.filter((g) => g.preference === "everyday")
		.flatMap((g) => g.words.split(" ")),
);
export const functionalFixedWords = new Set([
	...existingLogicalShortcutWords,
	...reviewedFunctionalGroups.flatMap((g) => g.words.split(" ")),
]);
