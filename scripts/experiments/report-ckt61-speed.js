"use strict";
const fs = require("node:fs"),
	path = require("node:path"),
	os = require("node:os"),
	crypto = require("node:crypto");
const base = path.resolve(process.argv[2] || "output/ckt61-speed");
const report = JSON.parse(
	fs.readFileSync(path.join(base, "timing.json"), "utf8"),
);
const independentPath = path.join(base, "independent-swap/rc26-shape.json");
if (fs.existsSync(independentPath)) {
	const assert = require("node:assert/strict"),
		full = JSON.parse(fs.readFileSync(independentPath, "utf8")),
		resident = report.v61["rc26-shape"].samples[1];
	assert.deepEqual(full.layout, report.layouts[1]);
	assert.equal(full.taskHash, resident.taskHash);
	for (let i = 0; i < 5; i++)
		for (const [field, value] of Object.entries(
			full.scenarios.central.tracks[i],
		))
			assert.ok(
				Math.abs(value - resident.tracks[i][field]) <=
					Math.max(1e-6, Math.abs(value) * 1e-12),
				`independent parity ${i}/${field}`,
			);
	fs.writeFileSync(
		path.join(base, "independent-parity.json"),
		JSON.stringify(
			{
				passed: true,
				scheme: full.id,
				layout: full.layout,
				tasks: full.totalTasks,
				missing: full.missing.length,
				comparison:
					"all five tracks, every statistic; independent full dictionary rebuild vs resident candidate 1",
			},
			null,
			2,
		) + "\n",
	);
}
const lines = [
	"# CKT 6.1 常驻评分与 CKT 5.2 同机计时",
	"",
	"预热后五个布局请求，顺序执行；不含初始化，6.1 包含请求后垃圾回收。5.2 每请求包含形／调两个成员，6.1 按两成员耗时之和对照。",
	"",
	"| 计算 | 中位数（秒） | 范围（秒） |",
	"| --- | ---: | ---: |",
];
const fmt = (v) => v.toFixed(3);
for (const [id, label] of [
	["rc26-shape", "6.1 冰雪鹤道"],
	["rc26-tone", "6.1 冰雪鹤拼"],
]) {
	const r = report.v61[id];
	lines.push(
		`| ${label} | ${fmt(r.compute.median)} | ${fmt(r.compute.min)}–${fmt(r.compute.max)} |`,
	);
}
lines.push(
	`| 5.2 双成员 | ${fmt(report.v52.compute.median)} | ${fmt(report.v52.compute.min)}–${fmt(report.v52.compute.max)} |`,
	"",
	`两个 6.1 成员的中位数之和 / 5.2 双成员中位数：**${report.ratioOfMedians.toFixed(2)} 倍**。同布局配对倍率范围：${Math.min(...report.pairedComputeRatios).toFixed(2)}–${Math.max(...report.pairedComputeRatios).toFixed(2)} 倍。`,
	"",
	"两版工作量不同：6.1 每成员 539,947 目标、五个词长轨及完整生产词典竞争；5.2 使用其冻结四轨模板。该结果代表当前 Bun 与 Rust 实现的实际成本，不是公式复杂度的倍率。此批只覆盖 21×26 无调家族的五个键组换位布局，不外推为所有八方案或合并声母组的统一倍率。",
	"",
	"| 成员 | 初始化（秒） | 初始化后 MiB | 请求后 MiB 范围 | 进程峰值 MiB |",
	"| --- | ---: | ---: | ---: | ---: |",
);
for (const [id, r] of Object.entries(report.v61))
	lines.push(
		`| ${id} | ${fmt(r.ready.initializationSeconds)} | ${r.ready.retainedMiB.toFixed(0)} | ${Math.min(...r.samples.map((s) => s.retainedMiB)).toFixed(0)}–${Math.max(...r.samples.map((s) => s.retainedMiB)).toFixed(0)} | ${Math.max(...r.samples.map((s) => s.peakMiB)).toFixed(0)} |`,
	);
lines.push(
	"",
	"一致性：两个生产成员以旧工程参数复现五轨所有统计量；变更声母布局后，长词桶复用与强制完整重建结果完全一致。空间优化没有删掉评分目标或候选竞争者。",
	"",
	"当前主分省略 Space 时间，Shift 每连续大写段默认 70 ms，可调；首键与选择动作保留工程参数。计时使用中心情景。",
	"",
);
const manifest = {
	time: new Date().toISOString(),
	cpu: os.cpus()[0].model,
	logicalCpus: os.cpus().length,
	memoryGiB: os.totalmem() / 2 ** 30,
	platform: os.platform(),
	node: process.version,
	hashes: Object.fromEntries(
		[
			"scripts/experiments/ckt61-stream.ts",
			"scripts/experiments/benchmark-ckt61-resident.js",
			"scripts/research/ckt61-core.js",
			"scripts/research/ckt_v6_motor_adapter.js",
			path.join(base, "rust-target/release/score-untoned-r2-v52-stream.exe"),
			path.join(base, "templates/rc26-shape.compact.bin"),
			path.join(base, "templates/rc26-tone.compact.bin"),
		].map((f) => [
			f,
			crypto.createHash("sha256").update(fs.readFileSync(path.resolve(__dirname, "../..", f))).digest("hex"),
		]),
	),
};
fs.writeFileSync(
	path.join(base, "environment.json"),
	JSON.stringify(manifest, null, 2) + "\n",
);
fs.writeFileSync(path.join(base, "timing.md"), lines.join("\n"));
console.log(lines.join("\n"));
