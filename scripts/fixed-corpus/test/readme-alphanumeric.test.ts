import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { rootPath } from "../../lib/paths";

const read = (path: string) => readFileSync(rootPath(path), "utf8");
const fixed = (schema: string) =>
	new Map(
		read(`${schema}.fixed.txt`)
			.split(/\r?\n/u)
			.filter((line) => !line.startsWith("#") && line.includes("\t"))
			.map((line) => {
				const [code, text] = line.split("\t");
				return [code, text.split(" ")] as const;
			}),
	);

test("README三语字母表保留当前固顶首选，空占位不冒充历史汉字", () => {
	const letters = JSON.parse(read("config/shenyun-21x26-letter-buckets.json"))
		.letters as Array<{ letter: string; code: string }>;
	const shape = fixed("snow_hedao"),
		tone = fixed("snow_hepin");
	for (const path of ["README.md", "README_CN.md"]) {
		const tables = read(path)
			.split(/\r?\n/u)
			.filter((line) => /^\| [A-Z] \|/u.test(line));
		for (const { letter, code } of letters) {
			const preserved = shape.get(code)?.[0];
			assert.equal(
				preserved,
				tone.get(code)?.[0],
				`${code} 两成员首选不一致，应分列说明`,
			);
			assert.ok(preserved);
			const entries = tables
				.flatMap((line) => {
					const cells = line
						.split("|")
						.slice(1, -1)
						.map((cell) => cell.trim());
					return [cells.slice(0, 3), cells.slice(3, 6)];
				})
				.filter(
					([name, input]) =>
						name === letter.toUpperCase() && input === `\`${code}\``,
				);
			assert.equal(entries.length, 3, `${path}/${letter} 三语表`);
			for (const [, , first] of entries)
				if (preserved === "∅")
					assert.match(
						first,
						/^(?:原生首选|原生首選|Native first candidate)$/u,
						`${path}/${code}`,
					);
				else assert.equal(first, preserved, `${path}/${code}`);
		}
	}
});

test("README数字表逐项对应当前方案的实际数字别名", () => {
	const schemes = [
		"snow_hedao",
		"snow_hepin",
		"snow_huandao",
		"snow_landao",
		"snow_lanpin",
	];
	const aliases = schemes.map((schema) => fixed(schema));
	for (const path of ["README.md", "README_CN.md"])
		for (const digit of [
			"0",
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
			"7",
			"8",
			"9",
			"10",
		]) {
			const codes = aliases.map((rows, index) => {
				const matches = [...rows].filter(([, words]) => words.includes(digit));
				assert.equal(matches.length, 1, `${schemes[index]}/${digit}`);
				return matches[0][0];
			});
			const rows = read(path)
				.split(/\r?\n/u)
				.filter(
					(line) => line.startsWith("| ") && line.includes(`／${digit} |`),
				);
			for (const expected of [codes.slice(0, 3), codes.slice(3)]) {
				const matches = rows.filter((line) => {
					const actual = line
						.split("|")
						.slice(2, -1)
						.map((cell) => cell.trim().replaceAll("`", ""));
					return JSON.stringify(actual) === JSON.stringify(expected);
				});
				assert.equal(
					matches.length,
					3,
					`${path}/${digit}/${expected.join(",")} 三语表`,
				);
			}
		}
});

test("补充表逐项核对九套方案的全部数字码及候选位置", () => {
	const ids = [
		"sipin",
		"qingyun",
		"jiandao",
		"sanpin",
		"liandao",
		"zhudao",
		"zhupin",
		"liudao",
		"chandao",
	];
	const tables = ids.map((id) => fixed("snow_" + id));
	for (const path of ["README.md", "README_CN.md"]) {
		const body = read(path).split("### 英数编码补充")[1].split("### 快捷键")[0];
		const lines = body
			.split(/\r?\n/u)
			.filter((line) => /^\| \d+ \|/.test(line));
		assert.equal(lines.length, 11);
		for (const [i, line] of lines.entries()) {
			const actual = line
				.split("|")
				.slice(2, -1)
				.map((c) => c.trim().replaceAll("`", ""));
			assert.deepEqual(
				actual,
				tables.map(
					(t) =>
						[...t]
							.filter(([, words]) => words.includes(String(i)))
							.map(([code, words]) => {
								assert.equal(words.indexOf(String(i)), 1, code);
								return code;
							})
							.join("／") || "—",
				),
				path + "/" + i,
			);
		}
	}
});
test("字母入口按实际布局核对大小写候选和例外键", () => {
	const exceptions: Record<string, string> = {
		A: "xw",
		I: "xl",
		O: "xd",
		U: "xh",
		V: "xg",
	};
	for (const id of [
		"landao",
		"lanpin",
		"jiandao",
		"sanpin",
		"liandao",
		"liudao",
		"zhudao",
		"zhupin",
		"huandao",
		"chandao",
		"sipin",
		"qingyun",
	]) {
		const table = fixed("snow_" + id);
		const post = ["lanpin", "sanpin", "zhupin"].includes(id);
		const [suffix, overrides]: [string, Record<string, string>] =
			id === "chandao"
				? [
						"m",
						{ A: "xt", D: "ds", E: "xq", I: "xa", O: "xg", S: "ss", U: "xz" },
					]
				: id === "huandao"
					? ["c", { A: "xt", E: "xp", I: "xw", K: "kw", O: "xs", U: "xh" }]
					: id === "sipin"
						? ["oo", { A: "sea", E: "see", I: "sei", O: "seo", U: "seu" }]
						: id === "qingyun"
							? [".", { A: "ma", E: "me", I: "mi", O: "mo", U: "mu" }]
							: ["c", exceptions];
		for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
			const code =
				(overrides[letter] ?? letter.toLowerCase() + suffix) +
				(post ? "o" : "");
			const offset =
				post || (id === "sipin" && !"JKQX".includes(letter)) ? 0 : 1;
			assert.deepEqual(
				table.get(code)?.slice(offset, offset + 2),
				[letter, letter.toLowerCase()],
				id + "/" + code,
			);
		}
	}
	assert.ok(
		![...fixed("snow_yipin").values()]
			.flat()
			.some((t) => /^(?:[a-zA-Z0-9]|10)$/.test(t)),
	);
});
