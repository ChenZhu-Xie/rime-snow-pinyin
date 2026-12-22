import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rootPath } from "../../lib/paths";
import { skinCatalog } from "../../skin/catalog";
import { withKeymaps } from "../../skin/keymaps";
import { tonedLetterRows } from "../../skin/toned-layouts";
import { makeHamsterSkin } from "../../skin/hamster";
import { makeTrimeSkin } from "../../skin/trime";
import { makeChaoyueTheme } from "../../skin/chaoyue";

// 枚举韵组集合，求四行字母、每字母只放一次时可以完全对齐的上限。
// 本次码表任意两韵组至多共享一个字母，共键两组三元组要放五个键，超过四行。
function maximumDisjointGroups(groups: string[][]) {
	let maximum = 0;
	for (let mask = 0; mask < 1 << groups.length; mask++) {
		const selected = groups.filter((_, i) => mask & (1 << i)).flat();
		if (new Set(selected).size === selected.length)
			maximum = Math.max(maximum, selected.length / 3);
	}
	return maximum;
}

for (const [schema, filename, maximum] of [
	["snow_liandao", "snow-jiandao-toned-mapping.json", 6],
	["snow_huandao", "snow-huandao-mapping.json", 7],
] as const) {
	test(`${schema}：三前端保留群友双空格位置及七列功能行`, () => {
		const config = withKeymaps(
			skinCatalog.find((skin) => skin.id === `${schema}35`)!.keyboards,
		);
		const chaoyue = makeChaoyueTheme(config);
		const trime = makeTrimeSkin("test", config);
		const hamster = makeHamsterSkin({ ...config.pinyin, dark: false });
		const row = (
			hamster.keyboardLayout as { HStack: { subviews: { Cell: string }[] } }[]
		)[1].HStack.subviews;
		expect(
			row.flatMap(({ Cell }, column) =>
				(hamster[Cell] as { action: unknown }).action === "space"
					? [column]
					: [],
			),
		).toEqual([1, 5]);
		for (const [keys, actions] of [
			[chaoyue.preset_keyboards.default.keys.slice(6), chaoyue.preset_keys],
			[trime.preset_keyboards.pinyin.keys, trime.preset_keys],
		] as const) {
			expect(
				keys
					.slice(7, 14)
					.flatMap((key, column) =>
						actions[key.click].send === "space" ? [column] : [],
					),
			).toEqual([1, 5]);
			expect(
				keys.slice(28, 35).map((key) => {
					const action = actions[key.click] as {
						send?: string;
						command?: string;
						option?: string;
					};
					const aliases: Record<string, string> = {
						SWITCH_CHARSET: "中英",
						semicolon: ";",
						comma: ",",
						period: ".",
						slash: "/",
					};
					return action.option === "ascii_mode" || action.send === "Eisu_toggle"
						? "中英"
						: (aliases[action.send ?? ""] ?? action.send);
				}),
			).toEqual(["中英", ";", ",", "BackSpace", ".", "/", "Return"]);
		}
		const navigation = chaoyue.preset_keyboards.default.keys
			.slice(0, 6)
			.map((key) => chaoyue.preset_keys[key.click]);
		expect(navigation.map((action) => action.label)).toEqual([
			"设置",
			"编辑",
			"中/英",
			"123",
			"键位图",
			"收起",
		]);
		expect(navigation[2]).toMatchObject({
			command: "rime.switches",
			option: "ascii_mode",
		});
		expect(navigation[3].select).toBe("number");
	});

	test(`${schema}：七列覆盖全部字母、三调区对齐数达到现行码表上限`, () => {
		const mapping = JSON.parse(
			readFileSync(rootPath("config", filename), "utf8"),
		);
		const groups: string[][] = mapping.rhymeGroups.map(
			(group: {
				keys: string[] | { upper: string; home: string; lower: string };
			}) =>
				(Array.isArray(group.keys)
					? group.keys
					: [group.keys.upper, group.keys.home, group.keys.lower]
				).map((key: string) => key.toLowerCase()),
		);
		const rows = tonedLetterRows[schema];
		for (let i = 0; i < groups.length; i++)
			for (let j = i + 1; j < groups.length; j++)
				expect(
					groups[i].filter((key) => groups[j].includes(key)).length,
				).toBeLessThanOrEqual(1);
		const aligned = groups.filter((group) => {
			const columns = group.map((key) =>
				rows.find((row) => row.includes(key))!.indexOf(key),
			);
			return columns.every((column) => column >= 0 && column === columns[0]);
		});
		expect(aligned).toHaveLength(maximum);
		expect(maximumDisjointGroups(groups)).toBe(maximum);
		// 第八列也不能解除共键冲突；不需要为对齐牺牲触屏键宽。
		for (const columns of [7, 8])
			expect(Math.min(columns, maximumDisjointGroups(groups))).toBe(maximum);
		expect(rows.every((row) => row.length === 7)).toBe(true);
		expect(
			[...rows.join("")]
				.filter((key) => key !== " ")
				.sort()
				.join(""),
		).toBe("abcdefghijklmnopqrstuvwxyz");
		expect([...rows.join("")].filter((key) => key === " ")).toHaveLength(2);
	});

	test(`${schema}：三前端都发送原始字母，上滑大写不直接上屏`, () => {
		const config = skinCatalog.find(
			(skin) => skin.id === `${schema}35`,
		)!.keyboards;
		const chaoyue = makeChaoyueTheme(config);
		const trime = makeTrimeSkin("test", config);
		const hamster = makeHamsterSkin({ ...config.pinyin, dark: false });
		for (const letter of "abcdefghijklmnopqrstuvwxyz") {
			const hongmeng = chaoyue.preset_keyboards.default.keys.find(
				(key) => chaoyue.preset_keys[key.click].send === letter,
			)!;
			expect(chaoyue.preset_keys[hongmeng.swipe_up!].send).toBe(
				`Shift+${letter}`,
			);
			expect(chaoyue.preset_keys[hongmeng.swipe_up!].commit).toBeUndefined();
			const android = trime.preset_keyboards.pinyin.keys.find(
				(key) => trime.preset_keys[key.click].send === letter,
			)!;
			expect(trime.preset_keys[android.swipe_up!].send).toBe(`Shift+${letter}`);
			expect((hamster[letter] as { action: unknown }).action).toEqual({
				character: letter,
			});
		}
	});
}
