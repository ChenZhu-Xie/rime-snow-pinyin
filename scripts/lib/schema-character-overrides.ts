// 各双拼方案经人工审阅并基于多领域语料验证的单字分工与差异化偏好。
// 一简、声辅锁定均满足各方案真实声母与首形／声调映射；二简差异化只使用同桶软过滤升降级，
// 绝不硬编码空桶或破坏唯一归属。

// 双口径 Windows DLL 复核：仅在对应字音和形辅仍映射到审阅码时补位。
// 前五字的原首选另有规范入口 dt、gr、ls、bz、qy。「门」改用声辅 mo 后，mko 给「摩」。
export const liandaoReviewedThirds = new Map([
	["堆", "dzv"],
	["甘", "gnv"],
	["莱", "lhi"],
	["辈", "bqi"],
	["谦", "qno"],
	["摩", "mko"],
]);

// 已核对另一个读音的首选。仅释放指定的长码，不把原字挪到同音以外的码位。
export const reviewedThirdReleases: Readonly<
	Record<
		string,
		readonly {
			code: string;
			original: string;
			alternative: string;
			alternativeReading: string;
			replacement: string;
			reading: string;
		}[]
	>
> = {
	snow_liudao: [
		{
			code: "dwo",
			original: "度",
			alternative: "dko",
			alternativeReading: "duo2",
			replacement: "道",
			reading: "dao4",
		},
	],
};

// 同桶原首选已有其他规范入口。只在常规分配后仍空闲的本音首辅码补位。
export const reviewedShapeThirds: Readonly<
	Record<string, ReadonlyMap<string, string>>
> = {
	snow_liudao: new Map([
		["味", "wqo"],
		["德", "dlu"],
		["铁", "tli"],
	]),
	snow_chandao: new Map([
		["板", "bie"],
		["铁", "toi"],
		["危", "w.u"],
		["众", "s;i"],
		["环", "hie"],
		["列", "lle"],
		["恒", "hpo"],
	]),
	snow_jiandao: new Map([["串", "wti"]]),
	snow_hedao: new Map([["串", "xri"]]),
	snow_huandao: new Map([
		["铁", "toi"],
		["德", "dou"],
	]),
};

const oneKeyBySchema: Readonly<
	Record<string, ReadonlyArray<readonly [string, string]>>
> = {
	snow_hedao: [
		["x", "出"],
		["p", "片"],
	],
	snow_hepin: [
		["x", "出"],
		["p", "派"],
	],
	snow_huandao: [["v", "出"]],
	snow_landao: [["p", "出"]],
	snow_lanpin: [["p", "出"]],
	snow_liandao: [["p", "出"]],
	snow_jiandao: [["p", "配"]],
	snow_sanpin: [],
};

const shengbiBySchema: Readonly<
	Record<string, ReadonlyArray<readonly [string, string]>>
> = {
	// 竹道「搞」取扌首形，刚回 gm，高接 gz。竹拼「高」取点起笔，「一」用一声并保留数字别名。
	snow_zhudao: [["gi", "搞"]],
	snow_zhupin: [
		["yi", "一"],
		["go", "高"],
	],
	snow_liudao: [
		["ya", "以"],
		["yu", "月"],
		["gu", "够"],
		["tu", "腿"],
		["wo", "完"],
	],
	snow_landao: [
		["pa", "除"],
		["tu", "特"],
		["lu", "留"],
		["wi", "位"],
	],
	snow_liandao: [
		["pa", "除"],
		["tu", "特"],
		["lu", "老"],
		// 保留原声辅字的常用读音二码，腾出同桶高频字的短码。
		["wv", "玩"],
		["ya", "以"],
		["yu", "月"],
		["gu", "够"],
		["sv", "开"],
		["ti", "挺"],
		// 米由 mg 首选，门离开 mko 后可逐级缩短摩、魔、麽。
		["mo", "门"],
	],
	snow_jiandao: [
		["tu", "条"],
		["lu", "乱"],
		["wi", "位"],
		["pu", "片"],
	],
	snow_lanpin: [
		["ru", "软"],
		["kv", "直"],
		["sv", "随"],
		["fu", "反"],
		["zv", "则"],
		["pu", "场"],
		["wi", "温"],
	],
	snow_sanpin: [
		["fv", "值"],
		["zv", "则"],
	],
};

const softFilterBySchema: Readonly<
	Record<
		string,
		{
			readonly exemptions?: readonly string[];
			readonly additions?: readonly string[];
		}
	>
> = {
	// 仅在蝉道放开同桶软过滤，板、铁、危分别保留 bie、toi、w.u。
	snow_chandao: { exemptions: ["腿", "微", "版"] },
	snow_zhudao: { additions: ["越"] },
	snow_zhupin: { additions: ["越", "已"] },
	snow_hedao: { exemptions: ["狂", "胖"], additions: ["故"] },
	snow_hepin: { exemptions: ["胖", "宅"], additions: ["逆"] },
	// 仅冰雪鹮道 fo 桶允许「肥」压过「逢」，同时保留 qm「缺」、pe「旁」、pd「抗」、kp「窄」。
	snow_huandao: { exemptions: ["肥"], additions: ["圈"] },
	// 无调道系保留「练」「藏」「摘」（「脸」「胖」稳居三简），拼系二简优先给高频「脸」「宅」。
	snow_landao: { exemptions: ["狂"], additions: ["故", "脸"] },
	snow_lanpin: { exemptions: ["宅"], additions: ["逆", "塔"] },
	// 冰雪莲道 tl 允许「腿」压过低频「铁」，lf 用「脸」替「蓝」，同时保留 cy「派」、kh「涨」。
	snow_liandao: { exemptions: ["腿"] },
	snow_jiandao: { additions: ["永", "故", "脸"] },
	snow_sanpin: { exemptions: ["宅"], additions: ["逆", "派", "塔"] },
};

export function schemaOneKeyOverrides(schema: string): Map<string, string> {
	return new Map(oneKeyBySchema[schema] ?? []);
}

export function schemaShengbiOverrides(schema: string): Map<string, string> {
	return new Map(shengbiBySchema[schema] ?? []);
}

export function schemaSoftFilterOverrides(schema: string): {
	exemptions: Set<string>;
	additions: Set<string>;
} {
	const entry = softFilterBySchema[schema];
	return {
		exemptions: new Set(entry?.exemptions ?? []),
		additions: new Set(entry?.additions ?? []),
	};
}

// 只审阅同音同调的实际竞争，保留原字更高权重读音。四码须两字首笔相同。
const toneReleases = {
	众: { original: "重", reading: "zhong4", keep: "chong2" },
	夺: { original: "度", reading: "duo2", keep: "du4" },
	渐: { original: "间", reading: "jian4", keep: "jian1" },
	环: { original: "还", reading: "huan2", keep: "hai2" },
};
const toneSlots: Readonly<
	Record<string, readonly [keyof typeof toneReleases, string, string][]>
> = {
	snow_lanpin: [
		["众", "kea", "pe"],
		["夺", "djv", "dha"],
		["渐", "jlao", "jli"],
	],
	snow_sanpin: [
		["众", "fya", "wy"],
		["夺", "dlv", "dja"],
		["渐", "jmao", "jmi"],
	],
	snow_hepin: [
		["环", "hre", "hx"],
		["夺", "dke", "dua"],
		["众", "qmau", "xm"],
	],
};
export function reviewedToneReleases(schema: string) {
	return (toneSlots[schema] ?? []).map(([word, code, keepCode]) => ({
		word,
		code,
		keepCode,
		...toneReleases[word],
	}));
}
