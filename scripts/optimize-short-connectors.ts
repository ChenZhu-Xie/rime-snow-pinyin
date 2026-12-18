// 只优化441个单声母连接首选；长入口不占词、不参与后备字目标。
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { SpellingAlgebra } from "./lib/algebra";
import { rootPath } from "./lib/paths";
import { qualifiedConnectorFallback } from "./lib/connector-first-choices";
import {
	shortConnectorOrder,
	highestWeightShortAssignment,
	optimizeShortConnectorRoles,
	type ShortConnectorWord,
} from "./lib/connector-short-optimization";

type Role = { char: string; side: "post"; readings: string[] };
type Word = ShortConnectorWord & { reading: string };
type Reference = {
	version: number;
	contract: string;
	sources: Record<string, string>;
	schemas: Record<
		string,
		{
			candidateRoles: Record<string, Role>;
			originalRoles: string[];
			baseline: Record<string, Word>;
			previousFirsts: Record<string, Word>;
			previousFallbackRoles: string[];
			bracketFirsts: Record<string, string>;
		}
	>;
};
const initials = "bpmfdtnlgkhjqwvxrzcsy";
const schemas = ["snow_hedao", "snow_hepin", "snow_huandao"];
const names = ["冰雪鹤道", "冰雪鹤拼", "冰雪鹮道"];
const referenceFile = "config/connector-short-baseline.json";

