/** 两轨都计选重和翻页；只区分首选的上屏确认成本。 */
export interface SingleRouteCost {
	encodingKeys: number;
	pageKeys: number;
	selectionKeys: number;
	/** 已由自动提交、选重或顶功提交则为0；否则为实测所需确认键数。 */
	confirmationKeys: number;
}
export function singleRouteCosts(route: SingleRouteCost) {
	for (const [name, value] of Object.entries(route)) {
		if (!Number.isInteger(value) || value < 0)
			throw new Error(`无效按键成本 ${name}: ${value}`);
	}
	if (route.selectionKeys > 0 && route.confirmationKeys > 0)
		throw new Error("选重已上屏，不能重复追加确认成本");
	const encoding = route.encodingKeys + route.pageKeys + route.selectionKeys;
	return { encoding, stream: encoding + route.confirmationKeys };
}
/** 两轨分别优化；两轨最优路线可能不同。 */
export function bestSingleRoutes<T extends SingleRouteCost>(
	routes: readonly T[],
) {
	let encoding: { route: T; keys: number } | null = null,
		stream: { route: T; keys: number } | null = null;
	for (const route of routes) {
		const costs = singleRouteCosts(route);
		if (!encoding || costs.encoding < encoding.keys)
			encoding = { route, keys: costs.encoding };
		if (!stream || costs.stream < stream.keys)
			stream = { route, keys: costs.stream };
	}
	return { encoding, stream };
}
