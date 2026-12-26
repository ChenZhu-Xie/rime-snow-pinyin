import { readFileSync } from "node:fs";
import { dataPath } from "./paths";
import { readShortcuts } from "./shortcut-data";

function vocabulary(file: string) {
	return new Set(readFileSync(dataPath(file), "utf8").trim().split(/\s+/u));
}
const common = vocabulary("connector-words.txt");
const baseOnly = vocabulary("connector-base-words.txt");
export function qualifiedConnectorFallback(
	word: string,
	weight: number,
	isBase: boolean,
) {
	return (
		weight >= 50000 && (common.has(word) || (isBase && baseOnly.has(word)))
	);
}

export function connectorFirstChoices(schema: string) {
	const firsts = readShortcuts("connector-firsts.tsv", schema);
	const uppercaseWords = new Set<string>();
	const bracketWords = new Set(
		[...firsts].filter(([code]) => code.endsWith("[")).map(([, word]) => word),
	);
	for (const [code, word] of firsts) {
		if (
			!/^(?:[bpmfdtnlgkhjqwvxrzcsy][BPMFDTNLGKHJQWVXRZCSY]|[bpmfdtnlgkhjqwvxrzcsy][a-z]?\[)$/.test(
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
