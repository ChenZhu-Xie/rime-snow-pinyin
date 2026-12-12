import { functionalFrequencyFloor, shortcutScore } from "./shortcut-preference";

// 仅审阅单字独立用法；词内首字位置不能自动取得前置偏好。
const preceding = new Set([
	..."把被将从向对给让使与和及并且而但若如因虽即则才仅只亦仍更还就都很最别为以按凭据经在有是没不未无非勿莫能可会要应需须肯敢愿曾已正常总先刚再又",
]);
const following = new Set([..."吧吗呢啊呀嘛啦呗哟哦罢们"]);
const followingReadings = new Set([
	"地/de5",
	"得/de5",
	"着/zhe5",
	"过/guo5",
	"儿/er5",
	"子/zi5",
	"头/tou5",
]);

export function characterPositionRank(word: string, reading: string): number {
	if (followingReadings.has(`${word}/${reading}`) || following.has(word))
		return 0;
	if ((word === "得" && reading === "dei3") || preceding.has(word)) return 2;
	return 1;
}

/** 声辅层的有限位置偏好；一简不调用。前置最多4倍，自由位置最多2倍，后置不加成。 */
export function shengbiCharacterScore(
	word: string,
	reading: string,
	weight: number,
): number {
	if (weight < functionalFrequencyFloor) return weight;
	const position = characterPositionRank(word, reading);
	return position === 2
		? weight * 4
		: position === 0
			? weight
			: shortcutScore(word, weight);
}

export function compareShengbiCharacters(
	a: { word: string; reading: string; weight: number },
	b: { word: string; reading: string; weight: number },
): number {
	return (
		shengbiCharacterScore(b.word, b.reading, b.weight) -
			shengbiCharacterScore(a.word, a.reading, a.weight) ||
		characterPositionRank(b.word, b.reading) -
			characterPositionRank(a.word, a.reading) ||
		b.weight - a.weight ||
		(a.word < b.word ? -1 : a.word > b.word ? 1 : 0)
	);
}
