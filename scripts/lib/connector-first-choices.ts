import { readFileSync } from "node:fs";
import { rootPath } from "./paths";
import { isCurrentGeneralFixedWord } from "./fixed-vocabulary";
import { isSsbFallbackEligible } from "./ssb-fallback";

const excluded = new Set([
	"请别",
	"泣别",
	"斯特",
	"斯坦",
	"司徒",
	"索尼",
	"米高",
	"起板",
]);
export function qualifiedConnectorFallback(
	word: string,
	weight: number,
	isBase: boolean,
): boolean {
	return (
		/^\p{Script=Han}{2}$/u.test(word) &&
		Number.isFinite(weight) &&
		weight >= 50000 &&
		!excluded.has(word) &&
		!/[的了]$/u.test(word) &&
		(isCurrentGeneralFixedWord(word) || (isBase && isSsbFallbackEligible(word)))
	);
}

/** 仅441个短大写与原[首选；长大写入口不允许指定独占首选。 */
export function connectorFirstChoices(schema: string): Map<string, string> {
	const config = JSON.parse(
		readFileSync(rootPath("config/connector-first-choices.json"), "utf8"),
	);
	const firsts = new Map<string, string>(
		Object.entries(config.schemas[schema]?.firsts ?? {}),
	);
	const uppercaseWords = new Set<string>();
	const bracketWords = new Set(
		[...firsts].filter(([code]) => code.endsWith("[")).map(([, word]) => word),
	);
	for (const [code, word] of firsts) {
		if (
			!/^(?:[bpmfdtnlgkhjqwvxrzcsy;/][BPMFDTNLGKHJQWVXRZCSY:?]|[bpmfdtnlgkhjqwvxrzcsy;/][a-z;,./]?\[)$/.test(
				code,
			) ||
			!/^\p{Script=Han}{2}$/u.test(word)
		)
			throw new Error(`${schema}/${code}：无效连接分配「${word}」`);
		if (!code.endsWith("[")) {
			if (uppercaseWords.has(word) || bracketWords.has(word))
				throw new Error(`${schema}/${code}：已审阅连接首选重复「${word}」`);
			uppercaseWords.add(word);
		}
	}
	return firsts;
}

export function promoteConnectorFirst<
	T extends { word: string; tier: number; priority?: number },
>(list: readonly T[], entry: T, limit: number): T[] {
	if (entry.tier !== 0) throw new Error(`后备首选必须是二字词：${entry.word}`);
	const tier = Math.min(entry.tier, list[0]?.tier ?? entry.tier);
	const first = {
		...entry,
		tier,
		priority: list[0]?.tier === tier ? list[0].priority : 0,
	};
	return [first, ...list.filter((row) => row.word !== entry.word)].filter(
		(row, index, all) =>
			all.slice(0, index).filter((other) => other.tier === row.tier).length <
			limit,
	);
}
