import { readFileSync } from "node:fs";
import { dataPath } from "./paths";

const columns = ["snow_hedao", "snow_hepin", "snow_huandao"];
export function readShortcuts(file: string, schema: string) {
	const column = columns.indexOf(schema);
	if (column < 0) throw new Error(schema);
	const result = new Map<string, string>();
	for (const line of readFileSync(dataPath(file), "utf8").split(/\r?\n/)) {
		if (!line || line.startsWith("#")) continue;
		const [code, ...values] = line.split("\t");
		const word = values.length === 1 ? values[0] : values[column];
		if (!word || result.has(code)) throw new Error(file + ": " + line);
		if (word !== "-") result.set(code, word);
	}
	return result;
}
