import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = (path: string) =>
	readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8").replaceAll(
		"\r\n",
		"\n",
	);

test("三语 Ctrl+F 大提示位于总述末尾与首个详细布局标题之间", () => {
	const readme = read("README.md");
	const intros = readme
		.split(/(?:^|\n)## (?:简体中文|English|繁體中文)\n/u)
		.slice(1);
	assert.equal(intros.length, 3);
	for (const intro of intros) {
		const firstLayout = intro.indexOf("### FINAL_M2_D2_CGX");
		const note = intro.lastIndexOf("> [!NOTE]", firstLayout);
		assert.ok(note > 0 && firstLayout > note);
		assert.match(intro.slice(note, firstLayout), /\*\*[^\n]*Ctrl\+F/);
		assert.ok(
			intro.slice(note, firstLayout).trimEnd().endsWith("。") ||
				intro.slice(note, firstLayout).trimEnd().endsWith("."),
		);
	}
	assert.doesNotMatch(readme.split("## 简体中文")[0], /Ctrl\+F/);
});

test("README 保留经典与带调方案的英数字母及数字补充表", () => {
	const readme = read("README.md");
	assert.ok(readme.indexOf("### 英数编码补充") < readme.indexOf("### 快捷键"));
	assert.match(readme, /音码和辅码仍按经典三拼解释/);
});
