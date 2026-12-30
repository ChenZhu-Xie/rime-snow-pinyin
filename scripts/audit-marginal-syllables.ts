import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { SpellingAlgebra } from "./lib/algebra";
import {
	productionCharacterCodes,
	type BenchmarkSchemeId,
} from "./lib/benchmark-schemes";
import { readDictionary } from "./lib/dictionary";
import { rootPath } from "./lib/paths";
import { SYLLABLE_PATTERNS } from "./lib/pinyin-validation";

export const marginalAuditSchemas = [
	"snow_liandao",
	"snow_zhudao",
	"snow_zhupin",
	"snow_liudao",
	"snow_chandao",
] as const;

// 只选词典已有的字音。探针枚举合法路径及待核拆分，不修改字音权重或预设首选。
export const colloquialReadings = [
	["诶", "ei2"],
	["诶", "ê5"],
	["誒", "ei2"],
	["欸", "ei2"],
	["嗯", "ng4"],
	["呒", "m2"],
	["呣", "m2"],
	["哼", "hng5"],
	["噷", "hm5"],
	["得", "dei3"],
	["嗲", "dia3"],
	["俩", "lia3"],
	["咯", "lo5"],
	["扽", "den4"],
	["这", "zhei4"],
] as const;

export function auditMarginalSyllables() {
	const dictionary = readDictionary(rootPath("snow_pinyin.dict.yaml"));
	const rows = dictionary
		.filter(
			([text, reading]) =>
				/^\p{Script=Han}$/u.test(text) && /^[a-zê]+[1-5]$/u.test(reading),
		)
		.map(([text, reading, weight]) => ({
			text,
			reading,
			weight: Number(weight) || 0,
		}));
	const frozen = JSON.parse(
		readFileSync(rootPath("docs/shenyun-10aaf1dda23f-mapping.json"), "utf8"),
	) as {
		codes: Record<string, string>;
		derivedSyllables: string[];
	};
	const common = new Set(
		Object.keys(frozen.codes).filter(
			(s) => !frozen.derivedSyllables.includes(s),
		),
	);
	const outside = [...new Set(rows.map((row) => row.reading.slice(0, -1)))]
		.filter((s) => !common.has(s))
		.sort();
	const inventory = outside.map((syllable) => ({
		syllable,
		readings: [
			...new Set(
				rows
					.filter((row) => row.reading.slice(0, -1) === syllable)
					.map((row) => row.reading),
			),
		].sort(),
		characters: rows
			.filter((row) => row.reading.slice(0, -1) === syllable)
			.sort((a, b) => b.weight - a.weight)
			.filter(
				(row, i, values) => values.findIndex((r) => r.text === row.text) === i,
			)
			.slice(0, 8),
	}));
	const schemas = Object.fromEntries(
		marginalAuditSchemas.map((schema) => {
			const { key } = SYLLABLE_PATTERNS.find((s) => s.schema === schema)!;
			const algebra = new SpellingAlgebra(
				rootPath(schema + ".schema.yaml"),
				key,
				{ derive: false },
			);
			const fixed = new Map(
				readFileSync(rootPath(schema + ".fixed.txt"), "utf8")
					.split(/\r?\n/u)
					.filter((line) => !line.startsWith("#") && line.includes("\t"))
					.map((line) => line.split("\t") as [string, string]),
			);
			const codesByReading = new Map(
				[...new Set(rows.map((row) => row.reading))].map((reading) => [
					reading,
					algebra.apply(reading),
				]),
			);
			const encoded = rows.map((row) => ({
				...row,
				code: codesByReading.get(row.reading)!,
			}));
			const targets = colloquialReadings.map(([text, reading]) => {
				const entry = rows.find(
					(r) => r.text === text && r.reading === reading,
				);
				if (!entry) throw new Error(`词典缺少待核字音：${text} ${reading}`);
				const code = algebra.apply(reading);
				const codes = productionCharacterCodes(
					schema.slice(5) as BenchmarkSchemeId,
					text,
					reading,
				).map((r) => r.code);
				const competitors = new Map<string, (typeof encoded)[number]>();
				for (const row of encoded.filter((r) => r.code === code)) {
					if ((competitors.get(row.text)?.weight ?? -1) < row.weight)
						competitors.set(row.text, row);
				}
				return {
					...entry,
					code,
					fixed: fixed.get(code)?.split(" ")[0] ?? null,
					codes,
					competitors: [...competitors.values()]
						.sort((a, b) => b.weight - a.weight)
						.slice(0, 8),
				};
			});
			return [schema, { targets }];
		}),
	);
	return { commonSyllables: common.size, inventory, schemas };
}

export function marginalProbeCases(audit = auditMarginalSyllables()) {
	return {
		contract: "marginal-syllables-diagnostic-v1",
		definition:
			"逐请求空学习库采集；含现有路径及诶／誒待核拆分的四辅前缀，不预设首选。",
		schemas: Object.fromEntries(
			Object.entries(audit.schemas).map(([schema, { targets }]) => {
				const codes = new Set(
					targets.flatMap((target) =>
						target.codes.filter((code) => code.length <= 8),
					),
				);
				for (const target of targets.filter((t) => "诶誒".includes(t.text))) {
					// 讠／言各取两笔，矣取前两笔；21×26 形辅与 21×21 按形义互换。
					const shape =
						schema === "snow_chandao"
							? target.text === "诶"
								? "oaao"
								: "oeao"
							: target.text === "诶"
								? "oaao"
								: "ovao";
					for (let length = 1; length <= shape.length; length++)
						codes.add(target.code + shape.slice(0, length));
				}
				return [
					schema,
					{
						codes: [...codes].sort(),
						rankTargets: [...new Set(targets.map((t) => t.text))],
					},
				];
			}),
		),
	};
}

if (import.meta.main) {
	const output = resolve(
		process.argv[2] ?? rootPath("output/marginal-syllables"),
	);
	mkdirSync(output, { recursive: true });
	const audit = auditMarginalSyllables();
	writeFileSync(
		resolve(output, "audit.json"),
		JSON.stringify(audit, null, 2) + "\n",
	);
	const casesPath = resolve(process.argv[3] ?? resolve(output, "probes.json"));
	mkdirSync(dirname(casesPath), { recursive: true });
	writeFileSync(
		casesPath,
		JSON.stringify(marginalProbeCases(audit), null, 2) + "\n",
	);
	console.log(
		`Common399 之外 ${audit.inventory.length} 种拼写；${marginalAuditSchemas.length} 套布局审计写入 ${output}，候选请求写入 ${casesPath}`,
	);
}
