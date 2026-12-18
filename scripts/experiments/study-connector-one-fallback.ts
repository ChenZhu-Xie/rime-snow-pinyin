// 一字版修正：固定 [ 首选，先分原有好词，再补缺。只输出研究提案，不写生产资源。
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { rootPath } from "../lib/paths";
import { SpellingAlgebra } from "../lib/algebra";
import { isCurrentGeneralFixedWord } from "../lib/fixed-vocabulary";
import { isSsbFallbackEligible } from "../lib/ssb-fallback";
import {
	allocateGoodThenFallback,
	acceptableFallbackWord,
	excludedFallbackWords,
	minimumGoodWordWeight,
} from "./connector-one-fallback-core";
import type { FallbackPools, FallbackWord } from "./connector-fallback-core";
import { fillConnectorRoles } from "./connector-fill-441";
import { optimizeConnectorWordSets } from "./connector-wordset-optimization";

const initials = "bpmfdtnlgkhjqwvxrzcsy";
const schemas = ["snow_hedao", "snow_hepin", "snow_huandao"];
const names = ["冰雪鹤道", "冰雪鹤拼", "冰雪鹮道"];
type Lexeme = { word: string; readings: string[]; weight: number };
type Evidence = Record<string, string>;
function read(path: string, sources: Evidence) {
	const text = readFileSync(rootPath(path), "utf8").replaceAll("\r\n", "\n");
	sources[path] = createHash("sha256").update(text).digest("hex");
	return text;
}
function add(pools: FallbackPools, code: string, row: FallbackWord) {
	const rows = pools.get(code) ?? [],
		prior = rows.find((entry) => entry.word === row.word);
	if (!prior) rows.push({ ...row });
	else prior.weight = Math.max(prior.weight, row.weight);
	pools.set(code, rows);
}
function combine(left: FallbackPools, right: FallbackPools) {
	const pools: FallbackPools = new Map();
	for (const source of [left, right])
		for (const [code, rows] of source)
			for (const row of rows) add(pools, code, row);
	return pools;
}
function score(result: ReturnType<typeof allocateGoodThenFallback>) {
	const entries = [...result.selected];
	return [
		entries.filter(([code]) => code.length === 2).length,
		entries.length,
		entries
			.filter(([code]) => code.length === 2)
			.reduce((sum, [, row]) => sum + Math.log10(1 + row.weight), 0),
	];
}
function better(a: number[], b: number[]) {
	for (let i = 0; i < a.length; i++)
		if (Math.abs(a[i] - b[i]) > 1e-8) return a[i] > b[i];
	return false;
}

