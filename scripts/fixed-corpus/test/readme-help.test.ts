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
		const note = intro.lastIndexOf("> [!TIP]", firstLayout);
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

test("方案关系表排序与反查表覆盖十五套方案", () => {
	for (const file of ["README.md", "README_CN.md"]) {
		const source = read(file);
		const tree = source.split("#### 方案关系总表")[1].split("> [!NOTE]")[0];
		const names = [...tree.matchAll(/\[冰雪(..)\]/gu)].map((m) => m[1]);
		assert.deepEqual(names, [
			"四拼",
			"三拼",
			"兰拼",
			"竹拼",
			"鹤拼",
			"一拼",
			"键道",
			"兰道",
			"莲道",
			"竹道",
			"柳道",
			"鹤道",
			"鹮道",
			"蝉道",
			"清韵",
		]);
		const rows = source
			.split("### 反查入口")[1]
			.split("例如，")[0]
			.split("\n")
			.filter((l) => l.startsWith("| 冰雪"));
		for (const name of names) {
			const matches = rows.filter((row) => row.includes("冰雪" + name));
			assert.equal(matches.length, 1, name);
			if (name === "一拼") assert.match(matches[0], /不提供/u);
			else if (name === "清韵") assert.match(matches[0], /反引号/u);
			else {
				assert.ok(matches[0].includes("`u`＋连续部件全拼"));
				const order = ["兰拼", "竹拼", "三拼"].includes(name)
					? "ivuao"
					: ["兰道", "竹道", "莲道", "柳道", "键道"].includes(name)
						? "viuoa"
						: "eiuoa";
				assert.ok(matches[0].includes(order), name);
			}
		}
	}
});
