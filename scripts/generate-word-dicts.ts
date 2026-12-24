// 从雾凇词库生成带声调的冰雪多字词典，未能确定的读音另存到 diff/。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve as resolvePath } from "node:path";
import { parseArgs } from "node:util";
import matter from "gray-matter";
import { readDictionary } from "./lib/dictionary";
import { ROOT, rootPath } from "./lib/paths";
import { getPinyin, initializePinyin } from "./lib/word-pinyin";
import { VERSION } from "./version";
import {
	neutralWordReadings,
	withNeutralReadings,
} from "./lib/neutral-readings";

function getIceFrequency() {
	const frequency = new Map<string, [string, number][]>();
	for (const [word, pinyin, freq] of readDictionary(
		rootPath("deps/rime-ice/cn_dicts/8105.dict.yaml"),
	)) {
		frequency.set(
			word,
			(frequency.get(word) ?? []).concat([[pinyin, parseInt(freq, 10)]]),
		);
	}
	// sort the list in each entry
	for (const [_, list] of frequency) {
		list.sort((a, b) => b[1] - a[1]);
	}
	return frequency;
}

function resolve(
	word: string,
	simp_list: string[],
	ref_list: string[],
	dict: Map<string, string[]>,
) {
	let resolved = true;
	const chars = [...word];
	const updatedList = ref_list.map((syllable, i) => {
		const char = chars[i];
		const simp = simp_list[i];
		const possible = dict.get(char);
		if (!possible) {
			resolved = false;
			return syllable;
		}
		if (syllable.startsWith(simp)) return syllable;
		if (possible.length === 1) return possible[0];
		const matching = possible.filter((p) => p.startsWith(simp));
		if (matching.length === 1) return matching[0];
		resolved = false;
		return syllable;
	});
	return [resolved, updatedList.join(" ")] as const;
}

function readIceDictionary(
	name: string,
	iceFrequency: Map<string, [string, number][]>,
) {
	const data: [string, string, string][] = [];

	for (const row of readDictionary(
		rootPath(`deps/rime-ice/cn_dicts/${name}.dict.yaml`),
	)) {
		let [word, simp_pinyin, frequency] = row;
		if (frequency === undefined) {
			// 特殊处理 tencent
			frequency = simp_pinyin;
			const normal_word = word.replace(/[·（）：–]/g, "");
			const simp_list = [...normal_word].map((c) => {
				const possible_list = iceFrequency.get(c);
				if (possible_list === undefined) {
					console.log(`Missing ${c}`);
					return "";
				}
				return possible_list[0][0];
			});
			simp_pinyin = simp_list.join(" ");
		}
		data.push([word, simp_pinyin, frequency]);
	}
	return data;
}

export function addExtraWords(
	determined: string[][],
	dict: Map<string, string[]>,
	known_words: Set<string>,
) {
	// 保留已发布的口语词及同音区内的原位置。雾凇收录同一读音后以雾凇为准。
	for (const [word, reading, weight, after] of readDictionary(
		rootPath("scripts/data/extra-words.tsv"),
	)) {
		if (known_words.has(word + reading)) continue;
		const codes = reading.split(" ");
		if (
			codes.length !== [...word].length ||
			[...word].some((ch, i) => !dict.get(ch)?.includes(codes[i])) ||
			!/^\d+$/u.test(weight)
		)
			throw new Error(`扩展词读音或权重无效：${word}`);
		const index = determined.findIndex(([text]) => text === after);
		determined.splice(index < 0 ? determined.length : index + 1, 0, [
			word,
			reading,
			weight,
		]);
		known_words.add(word + reading);
	}
}

function generate(
	name: string,
	dict: Map<string, string[]>,
	iceFrequency: Map<string, [string, number][]>,
	diagnostics: string | undefined,
) {
	const input = readIceDictionary(name, iceFrequency);
	// 自动注音可能只返回轻声。仅对已审阅的同音词恢复本调，兼读由 withNeutralReadings 追加。
	const originals = new Map(
		(name === "base" ? neutralWordReadings() : []).map(
			([word, neutral, original]) => [word, { neutral, original }],
		),
	);

	const known_words = new Set<string>();
	const undetermined: string[][] = [];
	const determined: string[][] = [];

	for (const [word, simp_pinyin, frequency] of input) {
		const normal_word = word.replace(/[·（）：–]/g, "");
		if (![...normal_word].every((c) => dict.has(c))) continue;
		const simp_list = simp_pinyin.split(" ");
		const ref_list = getPinyin(normal_word);
		const [valid, resolved] = resolve(normal_word, simp_list, ref_list, dict);
		const pair = originals.get(word);
		const updated =
			pair && resolved === pair.neutral ? pair.original : resolved;
		if (valid) {
			const hash = word + updated;
			if (known_words.has(hash)) continue;
			determined.push([word, updated, frequency]);
			known_words.add(hash);
		} else {
			undetermined.push([word, ref_list.join(" "), simp_pinyin, frequency]);
		}
	}

	if (name === "ext") {
		addExtraWords(determined, dict, known_words);
	}
	const body = [""].concat(determined.map((row) => row.join("\t"))).join("\n");
	const header = {
		name: `snow_pinyin.${name}`,
		version: VERSION,
		sort: "by_weight",
		use_preset_vocabulary: false,
	};
	const content = matter
		.stringify(body, header, {
			delimiters: ["---", "..."],
		})
		.replace(/^version: .*$/m, `version: "${VERSION}"`);

	if (diagnostics)
		writeFileSync(
			join(diagnostics, `${name}.txt`),
			undetermined.map((row) => row.join("\t")).join("\n"),
		);
	return name === "base" ? withNeutralReadings(content, "words") : content;
}

