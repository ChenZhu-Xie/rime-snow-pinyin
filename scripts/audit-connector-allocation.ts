import { connectorFileKey, connectorUpper } from "./lib/connector-keys";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { rootPath } from "./lib/paths";
import { connectorFirstChoices } from "./lib/connector-first-choices";
import { exclusiveConnectorCode } from "./lib/connector-allocation";

export function auditConnectorAllocation(schema: string) {
	const firsts = new Map(
		readFileSync(rootPath(`lua/snow/connector_firsts/${schema}.txt`), "utf8")
			.trim()
			.split(/\r?\n/)
			.map((line) => {
				const [code, word] = line.split("\t");
				return [code, word] as const;
			}),
	);
	const config = JSON.parse(
		readFileSync(rootPath("config/connector-trial.json"), "utf8"),
	).schemas[schema];
	const checked = new Set<string>();
	let maximumSelectedRank = 0;
	for (const key of Object.keys(config.keys)) {
		const groups = new Map<string, { tier: string; words: Set<string> }>();
		for (const line of readFileSync(
			rootPath(`lua/snow/connectors/${schema}_${connectorFileKey(key)}.txt`),
			"utf8",
		).split(/\r?\n/)) {
			const [core, tier, word] = line.split("\t");
			if (!/^[a-z;,./]{1,2}$/.test(core) || !word) continue;
			const group = groups.get(core);
			if (!group) groups.set(core, { tier, words: new Set([word]) });
			else if (group.tier === tier) group.words.add(word);
		}
		for (const [core, group] of groups) {
			const code = core + connectorUpper(key);
			const word = firsts.get(code);
			if (!word || !group.words.has(word))
				throw new Error(
					`${schema}/${code}：连接首选为空、越层或不是原有候选：${word}`,
				);
			const rank = [...group.words].indexOf(word) + 1;
			if (rank > 100)
				throw new Error(`${schema}/${code}：首选超出运行时 100 候选扫描预算`);
			maximumSelectedRank = Math.max(maximumSelectedRank, rank);
			checked.add(code);
		}
	}
	const words = new Set(
		[...firsts]
			.filter(([code]) => exclusiveConnectorCode(code))
			.map(([, word]) => word),
	);
	for (const [code, word] of connectorFirstChoices(schema))
		if (firsts.get(code) !== word)
			throw new Error(`${schema}/${code}：生产首选偏离已审阅分配「${word}」`);
	const initials =
		"bpmfdtnlgkhjqwvxrzcsy" + (schema === "snow_chandao" ? ";/" : "");
	const targetWords = new Set<string>();
	const bracketWords = new Set(
		[...firsts].filter(([code]) => code.endsWith("[")).map(([, word]) => word),
	);
	for (const first of initials)
		for (const key of initials) {
			const code = first + connectorUpper(key),
				word = firsts.get(code);
			if (!word || targetWords.has(word) || bracketWords.has(word))
				throw new Error(
					`${schema}/${code}：短连接入口为空、首选重复或占用 [ 首选：${word}`,
				);
			targetWords.add(word);
		}
	for (const line of readFileSync(
		rootPath(`${schema}.fixed.txt`),
		"utf8",
	).split(/\r?\n/)) {
		const [code, candidates] = line.split("\t");
		if (!/^[a-z;/]{2,3}$/.test(code) || !candidates) continue;
		const word = candidates.split(" ")[0];
		if ([...word].length > 1 && words.has(word))
			throw new Error(
				`${schema}/${code}：SS／SSB 首选「${word}」与连接首选重复`,
			);
	}
	const groups = new Map<string, string[]>();
	for (const [code, word] of firsts) {
		const codes = groups.get(word) ?? [];
		codes.push(code);
		groups.set(word, codes);
	}
	return {
		schema,
		indexedNonempty: checked.size,
		connectionFirsts: firsts.size,
		maximumSelectedRank,
		uniqueShort: targetWords.size,
		defaultShort: [...firsts.keys()].filter(
			(code) => code.length === 2 && !code.endsWith("[") && !checked.has(code),
		).length,
		aliases: [...groups]
			.filter(([, codes]) => codes.length > 1)
			.map(([word, codes]) => ({ word, codes })),
	};
}

if (import.meta.main) {
	const report = [
		"snow_hedao",
		"snow_hepin",
		"snow_huandao",
		"snow_chandao",
	].map(auditConnectorAllocation);
	for (const row of report)
		console.log(
			`${row.schema}：${row.indexedNonempty} 个非空索引入口保留；SS／SSB 交集为 0；${row.aliases.length} 组连接别名。`,
		);
	const destination = process.argv
		.find((arg) => arg.startsWith("--report="))
		?.slice(9);
	if (destination) {
		const path = resolve(destination);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, JSON.stringify(report, null, 2) + "\n");
	}
}
