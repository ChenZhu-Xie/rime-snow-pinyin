import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "js-yaml";
import { rootPath } from "../../lib/paths";

const yaml = (name: string) =>
	load(readFileSync(rootPath(name), "utf8")) as any;
const keys = yaml("snow_upstream_keys.yaml");
test("经典五套兼容编辑、固顶和导航，不更改默认方案", () => {
	assert.equal(keys.desktop["shortcuts/key"], "");
	assert.equal(keys.desktop["keymap/key"], "");
	assert.equal(keys.desktop["translator/fix_key"], "Control+semicolon");
	assert.equal(keys.desktop["translator/add_key"], "Control+apostrophe");
	assert.equal(keys.desktop["key_binder/upstream_navigation"], true);
	for (const id of [
		"snow_jiandao",
		"snow_sanpin",
		"snow_sipin",
		"snow_yipin",
		"snow_qingyun",
	]) {
		const config = keys[id];
		assert.equal(config.__include, "snow_upstream_keys:/desktop");
		const list = config["key_binder/bindings"];
		assert.equal(list.__include, "snow_upstream_keys:/common");
		const rows = [...keys.common, ...list.__append];
		for (const [key, action] of Object.entries({
			j: "buffered",
			u: "unicode",
			y: "Page_Up",
			b: "Left",
			f: "Right",
			p: "Up",
			n: "Down",
			a: "Home",
			k: "Shift+Delete",
			h: "BackSpace",
			g: "Escape",
			v: "Page_Down",
		})) {
			assert.deepEqual(
				rows
					.filter((row) => row.accept === "Control+" + key)
					.map((row) => row.toggle ?? row.send),
				[action],
				id + key,
			);
		}
		assert.equal(
			rows.some((row) => row.toggle === "traditionalization"),
			id !== "snow_qingyun",
		);
		assert.equal(
			yaml("spec/" + id + ".test.yaml").deploy.upstream_keys.patch.__include,
			"snow_upstream_keys:/" + id,
		);
	}
});
test("一拼兼容并击只替换 jio 的目标键，方括号翻页", () => {
	const rules = yaml("snow_yipin.schema.yaml").chord_composer.algebra;
	assert.equal(rules[32], "xform/^jio$/{Control+b}/");
	assert.equal(
		keys.snow_yipin["chord_composer/algebra/@32"],
		"xform/^jio$/{Control+j}/",
	);
	assert.equal(keys.snow_yipin["key_binder/bracket_paging"], true);
});
