import { connectorFileKey } from "./connector-keys";
import { execFileSync } from "node:child_process";
import { statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const bracketSchemas = [
	"snow_landao",
	"snow_lanpin",
	"snow_liandao",
	"snow_zhudao",
	"snow_zhupin",
	"snow_liudao",
	"snow_jiandao",
	"snow_sanpin",
];

export function runtimeAssetFiles(source: string, schema?: string): string[] {
	const settings = JSON.parse(
		readFileSync(join(source, "config/connector-trial.json"), "utf8"),
	) as {
		schemas: Record<string, { keys: Record<string, { singleOnly?: boolean }> }>;
	};
	const files = bracketSchemas.map((id) => `lua/snow/brackets/${id}.txt`);
	if (!schema || bracketSchemas.includes(schema))
		files.push("lua/snow/brackets/words.txt");
	for (const id of bracketSchemas)
		files.push(`lua/snow/sbb_candidates/${id}.txt`);
	for (const [id, config] of Object.entries(settings.schemas)) {
		files.push("lua/snow/connector_firsts/" + id + ".txt");
		for (const key of Object.keys(config.keys))
			files.push(`lua/snow/connectors/${id}_${connectorFileKey(key)}.txt`);
		if (config.keys["["]?.singleOnly)
			files.push(`lua/snow/connectors/${id}_single.txt`);
	}
	return files.filter(
		(name) =>
			!schema ||
			name === "lua/snow/brackets/words.txt" ||
			name.includes(`/${schema}.`) ||
			name.includes(`/${schema}_`),
	);
}

export function prepareRuntimeAssets(
	source: string,
	schema?: string,
	force = false,
) {
	const assets = runtimeAssetFiles(source, schema);
	for (const [generator, ...directories] of [
		["generate-brackets.ts", "/brackets/"],
		["generate-sbb-candidates.ts", "/sbb_candidates/"],
		["generate-connectors.ts", "/connectors/", "/connector_firsts/"],
	]) {
		const files = assets.filter((name) =>
			directories.some((directory) => name.includes(directory)),
		);
		if (
			!files.length ||
			(!force &&
				files.every((name) => {
					const stat = statSync(join(source, name), { throwIfNoEntry: false });
					return stat?.isFile() && stat.size > 0;
				}))
		)
			continue;
		execFileSync(
			process.execPath,
			[
				join(source, "scripts", generator),
				...(schema ? [`--schema=${schema}`] : []),
			],
			{
				cwd: source,
				stdio: "inherit",
				windowsHide: true,
			},
		);
	}
}
