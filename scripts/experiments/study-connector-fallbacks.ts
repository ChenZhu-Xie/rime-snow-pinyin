// 离线容量／词语质量实验；只写独立输出目录，不改配置、索引或固顶，不执行 Rime。
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { SpellingAlgebra } from "../lib/algebra";
import { rootPath } from "../lib/paths";
import { isCurrentGeneralFixedWord } from "../lib/fixed-vocabulary";
import { isSsbFallbackEligible } from "../lib/ssb-fallback";
import {
	fallbackPlan,
	deficiencyComponents,
	mergeFallbackPools,
	type FallbackPools,
	type FallbackWord,
} from "./connector-fallback-core";

type Lexeme = {
	word: string;
	readings: string[];
	weight: number;
	strict: boolean;
	base: boolean;
};
const initials = "bpmfdtnlgkhjqwvxrzcsy";
const schemas = ["snow_hedao", "snow_hepin", "snow_huandao"];
const sources: Record<string, string> = {};
function read(path: string) {
	const text = readFileSync(rootPath(path), "utf8").replaceAll("\r\n", "\n");
	sources[path] = createHash("sha256").update(text).digest("hex");
	return text;
}
function append(pools: FallbackPools, code: string, entry: FallbackWord) {
	const entries = pools.get(code) ?? [];
	const previous = entries.find((row) => row.word === entry.word);
	if (!previous) entries.push(entry);
	else if (entry.weight > previous.weight) previous.weight = entry.weight;
	pools.set(code, entries);
}
function strength(pools: FallbackPools) {
	return [...pools]
		.filter(([code]) => code.length === 2)
		.reduce(
			(total, [, rows]) =>
				total + Math.log10(1 + Math.max(0, ...rows.map((row) => row.weight))),
			0,
		);
}
function stats(pools: FallbackPools, native: Map<string, string>) {
	const plan = fallbackPlan(pools);
	const oneOnly = fallbackPlan(
		new Map([...pools].filter(([code]) => code.length === 2)),
	);
	return {
		slots: pools.size,
		qualifiedSlots: plan.qualifiedSlots,
		maximumDistinctQualified: plan.distinct,
		onePossible: plan.onePossible,
		oneDistinct: plan.oneCovered,
		meanPossibleTails: plan.meanPossibleTails,
		oneOnlyMaximumDistinct: oneOnly.distinct,
		changedOneFirsts: [...plan.selected].filter(
			([code, entry]) => code.length === 2 && native.get(code) !== entry.word,
		).length,
		fallbackOneFirsts: [...plan.selected].filter(
			([code, entry]) => code.length === 2 && entry.fallback,
		).length,
		deficientGroups: deficiencyComponents(pools).length,
	};
}