// 先抵消完全相同的行（含重复次数），再对剩余记录按词、权重和无调音节配对。
// 同形多音词不能用 Map<词, 读音> 覆盖。配对只用于统计，不参与生成。
export function compareWordRows(previous: string, generated: string) {
	const delta = new Map<string, number>();
	function collect(content: string, sign: number) {
		for (const line of content.split(/\r?\n/u)) {
			if (!line.includes("\t") || line.startsWith("#")) continue;
			const n = (delta.get(line) ?? 0) + sign;
			if (n) delta.set(line, n);
			else delta.delete(line);
		}
	}
	collect(previous, 1);
	collect(generated, -1);
	function match(
		key: (word: string, reading: string, weight: string) => string,
	) {
		const groups = new Map<string, [string[], string[]]>();
		for (const [line, n] of delta) {
			const [word, reading, weight] = line.split("\t");
			const id = key(word, reading, weight);
			const bucket = groups.get(id) ?? [[], []];
			groups.set(id, bucket);
			for (let i = 0; i < Math.abs(n); i++) bucket[n > 0 ? 0 : 1].push(line);
		}
		let count = 0;
		delta.clear();
		for (const [old, next] of groups.values()) {
			const pairs = Math.min(old.length, next.length);
			count += pairs;
			for (const line of old.slice(pairs))
				delta.set(line, (delta.get(line) ?? 0) + 1);
			for (const line of next.slice(pairs))
				delta.set(line, (delta.get(line) ?? 0) - 1);
		}
		return count;
	}
	const weight = match((word, reading) => word + "\t" + reading);
	const tone = match((word, reading, w) =>
		[word, reading.replace(/[1-5]/gu, ""), w].join("\t"),
	);
	const syllable = match((word, _, w) => word + "\t" + w);
	const mixed = match((word) => word);
	let removed = 0,
		added = 0;
	for (const n of delta.values())
		if (n > 0) removed += n;
		else added -= n;
	return { weight, tone, syllable, mixed, removed, added };
}

function main() {
	const { values, positionals } = parseArgs({
		options: { "output-dir": { type: "string" }, check: { type: "boolean" } },
		allowPositionals: true,
	});
	const names = positionals.length ? positionals : ["base", "ext", "tencent"];
	if (names.some((name) => !["base", "ext", "tencent"].includes(name))) {
		throw new Error(
			"用法：bun scripts/generate-word-dicts.ts [base ext tencent] [--output-dir 目录 | --check]",
		);
	}
	if (values.check && values["output-dir"] !== undefined)
		throw new Error("--check 只读，不能与 --output-dir 同用");
	const output = resolvePath(values["output-dir"] ?? ROOT);
	const diagnostics = values["output-dir"]
		? join(output, "diff")
		: rootPath("diff");
	if (!values.check) mkdirSync(diagnostics, { recursive: true });
	const { dict, undetermined } = initializePinyin();
	if (!values.check)
		writeFileSync(
			join(diagnostics, "complete.txt"),
			undetermined.map((row) => row.join("\t")).join("\n"),
		);
	const iceFrequency = getIceFrequency();
	for (const name of names) {
		const content = generate(
			name,
			dict,
			iceFrequency,
			values.check ? undefined : diagnostics,
		);
		const file = `snow_pinyin.${name}.dict.yaml`;
		if (values.check) {
			const previous = readFileSync(rootPath(file), "utf8").replace(
				/\r\n/gu,
				"\n",
			);
			if (previous === content) {
				console.log(`${file} 一致`);
				continue;
			}
			const { weight, tone, syllable, mixed, removed, added } = compareWordRows(
				previous,
				content,
			);
			console.error(
				weight + tone + syllable + mixed + removed + added === 0
					? `${file} 仅格式、注释、表头或顺序不同`
					: `${file} 与重建结果不同，权重 ${weight}，声调 ${tone}，音节 ${syllable}，读音兼权重 ${mixed}，退出 ${removed}，新增 ${added}`,
			);
			process.exitCode = 1;
		} else {
			writeFileSync(join(output, file), content);
			console.log(`已生成 ${file}`);
		}
	}
}

if (import.meta.main) main();
