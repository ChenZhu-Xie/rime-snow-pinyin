// 八套双拼的单字 [ 路由；系统词按实际读音共享，运行时合并用户学习。
import {
	createReadStream,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { createInterface } from "node:readline";
import {
	pronunciationCodes,
	type BenchmarkSchemeId,
} from "./lib/benchmark-schemes";
import { readDictionary } from "./lib/dictionary";
import { rootPath } from "./lib/paths";

export const bracketSchemas: Record<string, BenchmarkSchemeId> = {
	snow_landao: "oc21-shape",
	snow_lanpin: "oc21-tone",
	snow_liandao: "liandao",
	snow_jiandao: "classic-shape",
	snow_sanpin: "classic-tone",
	snow_hedao: "rc26-shape",
	snow_hepin: "rc26-tone",
	snow_huandao: "huandao",
};

export function bracketSingleCodes(
	id: BenchmarkSchemeId,
	character: string,
	reading: string,
) {
	const codes = pronunciationCodes(id, character, [reading], {
		singleAuxiliaryLimit: id.endsWith("tone") ? Infinity : 4,
	}).map((row) => row.code);
	return [...new Set(codes)]
		.sort()
		.filter((code, index, all) => !all[index + 1]?.startsWith(code));
}

if (import.meta.main) {
	const check = process.argv.includes("--check");
	const only = process.argv
		.find((arg) => arg.startsWith("--schema="))
		?.slice(9);
	if (only && !bracketSchemas[only]) throw new Error(`Unknown schema ${only}`);
	const directory = rootPath("lua/snow/brackets");
	if (!check) mkdirSync(directory, { recursive: true });
	const write = (name: string, content: string) => {
		const path = `${directory}/${name}.txt`;
		if (check) {
			if (readFileSync(path, "utf8").replaceAll("\r\n", "\n") !== content)
				throw new Error(`Regenerate ${name}`);
		} else writeFileSync(path, content);
	};
	const words = new Map<string, number>();
	for (const dict of ["base", "ext", "tencent", "user"]) {
		for await (const line of createInterface({
			input: createReadStream(rootPath(`snow_pinyin.${dict}.dict.yaml`)),
			crlfDelay: Infinity,
		})) {
			const [word, reading, rawWeight] = line.split("\t");
			if (!/^\p{Script=Han}{2}$/u.test(word ?? "") || !reading) continue;
			const [first, last, extra] = reading.split(" ");
			if (
				extra ||
				!/^[a-zê]+[1-5]$/u.test(first) ||
				!(
					(word.endsWith("是") && last === "shi4") ||
					(word.endsWith("上") && last === "shang4")
				)
			)
				continue;
			const key = `${first}\t${word}\t${last}`;
			words.set(key, Math.max(words.get(key) ?? 0, Number(rawWeight) || 0));
		}
	}
	write(
		"words",
		"# first\tword\tlast\tweight\n" +
			[...words]
				.sort(([a], [b]) => a.localeCompare(b, "en"))
				.map(([key, weight]) => `${key}\t${weight}`)
				.join("\n") +
			"\n",
	);
	const characters = readDictionary(rootPath("snow_pinyin.dict.yaml"));
	for (const [schema, id] of Object.entries(bracketSchemas)) {
		if (only && schema !== only) continue;
		const tails = ["shi4", "shang4"].map(
			(reading) =>
				pronunciationCodes(id, reading === "shi4" ? "是" : "上", [
					reading,
				]).find((row) => row.mainLength === 2 && row.auxiliaryLength === 0)
					?.code,
		);
		if (tails.some((code) => !code))
			throw new Error(`${schema}: missing tail code`);
		const records = new Map<string, Set<string>>();
		for (const [character, reading] of characters) {
			if (
				!/^\p{Script=Han}$/u.test(character) ||
				!/^[a-zê]+[1-5]$/u.test(reading ?? "")
			)
				continue;
			const ordinary = pronunciationCodes(id, character, [reading]);
			const sound = ordinary.find(
				(row) => row.mainLength === 2 && row.auxiliaryLength === 0,
			)?.code;
			if (!sound) continue;
			for (const code of bracketSingleCodes(id, character, reading)) {
				const key = `${code}\t${reading}\t${sound.slice(0, 2)}${tails[0]}\t${sound.slice(0, 2)}${tails[1]}`;
				const values = records.get(key) ?? new Set<string>();
				values.add(character);
				records.set(key, values);
			}
		}
		write(
			schema,
			"# code leaf\treading\tcharacters\tshi standard\tshang standard\n" +
				[...records]
					.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
					.map(([key, chars]) => {
						const [code, reading, shi, shang] = key.split("\t");
						return `${code}\t${reading}\t${[...chars].sort().join("")}\t${shi}\t${shang}`;
					})
					.join("\n") +
				"\n",
		);
		console.log(`${schema}: ${records.size} single-reading leaves`);
	}
}