export function runStudy(destination: string) {
	const config = JSON.parse(read("config/connector-trial.json"));
	for (const source of [
		"snow_shenyun_common.yaml",
		"scripts/data/general-fixed-vocabulary.txt",
		"scripts/lib/functional-vocabulary.ts",
		"scripts/lib/fixed-vocabulary.ts",
		"scripts/lib/ssb-fallback.ts",
		"scripts/experiments/connector-fallback-core.ts",
		"scripts/experiments/study-connector-fallbacks.ts",
	])
		read(source);
	const reviewed = new Map<string, Set<string>>(
		JSON.parse(read("scripts/data/connector-review-roles.json")).roles.map(
			(row: { char: string; readings: string[] }) => [
				row.char,
				new Set(row.readings),
			],
		),
	);
	const lexicon = new Map<string, Lexeme>();
	for (const dict of ["base", "ext", "tencent", "user"]) {
		for (const line of read(`snow_pinyin.${dict}.dict.yaml`).split("\n")) {
			const [word, reading, rawWeight] = line.split("\t");
			if (!/^\p{Script=Han}{2}$/u.test(word ?? "") || !reading) continue;
			if (/[的了]$/u.test(word)) continue; // 已有 ; / 尾字键不另增连接角色。
			const weight = Number(rawWeight),
				strict = isCurrentGeneralFixedWord(word);
			if (
				!(weight >= 1000) ||
				(!strict &&
					!(dict === "base" && weight >= 10000 && isSsbFallbackEligible(word)))
			)
				continue;
			const readings = reading.split(" ");
			if (readings.length !== 2) continue;
			const id = word + "\t" + reading,
				old = lexicon.get(id);
			if (!old)
				lexicon.set(id, {
					word,
					readings,
					weight,
					strict,
					base: dict === "base",
				});
			else {
				old.weight = Math.max(weight, old.weight);
				old.base ||= dict === "base";
			}
		}
	}
	const broadWords = new Set([...lexicon.values()].map((row) => row.word));
	const results: Record<string, unknown> = {};
	const destinationPath = resolve(destination);
	mkdirSync(destinationPath, { recursive: true });
	for (const schema of schemas) {
		read(`${schema}.schema.yaml`);
		const algebra = new SpellingAlgebra(
			rootPath(`${schema}.schema.yaml`),
			"speller/algebra",
			{ derive: false },
		);
		const cache = new Map<string, string>();
		const encode = (reading: string) => {
			if (!cache.has(reading)) cache.set(reading, algebra.apply(reading));
			return cache.get(reading)!;
		};
		const keys = config.schemas[schema].keys;
		const ones = new Map(
			read(`${schema}.fixed.txt`)
				.split("\n")
				.filter((line) => /^[a-z]\t/.test(line))
				.map((line) => {
					const [code, words] = line.split("\t");
					return [code, words.split(" ")[0]];
				}),
		);
		const native = new Map(
			read(`lua/snow/connector_firsts/${schema}.txt`)
				.trim()
				.split("\n")
				.map((line) => {
					const [code, word] = line.split("\t");
					return [code, word];
				}),
		);
		const base: FallbackPools = new Map(),
			matched = new Set<string>();
		for (const key of initials) {
			const tiers = new Map<string, string>();
			for (const line of read(`lua/snow/connectors/${schema}_${key}.txt`).split(
				"\n",
			)) {
				const [core, tier, word, weight] = line.split("\t");
				if (!new RegExp(`^[${initials}][a-z]?$`).test(core) || !word) continue;
				if (!tiers.has(core)) tiers.set(core, tier);
				if (tiers.get(core) !== tier) continue;
				const code = core + key.toUpperCase();
				matched.add(code);
				if (!base.has(code)) base.set(code, []);
				if (
					Number(weight) >= 1000 &&
					(isCurrentGeneralFixedWord(word) || broadWords.has(word))
				)
					append(base, code, { word, weight: Number(weight), fallback: false });
			}
			for (const initial of initials) {
				const code = initial + key.toUpperCase();
				if (!base.has(code)) base.set(code, []);
				if (!matched.has(code)) {
					const word = (ones.get(initial) ?? "") + keys[key].default;
					if (isCurrentGeneralFixedWord(word) || broadWords.has(word))
						append(base, code, { word, weight: 1000, fallback: false });
				}
			}
		}
		const byChar = new Map<string, FallbackPools>(),
			byReviewedChar = new Map<string, FallbackPools>(),
			tailsByKey = new Map<string, Set<string>>();
		const complete: FallbackPools = new Map();
		for (const entry of lexicon.values()) {
			const [a, b] = entry.readings.map(encode),
				[first, last] = [...entry.word];
			if (
				!new RegExp(`^[${initials}][a-z]$`).test(a) ||
				!new RegExp(`^[${initials}][a-z]$`).test(b)
			)
				continue;
			const initialCode = a[0] + b[0].toUpperCase(),
				charKey = b[0] + ":" + last;
			const extras = byChar.get(charKey) ?? new Map();
			for (const code of [initialCode, a + b[0].toUpperCase()])
				append(extras, code, {
					word: entry.word,
					weight: entry.weight,
					fallback: true,
				});
			byChar.set(charKey, extras);
			if (reviewed.get(last)?.has(entry.readings[1])) {
				const reviewedExtras = byReviewedChar.get(charKey) ?? new Map();
				for (const code of [initialCode, a + b[0].toUpperCase()])
					append(reviewedExtras, code, {
						word: entry.word,
						weight: entry.weight,
						fallback: true,
					});
				byReviewedChar.set(charKey, reviewedExtras);
			}
			const chars = tailsByKey.get(b[0]) ?? new Set<string>();
			chars.add(last);
			tailsByKey.set(b[0], chars);
			append(complete, initialCode, {
				word: entry.word,
				weight: entry.weight,
				fallback: true,
			});
		}
		const already = new Set<string>(),
			existingExtras: FallbackPools = new Map();
		for (const key of initials)
			for (const char of new Set<string>([
				keys[key].default,
				...keys[key].roles.map((role: { char: string }) => role.char),
			])) {
				already.add(key + ":" + char);
				for (const [code, entries] of byChar.get(key + ":" + char) ?? [])
					for (const entry of entries) append(existingExtras, code, entry);
			}
		const unlocked = mergeFallbackPools(base, existingExtras);
		const scenarios: Array<{
			name: string;
			pools: FallbackPools;
			additions: string[];
		}> = [
			{ name: "current", pools: base, additions: [] },
			{
				name: "existing-roles-quality-fallback",
				pools: unlocked,
				additions: [],
			},
		];
		const shKey = encode("shi2")[0];
		const shi = byChar.get(shKey + ":识");
		if (shi)
			scenarios.push({
				name: "targeted-shi-recognition",
				pools: mergeFallbackPools(unlocked, shi),
				additions: [shKey + ":识"],
			});
		for (const family of ["reviewed", "open"]) {
			let global = new Map(unlocked),
				selectedChars: string[] = [];
			for (let budget = 1; budget <= 2; budget++) {
				for (const key of initials) {
					const relevant = (pools: FallbackPools) =>
						new Map(
							[...pools].filter(([code]) => code.endsWith(key.toUpperCase())),
						);
					const current = relevant(global),
						baseline = fallbackPlan(current);
					let winner = "",
						bestScore = 0,
						best: FallbackPools | undefined;
					for (const char of tailsByKey.get(key) ?? []) {
						const id = key + ":" + char;
						const extra = (family === "reviewed" ? byReviewedChar : byChar).get(
							id,
						);
						if (already.has(id) || selectedChars.includes(id) || !extra)
							continue;
						const proposal = mergeFallbackPools(current, extra),
							evaluated = fallbackPlan(proposal);
						const score =
							(evaluated.onePossible - baseline.onePossible) * 1000000 +
							(evaluated.distinct - baseline.distinct) * 1000 +
							strength(proposal) -
							strength(current);
						if (
							score > bestScore + 1e-8 ||
							(Math.abs(score - bestScore) < 1e-8 && winner && id < winner)
						) {
							bestScore = score;
							winner = id;
							best = proposal;
						}
					}
					if (best && winner) {
						for (const [code, entries] of best) global.set(code, entries);
						selectedChars.push(winner);
					}
				}
				scenarios.push({
					name: `${family}-max-${budget}-per-key`,
					pools: new Map(global),
					additions: [...selectedChars],
				});
			}
		}
		const scenarioResults = scenarios.map((scenario) => ({
			name: scenario.name,
			additions: scenario.additions,
			...stats(scenario.pools, native),
		}));
		for (const scenario of scenarios.filter((row) => row.additions.length)) {
			const fallbackRoles = scenario.additions.map((id) => {
				const [key, char] = id.split(":");
				const readings = [
					...new Set(
						[...lexicon.values()]
							.filter(
								(row) =>
									[...row.word].at(-1) === char &&
									encode(row.readings[1])[0] === key &&
									(!scenario.name.startsWith("reviewed") ||
										reviewed.get(char)?.has(row.readings[1])),
							)
							.map((row) => row.readings[1]),
					),
				].sort();
				return { key, char, readings, side: "post" };
			});
			const addedPaths = new Set<string>();
			for (const id of scenario.additions)
				for (const code of byChar.get(id)?.keys() ?? [])
					if (!base.has(code)) addedPaths.add(code);
			writeFileSync(
				join(destinationPath, `${schema}-${scenario.name}-proposal.json`),
				JSON.stringify(
					{
						status: "research-only-not-production-config",
						policy: "quality-or-allocation-shortage-fallback",
						fallbackRoles,
						newCorePathsExcludedFromScore: addedPaths.size,
					},
					null,
					2,
				) + "\n",
			);
		}
		// 对同一提案另算严格硬回退：已有匹配时不能启用新字。
		const open = scenarios.at(-1)!;
		const chosenExtras = new Map(existingExtras);
		for (const id of open.additions)
			for (const [code, entries] of byChar.get(id) ?? [])
				for (const entry of entries) append(chosenExtras, code, entry);
		scenarioResults.push({
			name: "open-2-strict-hard-fallback",
			additions: open.additions,
			...stats(mergeFallbackPools(base, chosenExtras, matched), native),
		});
		const rows = [...initials].flatMap((a) =>
			[...initials].map((b) => {
				const code = a + b.toUpperCase(),
					candidates = [...(complete.get(code) ?? [])].sort(
						(x, y) => y.weight - x.weight || x.word.localeCompare(y.word),
					);
				return {
					code,
					current: native.get(code) ?? null,
					currentQualified: (base.get(code) ?? []).some(
						(entry) => entry.word === native.get(code),
					),
					best: candidates[0] ?? null,
					alternatives: candidates.slice(0, 5),
					byScenario: Object.fromEntries(
						scenarios.map((scenario) => [
							scenario.name,
							[...(scenario.pools.get(code) ?? [])].sort(
								(x, y) =>
									Number(x.fallback) - Number(y.fallback) ||
									y.weight - x.weight,
							)[0]?.word ?? null,
						]),
					),
				};
			}),
		);
		const table =
			[
				"编码\t当前首选\t当前首选通过本轮筛选\t全词库合格最高权重候选\t参考权重\t后缀字\t候选",
				...rows.map((row) =>
					[
						row.code,
						row.current ?? "",
						row.currentQualified ? "是" : "否",
						row.best?.word ?? "",
						row.best?.weight ?? "",
						row.best ? [...row.best.word].at(-1) : "",
						row.alternatives.map((v) => `${v.word}:${v.weight}`).join(" / "),
					].join("\t"),
				),
			].join("\n") + "\n";
		writeFileSync(join(destinationPath, `${schema}-441.tsv`), table);
		results[schema] = {
			lexemes: lexicon.size,
			upperBoundQualified441: rows.filter((row) => row.best).length,
			missing441: rows.filter((row) => !row.best).map((row) => row.code),
			scenarios: scenarioResults,
			rows,
		};
		console.log(
			schema,
			JSON.stringify({
				upperBound441: rows.filter((row) => row.best).length,
				scenarios: scenarioResults.map(
					({ name, onePossible, maximumDistinctQualified, additions }) => ({
						name,
						onePossible,
						maximumDistinctQualified,
						addedChars: additions.length,
					}),
				),
			}),
		);
	}
	const report = {
		kind: "offline-capacity-and-quality-projection",
		constraints: [
			"未修改生产角色、默认追加或 [",
			"冻结原有入口集合，新增编码不计入去重收益",
			"参考词典权重并非真实使用概率",
			"不计算省键率、误打率或实际不确定度",
			"顺序贪心增补，不宣称全局最优；真实候选和连续输入须独立会话双内核验证",
		],
		sources,
		results,
	};
	writeFileSync(
		join(destinationPath, "study.json"),
		JSON.stringify(report, null, 2) + "\n",
	);
	const markdown = [
		"# 大写连接 fallback 离线实验",
		"",
		"这是词库容量与候选质量投影，未改生产配置，也不代表省键、误打率或真实不确定度改善。参考权重来自当前系统词典，不视为真实使用概率。",
		"",
		"合格词采用现有通用资格且权重至少 1000；另外允许 base 中权重至少 10000、通过现有通用补位过滤的二字词。原始索引固定可见层，实验的质量回退允许使用合格备用字；硬回退则只有原索引无匹配时才启用。",
		"",
		"current 是对当前索引施加上述资格筛选后的容量基线，并不表示原来只有这些入口非空；未通过资格筛选的原始词仍在生产中。联合匹配模型可能与现有首选不同，changedOneFirsts 只是投影差异，不是通过回放确认的变化。",
		"",
		"|方案|模式|新增键字绑定|441 中有合格词|仅 441 入口可唯一分配|平均可选尾字数|",
		"|---|---|---:|---:|---:|---:|",
	];
	const names: Record<string, string> = {
		snow_hedao: "冰雪鹤道",
		snow_hepin: "冰雪鹤拼",
		snow_huandao: "冰雪鹮道",
	};
	for (const [schema, result] of Object.entries(results) as Array<
		[
			string,
			{
				scenarios: Array<
					ReturnType<typeof stats> & { name: string; additions: string[] }
				>;
			},
		]
	>)
		for (const row of result.scenarios)
			markdown.push(
				`|${names[schema]}|${row.name}|${row.additions.length}|${row.onePossible}|${row.oneOnlyMaximumDistinct}|${row.meanPossibleTails.toFixed(2)}|`,
			);
	markdown.push(
		"",
		"平均可选尾字数只是记忆／歧义代理指标；没有把等概率假设或旧研究的 5%／20% 回改假设当成实测概率。新增字数和原首选变化需同时审查。",
		"",
		"各方案的 441 行 TSV 列出当前首选、全词库候选上限及参考权重；它是逐桶候选审阅表，不是已验证的生产默认表。study.json 保存逐方案提案、原首选变化计数和输入指纹。",
		"",
		"每份 *-proposal.json 明确列出同键后备字及其词库读音，不可直接覆盖 config/connector-trial.json。新增长核心路径不计入固定入口上的去重收益；真正采用后，新词也可能生成新的长短码别名。441 入口能唯一分配，不等于全部一、二码核心同时唯一。",
		"",
	);
	writeFileSync(join(destinationPath, "report.md"), markdown.join("\n"));
	return report;
}
if (import.meta.main)
	runStudy(process.argv[2] ?? rootPath("output/connector-fallback-study"));
