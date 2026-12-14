// 各双拼方案经人工审阅并基于多领域语料验证的单字分工与差异化偏好。
// 一简、声辅锁定均满足各方案真实声母与首形／声调映射；二简差异化只使用同桶软过滤升降级，
// 绝不硬编码空桶或破坏唯一归属。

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
	snow_hedao: { additions: ["故"] },
	snow_hepin: { additions: ["逆"] },
	// 仅冰雪鹮道 fo 桶允许「肥」压过「逢」，同时 qm 保留「缺」。
	snow_huandao: { exemptions: ["肥"], additions: ["圈"] },
	snow_landao: { additions: ["故"] },
	snow_lanpin: { additions: ["逆", "塔"] },
	snow_liandao: {},
	snow_jiandao: { additions: ["永", "故"] },
	snow_sanpin: { additions: ["逆", "派", "塔"] },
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