export function runOneFallbackStudy(
	destination: string,
	fill441 = false,
	optimizeWordSets = false,
) {
	if (optimizeWordSets && !fill441)
		throw new Error("整批词优化必须从 --fill-441 满覆盖提案开始");
	const out = resolve(destination);
	if (existsSync(join(out, "study.json")))
		throw new Error(`禁止覆盖旧研究结果：${out}`);
	mkdirSync(out, { recursive: true });
	const sources: Evidence = {};
	const config = JSON.parse(read("config/connector-trial.json", sources));
	for (const file of [
		"snow_shenyun_common.yaml",
		"snow_pinyin.schema.yaml",
		"scripts/lib/algebra.ts",
		"scripts/lib/fixed-vocabulary.ts",
		"scripts/lib/ssb-fallback.ts",
		"scripts/lib/functional-vocabulary.ts",
		"scripts/lib/shortcut-allocation.ts",
		"scripts/固顶替代.ts",
		"scripts/固顶选优策略.ts",
		"scripts/data/general-fixed-vocabulary.txt",
		"scripts/experiments/connector-one-fallback-core.ts",
		"scripts/experiments/study-connector-one-fallback.ts",
		"scripts/experiments/connector-fill-441.ts",
		"scripts/experiments/connector-wordset-optimization.ts",
	])
		read(file, sources);
	const lexicon = new Map<string, Lexeme>();
	for (const dictionary of ["base", "ext", "tencent", "user"]) {
		for (const line of read(
			`snow_pinyin.${dictionary}.dict.yaml`,
			sources,
		).split("\n")) {
			const [word, rawReading, rawWeight] = line.split("\t"),
				weight = Number(rawWeight);
			if (
				!/^\p{Script=Han}{2}$/u.test(word ?? "") ||
				!rawReading ||
				!acceptableFallbackWord({ word, weight, fallback: false })
			)
				continue;
			if (
				!isCurrentGeneralFixedWord(word) &&
				!(dictionary === "base" && isSsbFallbackEligible(word))
			)
				continue;
			const readings = rawReading.split(" ");
			if (readings.length !== 2) continue;
			const id = word + "\t" + rawReading,
				prior = lexicon.get(id);
			if (!prior) lexicon.set(id, { word, readings, weight });
			else prior.weight = Math.max(prior.weight, weight);
		}
	}
	const approved = new Set([...lexicon.values()].map((row) => row.word));
	const results = [];
	for (const schema of schemas) {
		read(`${schema}.schema.yaml`, sources);
		const algebra = new SpellingAlgebra(
			rootPath(`${schema}.schema.yaml`),
			"speller/algebra",
			{ derive: false },
		);
		const encoded = new Map<string, string>();
		const encode = (reading: string) => {
			if (!encoded.has(reading)) encoded.set(reading, algebra.apply(reading));
			return encoded.get(reading)!;
		};
		const keys = config.schemas[schema].keys;
		const current = new Map(
			read(`lua/snow/connector_firsts/${schema}.txt`, sources)
				.trim()
				.split("\n")
				.map((line) => {
					const [code, word] = line.split("\t");
					return [code, word];
				}),
		);
		const bracketFirsts = [...current].filter(([code]) => code.endsWith("["));
		const reserved = new Set(bracketFirsts.map(([, word]) => word));
		const ones = new Map(
			read(`${schema}.fixed.txt`, sources)
				.split("\n")
				.filter((line) => /^[a-z]\t/.test(line))
				.map((line) => {
					const [code, words] = line.split("\t");
					return [code, words.split(" ")[0]];
				}),
		);
		const base: FallbackPools = new Map(),
			rawFirsts = new Map<string, string>();
		for (const key of initials) {
			const tiers = new Map<string, string>();
			for (const line of read(
				`lua/snow/connectors/${schema}_${key}.txt`,
				sources,
			).split("\n")) {
				const [core, tier, word, rawWeight] = line.split("\t");
				if (!new RegExp(`^[${initials}][a-z]?$`).test(core) || !word) continue;
				if (!tiers.has(core)) tiers.set(core, tier);
				if (tiers.get(core) !== tier) continue;
				const code = core + key.toUpperCase();
				if (!base.has(code)) {
					base.set(code, []);
					rawFirsts.set(code, word);
				}
				if (approved.has(word))
					add(base, code, { word, weight: Number(rawWeight), fallback: false });
			}
			for (const initial of initials) {
				const code = initial + key.toUpperCase();
				if (base.has(code)) continue;
				const word = (ones.get(initial) ?? "") + keys[key].default;
				base.set(code, []);
				rawFirsts.set(code, word);
				if (approved.has(word)) {
					const weight = Math.max(
						...[...lexicon.values()]
							.filter((row) => row.word === word)
							.map((row) => row.weight),
					);
					add(base, code, { word, weight, fallback: false });
				}
			}
		}
		const byChar = new Map<string, FallbackPools>(),
			roleReadings = new Map<string, Set<string>>();
		for (const entry of lexicon.values()) {
			if (reserved.has(entry.word)) continue;
			const [a, b] = entry.readings.map(encode),
				tail = [...entry.word][1];
			if (
				!new RegExp(`^[${initials}][a-z]$`).test(a) ||
				!new RegExp(`^[${initials}][a-z]$`).test(b)
			)
				continue;
			const id = b[0] + ":" + tail,
				pools = byChar.get(id) ?? new Map();
			for (const code of [a[0] + b[0].toUpperCase(), a + b[0].toUpperCase()])
				add(pools, code, {
					word: entry.word,
					weight: entry.weight,
					fallback: true,
				});
			byChar.set(id, pools);
			const readings = roleReadings.get(id) ?? new Set();
			readings.add(entry.readings[1]);
			roleReadings.set(id, readings);
		}
		const existing = new Set<string>();
		let fallback: FallbackPools = new Map();
		for (const key of initials)
			for (const char of new Set<string>([
				keys[key].default,
				...keys[key].roles.map((row: { char: string }) => row.char),
			])) {
				const id = key + ":" + char;
				existing.add(id);
				fallback = combine(fallback, byChar.get(id) ?? new Map());
			}
		const fixedFallback = fallback;
		const baseline = allocateGoodThenFallback(base, new Map(), reserved);
		const existingOnly = allocateGoodThenFallback(base, fallback, reserved);
		const additions: Array<{
			key: string;
			char: string;
			readings: string[];
			reason: string;
			newPathsExcluded: number;
		}> = [];
		for (const key of initials) {
			const relevant = (pools: FallbackPools) =>
				new Map(
					[...pools].filter(([code]) => code.endsWith(key.toUpperCase())),
				);
			const localBase = relevant(base),
				localFallback = relevant(fallback);
			const before = allocateGoodThenFallback(
				localBase,
				localFallback,
				reserved,
			);
			let bestScore = score(before),
				bestId = "",
				chosen: FallbackPools | undefined;
			// 用户举例的 rV→认识作为定向一字提案，仍须通过本读音映射和质量资格。
			const target = schema !== "snow_huandao" && key === "v" ? "v:识" : "";
			for (const id of [...byChar.keys()]
				.filter((id) => id.startsWith(key + ":") && !existing.has(id))
				.sort()) {
				if (target && id !== target) continue;
				const proposal = combine(localFallback, byChar.get(id)!);
				const result = allocateGoodThenFallback(localBase, proposal, reserved),
					candidateScore = score(result);
				const realizesTarget =
					target && result.selected.get("rV")?.word === "认识";
				if (realizesTarget || better(candidateScore, bestScore)) {
					bestScore = candidateScore;
					bestId = id;
					chosen = proposal;
				}
			}
			if (bestId && chosen) {
				fallback = combine(fallback, chosen);
				const char = bestId.split(":")[1],
					readings = [...roleReadings.get(bestId)!].sort();
				if (readings.some((reading) => encode(reading)[0] !== key))
					throw new Error(`同键读音检查失败：${schema}/${bestId}`);
				additions.push({
					key,
					char,
					readings,
					reason: target
						? "user-example-rV-recognition"
						: "fill-unassigned-good-word-slots",
					newPathsExcluded: [...byChar.get(bestId)!.keys()].filter(
						(code) => !base.has(code),
					).length,
				});
			}
		}
		const beforeExpansion = allocateGoodThenFallback(base, fallback, reserved);
		const targets = new Set(
			[...initials].flatMap((a) =>
				[...initials].map((b) => a + b.toUpperCase()),
			),
		);
		const locked =
			schema === "snow_huandao"
				? new Map<string, string>()
				: new Map([["rV", "认识"]]);
		const expanded = fill441
			? fillConnectorRoles(
					base,
					fallback,
					byChar,
					new Set([
						...existing,
						...additions.map((row) => `${row.key}:${row.char}`),
					]),
					reserved,
					targets,
					(step) =>
						console.log(`${schema}: +${step.role} → ${step.covered}/441`),
					locked,
				)
			: null;
		if (expanded) {
			fallback = expanded.pools;
			for (const id of expanded.addedRoles) {
				const [key, char] = id.split(":");
				additions.push({
					key,
					char,
					readings: [...roleReadings.get(id)!].sort(),
					reason: "fill-441-after-one-character",
					newPathsExcluded: [...byChar.get(id)!.keys()].filter(
						(code) => !base.has(code),
					).length,
				});
			}
		}
		const coveragePlan = expanded?.plan ?? beforeExpansion;
		const beforeWordSetAdditions = additions.map((row) => ({ ...row }));
		const wordSetOptimization = optimizeWordSets
			? optimizeConnectorWordSets(
					base,
					fixedFallback,
					byChar,
					new Set(additions.map((row) => `${row.key}:${row.char}`)),
					schema === "snow_huandao" ? new Set() : new Set(["v:识"]),
					reserved,
					targets,
					locked,
					(step) =>
						console.log(
							`${schema}: ${step.removed} → ${step.added}; full wordset=${step.words}, weight sum=${step.weightSum}`,
						),
				)
			: null;
		if (wordSetOptimization) {
			const previous = new Map(
				additions.map((row) => [`${row.key}:${row.char}`, row]),
			);
			additions.splice(0);
			for (const id of wordSetOptimization.selectedRoles) {
				const [key, char] = id.split(":");
				additions.push(
					previous.get(id) ?? {
						key,
						char,
						readings: [...roleReadings.get(id)!].sort(),
						reason: "whole-two-character-wordset-frequency",
						newPathsExcluded: [...byChar.get(id)!.keys()].filter(
							(code) => !base.has(code),
						).length,
					},
				);
			}
			for (const key of initials)
				if (
					additions.filter((row) => row.key === key).length !==
					beforeWordSetAdditions.filter((row) => row.key === key).length
				)
					throw new Error(`${schema}/${key}：整批词优化改变了逐键字数预算`);
		}
		const plan = wordSetOptimization?.plan ?? coveragePlan;
		const words = new Set([...plan.selected.values()].map((row) => row.word));
		if (
			[...words].some(
				(word) => reserved.has(word) || excludedFallbackWords.has(word),
			)
		)
			throw new Error(`${schema}：[ 或弱词泄漏`);
		for (const [code, row] of baseline.selected)
			if (!plan.selected.has(code) || !words.has(row.word))
				throw new Error(`${schema}：丢失初始好词 ${code}/${row.word}`);
		if (
			!fill441 &&
			new Set(additions.map((row) => row.key)).size !== additions.length
		)
			throw new Error(`${schema}：每键新增超过一字`);
		if (
			new Set(additions.map((row) => `${row.key}:${row.char}`)).size !==
			additions.length
		)
			throw new Error(`${schema}：新增字重复计数`);
		for (const row of additions)
			if (row.readings.some((reading) => encode(reading)[0] !== row.key))
				throw new Error(`${schema}：后续新增字的本读音与物理键不符`);
		if (schema !== "snow_huandao" && plan.selected.get("rV")?.word !== "认识")
			throw new Error(`${schema}：rV 定向提案未实现「认识」`);
		const rows = [...initials].flatMap((a) =>
			[...initials].map((b) => {
				const code = a + b.toUpperCase(),
					selected = plan.selected.get(code);
				return {
					code,
					current: current.get(code) ?? null,
					baseline: baseline.selected.get(code)?.word ?? null,
					existingRolesOnly: existingOnly.selected.get(code)?.word ?? null,
					proposed: selected?.word ?? null,
					weight: selected?.weight ?? null,
					source: selected
						? selected.fallback
							? "fallback"
							: "original-good"
						: "unresolved-keep-natural",
					candidates: plan.options.get(code) ?? [],
					currentReservedByBracket: reserved.has(current.get(code) ?? ""),
				};
			}),
		);
		const metrics = (result: typeof plan) => ({
			unique: result.selected.size,
			oneCovered: [...result.selected.keys()].filter(
				(code) => code.length === 2,
			).length,
			unresolved: result.unresolved.length,
		});
		const connectionFirsts = [...plan.selected].map(([code, row]) => ({
			code,
			word: row.word,
			weight: row.weight,
			source: row.fallback ? "fallback" : "original-good",
		}));
		const result = {
			schema,
			status: optimizeWordSets
				? "offline-full-wordset-frequency-proposal"
				: fill441
					? "offline-fill-441-proposal-excluding-bracket"
					: "offline-one-character-proposal-excluding-bracket",
			bracketFirsts: Object.fromEntries(bracketFirsts),
			reservedWords: [...reserved].sort(),
			additions,
			baseline: metrics(baseline),
			existingRolesOnly: metrics(existingOnly),
			proposed: metrics(plan),
			all441Filled: [...targets].every((code) => plan.selected.has(code)),
			wordSetOptimization: wordSetOptimization
				? {
						before: wordSetOptimization.before,
						after: wordSetOptimization.after,
						steps: wordSetOptimization.steps,
						converged: wordSetOptimization.converged,
						maxRounds: wordSetOptimization.maxRounds,
						beforeAdditions: beforeWordSetAdditions,
						beforeFirsts: [...coveragePlan.selected].map(([code, row]) => ({
							code,
							word: row.word,
							weight: row.weight,
						})),
						vocabulary: wordSetOptimization.vocabulary,
						perKey: wordSetOptimization.perKey,
						roleDetails: wordSetOptimization.roleDetails,
					}
				: null,
			lockedAssignments: fill441 ? Object.fromEntries(locked) : {},
			oneCharacterBeforeExpansion: metrics(beforeExpansion),
			expansionSteps: expanded?.steps ?? [],
			movedGoodSlots: plan.moved,
			unresolved: plan.unresolved.map((code) => ({
				code,
				current: current.get(code) ?? rawFirsts.get(code) ?? null,
			})),
			connectionFirsts,
			connectionWordsToReserveBeforeSsSsb: [...words].sort(),
			rows,
		};
		results.push(result);
		if (wordSetOptimization) {
			writeFileSync(
				join(out, `${schema}-per-key-wordsets.tsv`),
				[
					"大写键\t原新增字\t优化新增字\t整批词数前\t整批词数后\t权重和前\t权重和后\t新增高权重词示例\t失去的词示例",
					...wordSetOptimization.perKey.map((row) =>
						[
							row.key,
							row.beforeRoles.map((id) => id.split(":")[1]).join("、"),
							row.afterRoles.map((id) => id.split(":")[1]).join("、"),
							row.before.words,
							row.after.words,
							row.before.weightSum,
							row.after.weightSum,
							row.gainedExamples
								.map((v) => `${v.word}:${v.weight}`)
								.join(" / "),
							row.lostExamples.map((v) => `${v.word}:${v.weight}`).join(" / "),
						].join("\t"),
					),
				].join("\n") + "\n",
			);
			writeFileSync(
				join(out, `${schema}-role-vocabulary.tsv`),
				[
					"大写键\t连字\t原提案选用\t新提案选用\t二字词\t参考权重",
					...wordSetOptimization.roleDetails.flatMap((role) =>
						role.vocabulary.map((entry) =>
							[
								role.id[0].toUpperCase(),
								role.id.split(":")[1],
								role.before ? "是" : "否",
								role.after ? "是" : "否",
								entry.word,
								entry.weight,
							].join("\t"),
						),
					),
				].join("\n") + "\n",
			);
		}
		writeFileSync(
			join(out, `${schema}-one-fallback.json`),
			JSON.stringify(result, null, 2) + "\n",
		);
		writeFileSync(
			join(out, `${schema}-441.tsv`),
			[
				fill441
					? "编码\t当前首选\t先分配原有好词\t已有字补缺\t441桶提案\t参考权重\t来源\t候选"
					: "编码\t当前首选\t先分配原有好词\t已有字补缺\t一字版提案\t参考权重\t来源\t候选",
				...rows.map((row) =>
					[
						row.code,
						row.current ?? "",
						row.baseline ?? "",
						row.existingRolesOnly ?? "",
						row.proposed ?? "",
						row.weight ?? "",
						row.source,
						row.candidates.map((v) => `${v.word}:${v.weight}`).join(" / "),
					].join("\t"),
				),
			].join("\n") + "\n",
		);
		console.log(
			schema,
			JSON.stringify({
				baseline: result.baseline,
				existingRolesOnly: result.existingRolesOnly,
				proposed: result.proposed,
				additions: additions.map((row) => `${row.key}:${row.char}`),
				rV: rows.find((row) => row.code === "rV")?.proposed,
				bracketExcluded: reserved.size,
				movedGoodSlots: plan.moved.length,
			}),
		);
	}
	const report = {
		kind: "research-only-not-production-config",
		mode: optimizeWordSets
			? "full-wordset-frequency"
			: fill441
				? "fill-441"
				: "one-character",
		quality: { minimumGoodWordWeight, excluded: [...excludedFallbackWords] },
		limits: [
			"不运行 Rime，不修改默认字、[ 或生产字桶",
			"先冻结 [ 首选，再匹配现有好词，fallback 只从缺口增广；保留原好词集合和已覆盖槽位",
			fill441
				? "在一字版上继续补字，直到 441 或无可达增益；不放宽质量门槛"
				: "既有角色可用作后备；每键新增最多一字",
			"未解决入口保留自然输入并标记，不以生僻词虚报完成",
			"SS／SSB 在提案采纳后以最终连接首选保留集重算",
			"参考词典权重不是使用概率，覆盖不等于实际省键或误打改善",
			...(optimizeWordSets
				? [
						"固定每键后备字数，一换一选择提高全部可能二字词的去重参考权重和，非单独441首选评分；原角色不动",
						"全词集指标未应用原角色桶优先级或六候选截断，属于词库可构成潜力，不等于真实可达首选",
					]
				: []),
		],
		sources,
		results,
	};
	writeFileSync(
		join(out, "study.json"),
		JSON.stringify(report, null, 2) + "\n",
	);
	const markdown = [
		optimizeWordSets
			? "# 保持 441 的整批二字词选优"
			: fill441
				? "# 排除 [ 的 441 桶补齐实验"
				: "# 排除 [ 的每键一字补缺实验",
		"",
		"先匹配原有好词，再补缺；保留全部初始好词集合。只输出离线提案，不修改生产配置。",
		"",
		fill441
			? "|方案|原有好词 441 覆盖|已有字补缺|继续补字后|新字数|挪动好词入口|"
			: "|方案|原有好词 441 覆盖|已有字补缺|每键一字版|新字数|挪动好词入口|",
		"|---|---:|---:|---:|---:|---:|",
		...results.map(
			(row, i) =>
				`|${names[i]}|${row.baseline.oneCovered}|${row.existingRolesOnly.oneCovered}|${row.proposed.oneCovered}|${row.additions.length}|${row.movedGoodSlots.length}|`,
		),
		"",
		`\`[\` 的登记首选全局保留；排除请别／泣别及审阅的专名片段，候选权重至少 ${minimumGoodWordWeight}。未覆盖入口不清空、不硬补，只列入待审阅。`,
		"",
		"冰雪鹤道／冰雪鹤拼的 V 后备字定向采用「识」，检验 rV 是否能得到「认识」。其他键以新增 441 覆盖、全部已有入口覆盖、参考权重依次比较；不声称全局最优。",
		"",
		"各 JSON 保存实际匹配首选、候选、改位和未解列表；不是逐桶最高权重候选冒充匹配结果。SS／SSB 待采纳字桶后再避让最终 connectionWordsToReserveBeforeSsSsb。",
		fill441
			? "441 个目标槽已覆盖不表示全部二码核心都唯一。新增字在同键内逐步补缺，优先按覆盖增益而非总新增字数全局最小选择；保留原一字版字表。"
			: "",
		"",
	];
	if (optimizeWordSets) {
		markdown.push(
			"",
			"|方案|整批去重词数 前→后|参考权重和 前→后|≥十万词数 前→后|≥三十万词数 前→后|接受替换数|",
			"|---|---:|---:|---:|---:|---:|",
		);
		for (const [i, row] of results.entries()) {
			const change = row.wordSetOptimization!;
			markdown.push(
				`|${names[i]}|${change.before.words}→${change.after.words}|${change.before.weightSum}→${change.after.weightSum}|${change.before.atLeast100k}→${change.after.atLeast100k}|${change.before.atLeast300k}→${change.after.atLeast300k}|${change.steps.length}|`,
			);
		}
		markdown.push(
			"",
			"词集包含同键字能构成的全部合格二字词，同词跨读音与编码取最高权重一次。未模拟原桶遮挡和六项菜单截断，因此不能把整批词权重改善称为实测可达首选或省键改善。",
			"",
		);
	}
	writeFileSync(join(out, "report.md"), markdown.join("\n"));
	return report;
}
if (import.meta.main)
	runOneFallbackStudy(
		process.argv[2] ??
			rootPath("output/connector-one-fallback-bracket-excluded"),
		process.argv.includes("--fill-441"),
		process.argv.includes("--optimize-wordsets"),
	);
