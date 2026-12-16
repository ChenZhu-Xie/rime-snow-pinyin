import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { Resvg } from "@resvg/resvg-js";
import { shortcutSvg } from "../../generate-desktop-shortcuts";
import {
	schemaSetting,
	shortcutGroups,
	shortcutSchemas,
} from "../../lib/desktop-shortcuts";
import { ROOT } from "../../lib/paths";

const all = (schema: string) =>
	shortcutGroups(schema).flatMap((group) => group.rows);
test("全部十一套方案启用 Ctrl+F，统计在首位，帮助早于并击和编码处理", () => {
	assert.equal(shortcutSchemas.length, 11);
	for (const schema of shortcutSchemas) {
		const file = `${schema}.schema.yaml`;
		assert.equal(schemaSetting(file, "shortcuts/key"), "Control+f", schema);
		assert.equal(
			schemaSetting(file, "menu/alternative_select_keys"),
			"_23890",
			schema,
		);
		const processors = schemaSetting(file, "engine/processors") as string[];
		assert.equal(processors[0], "lua_processor@*snow.statistics*processor");
		const index = processors.indexOf("lua_processor@*snow.keymap*shortcuts");
		assert.equal(
			processors.filter(
				(name) => name === "lua_processor@*snow.keymap*shortcuts",
			).length,
			1,
		);
		assert.ok(index > processors.indexOf("ascii_composer"));
		for (const later of ["chord_composer", "speller", "key_binder"]) {
			if (processors.includes(later))
				assert.ok(index < processors.indexOf(later));
		}
		assert.ok(all(schema).some((row) => row.keys === "Ctrl+F"));
		const bindings = schemaSetting(file, "key_binder/bindings") as {
			accept: string;
		}[];
		assert.ok(
			!bindings.some((binding) => binding.accept === "Control+f"),
			"帮助键不能覆盖现有方案绑定",
		);
	}
});

test("快捷键表按方案真实模块和绑定筛选，不向一拼、清韵展示不适用功能", () => {
	const yipin = all("snow_yipin");
	assert.ok(yipin.some((row) => row.keys === "jio 并击"));
	assert.ok(!yipin.some((row) => /打开输入历史|键位图|反查/.test(row.action)));
	assert.ok(yipin.some((row) => row.keys === "2 / 3 / 8 / 9 / 0"));
	assert.ok(!yipin.some((row) => row.keys === "1 / 2 / 3 / 4 / 5 / 6"));
	const qingyun = all("snow_qingyun");
	assert.ok(
		qingyun.some((row) => row.keys === "`" && row.action === "打开输入历史"),
	);
	assert.ok(qingyun.some((row) => row.keys === "``tj / ``tjf / ``tjh"));
	assert.ok(!qingyun.some((row) => row.keys === "otj / otjf / otjh"));
	assert.ok(!qingyun.some((row) => row.keys === "Ctrl+Shift+4"));
	assert.equal(qingyun.filter((row) => row.keys === "Shift+Tab").length, 1);
	assert.match(
		qingyun.find((row) => row.keys === "Shift+Tab")!.action,
		/临时切换/,
	);
	assert.ok(all("snow_landao").some((row) => row.keys === "Ctrl+S"));
	assert.ok(!all("snow_lanpin").some((row) => row.keys === "Ctrl+S"));
	assert.ok(
		all("snow_hedao").some(
			(row) => row.action === "优先三字词，五字及以上兜底",
		),
	);
	assert.ok(
		all("snow_liandao").some(
			(row) => row.action === "优先五字及以上，二字词兜底",
		),
	);
});

test("每个分组只出现一次，已提交的十一份 SVG 与生成器一致且可实际栅格化", () => {
	for (const schema of shortcutSchemas) {
		const groups = shortcutGroups(schema);
		assert.equal(groups.length, 6);
		assert.equal(new Set(groups.map((group) => group.title)).size, 6);
		const svg = shortcutSvg(schema);
		assert.equal(
			readFileSync(join(ROOT, "lua/snow/shortcuts", `${schema}.svg`), "utf8"),
			svg,
		);
		const image = new Resvg(svg, {
			font: { loadSystemFonts: false },
			fitTo: { mode: "width", value: 1400 },
		}).render();
		assert.equal(image.width, 1400);
		assert.ok(image.height > 600 && image.height < 1500);
		assert.ok(image.asPng().length > 1000);
	}
});