export function optimizeShortConnectors(
	destination: string,
	apply = false,
	check = false,
) {
	const out = resolve(destination);
	mkdirSync(out, { recursive: true });
	const hashes: Record<string, string> = {};
	const read = (file: string) => {
		const text = readFileSync(rootPath(file), "utf8").replaceAll("\r\n", "\n");
		hashes[file] = createHash("sha256").update(text).digest("hex");
		return text;
	};
	const config = JSON.parse(read("config/connector-trial.json"));
	const firstConfig = JSON.parse(read("config/connector-first-choices.json"));
	const reviewed = JSON.parse(read("scripts/data/connector-review-roles.json"))
		.roles as { char: string; readings: string[] }[];
	const lexicon = new Map<
		string,
		{ word: string; weight: number; readings: string[] }
	>();
	for (const dict of ["base", "ext", "tencent", "user"]) {
		for (const line of read(`snow_pinyin.${dict}.dict.yaml`).split("\n")) {
			const [word, reading, rawWeight] = line.split("\t"),
				weight = Number(rawWeight);
			if (
				!reading ||
				!qualifiedConnectorFallback(word, weight, dict === "base")
			)
				continue;
			const readings = reading.split(" ");
			if (readings.length !== 2) continue;
			const id = word + "\t" + reading,
				old = lexicon.get(id);
			if (!old || weight > old.weight)
				lexicon.set(id, { word, weight, readings });
		}
	}
	const existingReference = existsSync(rootPath(referenceFile));
	if (check && !existingReference) throw new Error("缺少短连接质量基准");
	const reference: Reference = existingReference
		? JSON.parse(read(referenceFile))
		: {
				version: 1,
				contract:
					"441 short uppercase entries only; per-slot dictionary weight never below current-role short-only optimum; preserve bracket firsts and rV recognition; minimize extra role bindings",
				sources: {},
				schemas: {},
			};
	const summary: any[] = [];
	for (const schema of schemas) {
		read(`${schema}.schema.yaml`);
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
		let ref = reference.schemas[schema];
		if (!ref) {
			const originalRoles = new Set<string>(),
				candidates = new Map<string, Role>();
			const addRole = (
				key: string,
				role: { char: string; readings: string[] },
				original = false,
			) => {
				const id = `${key}:${role.char}`;
				if (original) originalRoles.add(id);
				const readings = new Set(candidates.get(id)?.readings ?? []);
				for (const reading of role.readings)
					if (encode(reading)[0] === key) readings.add(reading);
				if (readings.size)
					candidates.set(id, {
						char: role.char,
						side: "post",
						readings: [...readings].sort(),
					});
			};
			for (const key of initials)
				for (const role of keys[key].roles) addRole(key, role, true);
			for (const key of initials) {
				for (const role of keys[key].fallbackRoles ?? []) addRole(key, role);
				for (const role of reviewed) addRole(key, role);
			}
			ref = reference.schemas[schema] = {
				candidateRoles: Object.fromEntries(
					[...candidates].sort(([a], [b]) => shortConnectorOrder(a, b)),
				),
				originalRoles: [...originalRoles].sort(),
				baseline: {},
				previousFirsts: {},
				previousFallbackRoles: [...initials].flatMap((key) =>
					(keys[key].fallbackRoles ?? []).map(
						(role: Role) => key + ":" + role.char,
					),
				),
				bracketFirsts: Object.fromEntries(
					Object.entries(firstConfig.schemas[schema].firsts).filter(([code]) =>
						code.endsWith("["),
					),
				) as Record<string, string>,
			};
		}
		const bracketWords = new Set(Object.values(ref.bracketFirsts));
		const codes = [...initials].flatMap((a) =>
			[...initials].map((b) => a + b.toUpperCase()),
		);
		const pools = new Map(codes.map((code) => [code, [] as Word[]]));
		const byTail = new Map<string, [string, Role][]>();
		for (const [id, role] of Object.entries(ref.candidateRoles)) {
			const entries = byTail.get(role.char) ?? [];
			entries.push([id, role]);
			byTail.set(role.char, entries);
		}
		for (const entry of lexicon.values()) {
			if (bracketWords.has(entry.word)) continue;
			const first = encode(entry.readings[0]);
			if (!/^[bpmfdtnlgkhjqwvxrzcsy][a-z]$/u.test(first)) continue;
			for (const [id, role] of byTail.get([...entry.word][1]) ?? []) {
				if (!role.readings.includes(entry.readings[1])) continue;
				const code = first[0] + id[0].toUpperCase();
				if (
					schema !== "snow_huandao" &&
					(code === "rV") !== (entry.word === "认识")
				)
					continue;
				pools.get(code)!.push({
					word: entry.word,
					weight: entry.weight,
					role: id,
					reading: entry.readings[1],
				});
			}
		}
		if (!Object.keys(ref.baseline).length) {
			const currentRoles = new Map<string, Set<string>>();
			for (const key of initials)
				for (const role of [
					...keys[key].roles,
					...(keys[key].fallbackRoles ?? []),
				]) {
					const id = key + ":" + role.char,
						readings = currentRoles.get(id) ?? new Set<string>();
					for (const reading of role.readings) readings.add(reading);
					currentRoles.set(id, readings);
				}
			const baseline = highestWeightShortAssignment(
				new Map(
					[...pools].map(([code, rows]) => [
						code,
						rows.filter((row) => currentRoles.get(row.role)?.has(row.reading)),
					]),
				),
			);
			if (baseline.size !== 441)
				throw new Error(`${schema} 原短入口基准不足441`);
			ref.baseline = Object.fromEntries(baseline);
			for (const [code, rows] of pools) {
				const word = firstConfig.schemas[schema].firsts[code];
				const previous = rows
					.filter((row) => row.word === word)
					.sort((a, b) => b.weight - a.weight)[0];
				if (!previous)
					throw new Error(`${schema}/${code} 旧首选不可核验：${word}`);
				ref.previousFirsts[code] = previous;
			}
		}
		const freeRoles = new Set([
			...ref.originalRoles,
			...[...initials].map((key) => `${key}:${keys[key].default}`),
		]);
		const { selectedRoles, selected } = optimizeShortConnectorRoles(
			pools,
			new Map(Object.entries(ref.baseline)),
			freeRoles,
		);
		const used = new Set([...selected.values()].map((row) => row.role));
		const beforeRoles = ref.previousFallbackRoles;
		for (const key of initials) {
			keys[key].fallbackRoles = [...used]
				.filter((id) => id[0] === key)
				.sort((a, b) => {
					const ai = ref.previousFallbackRoles.indexOf(a),
						bi = ref.previousFallbackRoles.indexOf(b);
					return (
						(ai < 0 ? Infinity : ai) - (bi < 0 ? Infinity : bi) ||
						shortConnectorOrder(a, b)
					);
				})
				.flatMap((id) => {
					const role = ref.candidateRoles[id],
						original = keys[key].roles.find(
							(row: Role) => row.char === role.char,
						);
					const readings = role.readings.filter(
						(reading) => !original?.readings.includes(reading),
					);
					return readings.length ? [{ ...role, readings }] : [];
				});
		}
		firstConfig.schemas[schema].firsts = Object.fromEntries(
			[
				...Object.entries(ref.bracketFirsts),
				...[...selected].map(([code, row]) => [code, row.word] as const),
			].sort(([a], [b]) => shortConnectorOrder(a, b)),
		);
		for (const [code, row] of selected)
			if (
				row.weight <
				Math.max(ref.baseline[code].weight, ref.previousFirsts[code].weight)
			)
				throw new Error(`${schema}/${code} 首选质量退化`);
		const newRoles = [...used].filter((id) => !freeRoles.has(id)).sort();
		const stats = {
			schema,
			covered: selected.size,
			unique: new Set([...selected.values()].map((row) => row.word)).size,
			minimumWeight: Math.min(
				...[...selected.values()].map((row) => row.weight),
			),
			previousWeight: Object.values(ref.previousFirsts).reduce(
				(sum, row) => sum + row.weight,
				0,
			),
			baselineWeight: Object.values(ref.baseline).reduce(
				(sum, row) => sum + row.weight,
				0,
			),
			weight: [...selected.values()].reduce((sum, row) => sum + row.weight, 0),
			previousExtraRoles: beforeRoles.filter((id) => !freeRoles.has(id)).length,
			previousFallbackBindings: beforeRoles.length,
			extraRoles: newRoles.length,
			fallbackRoles: [...initials].reduce(
				(n, key) => n + keys[key].fallbackRoles.length,
				0,
			),
			removed: beforeRoles.filter((id) => !used.has(id)),
			newRoles,
			changed: [...selected]
				.filter(([code, row]) => row.word !== ref.previousFirsts[code].word)
				.map(([code, row]) => ({
					code,
					before: ref.previousFirsts[code].word,
					after: row.word,
					weight: row.weight,
				})),
			cJ: selected.get("cJ"),
		};
		summary.push(stats);
		writeFileSync(
			join(out, `${schema}-firsts.tsv`),
			"code\tword\tweight\tbaselineWord\tbaselineWeight\trole\n" +
				[...selected]
					.map(
						([code, row]) =>
							`${code}\t${row.word}\t${row.weight}\t${ref.baseline[code].word}\t${ref.baseline[code].weight}\t${row.role}`,
					)
					.join("\n") +
				"\n",
		);
		console.log(
			schema,
			JSON.stringify({ ...stats, changed: stats.changed.length }),
		);
	}
	if (!existingReference) reference.sources = hashes;
	const serialize = (data: unknown) => JSON.stringify(data, null, "\t") + "\n";
	for (const [file, data] of [
		["config/connector-trial.json", config],
		["config/connector-first-choices.json", firstConfig],
		[referenceFile, reference],
	] as const) {
		writeFileSync(join(out, file.split("/").at(-1)!), serialize(data));
		if (check && !isDeepStrictEqual(JSON.parse(read(file)), data))
			throw new Error(`短连接优化未同步：${file}`);
		if (apply) writeFileSync(rootPath(file), serialize(data));
	}
	writeFileSync(join(out, "summary.json"), serialize(summary));
	writeFileSync(
		join(out, "report.md"),
		[
			"# 单声母连接：逐槽质量底线与后备字删减",
			"",
			"仅优化441个单声母入口；两码核心的四键入口不占词、不驱动补字。保留原匹配字、默认追加字、单字[首选及鹤道／鹤拼rV→认识。逐槽词频不得低于原字表在仅短入口竞争下的最大覆盖、最大词频和分配；在此底线上尽量减少额外字绑定。字绑定按物理键＋汉字计数，原匹配字和默认字不计额外记忆。逐键覆盖搜索后检查全局词语唯一性并修复多音词竞争，不声称真实输入收益或全局最少字数。",
			"",
			"|方案|短入口|原额外字|优化后额外字|原生产首选词频和|仅短入口基准|本次首选词频和|",
			"|---|---:|---:|---:|---:|---:|---:|",
			...summary.map(
				(row, i) =>
					`|${names[i]}|${row.covered}|${row.previousExtraRoles}|${row.extraRoles}|${row.previousWeight}|${row.baselineWeight}|${row.weight}|`,
			),
			"",
		].join("\n"),
	);
	return summary;
}

if (import.meta.main) {
	const args = process.argv.slice(2),
		apply = args.includes("--apply"),
		check = args.includes("--check");
	if (apply && check) throw new Error("--apply 与 --check 不能同时使用");
	const output =
		args.find((arg) => arg.startsWith("--output-dir="))?.slice(13) ??
		rootPath("output/connector-short-first");
	optimizeShortConnectors(output, apply, check);
}
