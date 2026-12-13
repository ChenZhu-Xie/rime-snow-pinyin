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
