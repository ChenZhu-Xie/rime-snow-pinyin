// 仅生成探针；真实 Rime 候选由 GitHub Actions 的双内核 Mira 验证。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { schemaSetting } from "./lib/desktop-shortcuts";
import { loadAuxiliarySemantics } from "./lib/auxiliary-semantics";
import { rootPath } from "./lib/paths";
import { connectorUpper } from "./lib/connector-keys";
import { exclusiveConnectorCode } from "./lib/connector-allocation";

export const auditSchemas = [
	"snow_hedao",
	"snow_hepin",
	"snow_huandao",
	"snow_chandao",
];

export function auditCodes(
	initials: string,
	alphabet: string,
	keys: string[],
	auxiliary: string,
) {
	const codes = new Set<string>();
	for (const first of initials) {
		for (const second of initials) {
			for (const aux of ["", ...auxiliary]) codes.add(first + second + aux);
		}
		for (const core of [
			first,
			...[...alphabet].map((second) => first + second),
		]) {
			for (const key of keys) codes.add(core + connectorUpper(key));
		}
	}
	return [...codes];
}

export function candidateAudit(schema: string) {
	if (!auditSchemas.includes(schema))
		throw new Error(`不支持的 21×26 方案：${schema}`);
	const file = `${schema}.schema.yaml`;
	const initials = schemaSetting(file, "speller/initials") as string;
	const alphabet = [
		...new Set(
			(schemaSetting(file, "speller/alphabet") as string).match(/[a-z;,./]/g),
		),
	].join("");
	const settings = JSON.parse(
		readFileSync(rootPath("config/connector-trial.json"), "utf8"),
	).schemas[schema];
	const keys = Object.keys(settings.keys).filter((key) =>
		/^[a-z;/]$/.test(key),
	);
	const auxiliary = loadAuxiliarySemantics("21x26").shapeKeysByMeaning;
	const physicalCodes = auditCodes(initials, alphabet, keys, auxiliary);
	const entries = readFileSync(
		rootPath(`lua/snow/shortcut_owners/${schema}.txt`),
		"utf8",
	)
		.trim()
		.split(/\r?\n/)
		.map((line) => line.split("\t"))
		.filter(([code]) => physicalCodes.includes(code));
	const owners = Object.fromEntries(
		entries.map(([code, word]) => [word, code]),
	);
	if (Object.keys(owners).length !== entries.length)
		throw new Error(`${schema}：短码归属重复`);
	const connectorFirsts = new Map(
		readFileSync(rootPath(`lua/snow/connector_firsts/${schema}.txt`), "utf8")
			.trim()
			.split(/\r?\n/)
			.map((line) => {
				const [code, word] = line.split("\t");
				return [code, word] as const;
			}),
	);
	// SU + Shift + 连接键已是四次按键；未索引的自然追加不强求与短码互斥。
	// 已索引长入口仍严格验证既定首选，不把默认拼接误当作已选优的连接词。
	const codes = physicalCodes.filter(
		(code) => !/^[a-z;,./]{2}[A-Z:?]$/u.test(code) || connectorFirsts.has(code),
	);
	const connections = [...connectorFirsts].filter(([code]) =>
		codes.includes(code),
	);
	const cross = entries.filter(
		([code, word]) =>
			/^[a-z;/]+$/.test(code) &&
			connections.some(
				([connection, value]) =>
					exclusiveConnectorCode(connection) && value === word,
			),
	);
	if (cross.length)
		throw new Error(
			`${schema}：连接首选与 SS／SSB 重复：${JSON.stringify(cross)}`,
		);
	const patch = {
		"translator/enable_user_dict": false,
		"translator/enable_schema_user_dict": false,
	};
	return {
		schema,
		source_dir: rootPath(),
		script: `short_word_owners = {\n${Object.entries(owners)
			.map(
				([word, code]) =>
					`[${JSON.stringify(word)}] = ${JSON.stringify(code)},`,
			)
			.join(
				"\n",
			)}\n}\nconnector_words = {\n${[...new Set([...connectorFirsts].filter(([code]) => exclusiveConnectorCode(code)).map(([, word]) => word))].map((word) => `[${JSON.stringify(word)}] = true,`).join("\n")}\n}`,
		deploy: {
			shenyun_shortcut_collision: {
				patch,
				tests: codes.map((code) => ({
					send: code,
					assert: connectorFirsts.has(code)
						? `(commit == nil and cand[1] ~= nil and cand[1].text == ${JSON.stringify(connectorFirsts.get(code))}) or error(${JSON.stringify(`connection ${code} expected ${connectorFirsts.get(code)}, got `)} .. tostring(cand[1] and cand[1].text))`
						: (/[A-Z:?]$/.test(code)
								? `(cand[1] == nil or short_word_owners[cand[1].text] == nil or short_word_owners[cand[1].text]:match("^[a-z;/]+$") == nil)`
								: `(cand[1] == nil or (not connector_words[cand[1].text] and (short_word_owners[cand[1].text] == nil or short_word_owners[cand[1].text] == ${JSON.stringify(code)})))`) +
							` or error(${JSON.stringify(`short-word collision at ${code}: `)} .. tostring(cand[1] and cand[1].text) .. " owner=" .. tostring(cand[1] and short_word_owners[cand[1].text]))`,
				})),
			},
			shenyun_shortcut_ownership: {
				patch,
				tests: entries.map(([code, word]) => ({
					send: code,
					assert: `(cand[1] ~= nil and cand[1].text == ${JSON.stringify(word)}) or error(${JSON.stringify(`shortcut owner ${code} expected ${word}, got `)} .. tostring(cand[1] and cand[1].text))`,
				})),
			},
		},
	};
}

if (import.meta.main) {
	const [schema, destination] = process.argv.slice(2);
	if (!schema || !destination)
		throw new Error(
			"用法：bun scripts/generate-shenyun-candidate-audit.ts <21×26 schema_id> <输出文件>",
		);
	const spec = candidateAudit(schema);
	const path = resolve(destination);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(spec, null, 2)}\n`);
	console.log(
		`${schema}：${spec.deploy.shenyun_shortcut_collision.tests.length} 个入口，${spec.deploy.shenyun_shortcut_ownership.tests.length} 个固顶归属。`,
	);
}
