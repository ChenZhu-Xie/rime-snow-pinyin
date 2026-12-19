import { benchCore, transfer } from "./bench-core";
/** 用户指定的静态两轨口径：选重翻页均计，可顶免空格，不可顶加一。 */
export interface SingleRouteCost {
	encodingKeys: number;
	pageKeys: number;
	selectionKeys: number;
	canPop: boolean;
}
export interface SingleCostPolicy {
	/** 小鹤按约定每字加空格，不按实际自动上屏减免。 */
	spaceEveryCharacter?: boolean;
}
export function singleRouteCosts(
	route: SingleRouteCost,
	policy: SingleCostPolicy = {},
) {
	for (const name of ["encodingKeys", "pageKeys", "selectionKeys"] as const) {
		const value = route[name];
		if (!Number.isInteger(value) || value < 0)
			throw new Error(`无效按键成本 ${name}: ${value}`);
	}
	if (typeof route.canPop !== "boolean")
		throw new Error("必须明确路径是否可顶");
	const encoding = route.encodingKeys + route.pageKeys + route.selectionKeys;
	const spaceKeys = policy.spaceEveryCharacter || !route.canPop ? 1 : 0;
	return { encoding, stream: encoding + spaceKeys };
}
function rustWinners<T extends SingleRouteCost>(
	routes: readonly T[],
	policy: SingleCostPolicy,
) {
	if (!routes.length) return;
	const kernel = benchCore();
	if (!kernel) return;
	const input: number[] = [];
	for (const r of routes) {
		singleRouteCosts(r, policy);
		if (Math.max(r.encodingKeys, r.pageKeys, r.selectionKeys) > 0xffffffff)
			return;
		input.push(r.encodingKeys, r.pageKeys, r.selectionKeys, Number(r.canPop));
	}
	const read = transfer(kernel, input);
	kernel.single(Number(!!policy.spaceEveryCharacter));
	const [a, b, c, d] = read(4);
	function pair(x: number, y: number) {
		const encoding = routes[x - 1],
			stream = routes[y - 1];
		return {
			encoding: {
				route: encoding,
				keys: singleRouteCosts(encoding, policy).encoding,
			},
			stream: { route: stream, keys: singleRouteCosts(stream, policy).stream },
		};
	}
	const global = pair(a, b);
	return { global, preferred: c ? pair(c, d) : global, selectionFallback: !c };
}
/** 两轨分别优化；两轨最优路线可能不同。 */
export function bestSingleRoutes<T extends SingleRouteCost>(
	routes: readonly T[],
	policy: SingleCostPolicy = {},
) {
	const winners = rustWinners(routes, policy);
	if (winners) return winners.global;
	let encoding: { route: T; keys: number } | null = null,
		stream: { route: T; keys: number } | null = null;
	for (const route of routes) {
		const costs = singleRouteCosts(route, policy);
		if (!encoding || costs.encoding < encoding.keys)
			encoding = { route, keys: costs.encoding };
		if (!stream || costs.stream < stream.keys)
			stream = { route, keys: costs.stream };
	}
	return { encoding, stream };
}

/** 主结果优先无选重；全局最短仅作对照，不得抢占无选重路径。 */
export function preferredSingleRoutes<T extends SingleRouteCost>(
	routes: readonly T[],
	policy: SingleCostPolicy = {},
) {
	const winners = rustWinners(routes, policy);
	if (winners) return winners;
	const first = routes.filter((r) => r.selectionKeys === 0 && r.pageKeys === 0);
	return {
		preferred: bestSingleRoutes(first.length ? first : routes, policy),
		global: bestSingleRoutes(routes, policy),
		selectionFallback: first.length === 0 && routes.length > 0,
	};
}
