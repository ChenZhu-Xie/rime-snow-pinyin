/** Full standard word auxiliary-order sweep; fixed single/long tracks and SBS competition. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { launch } = require("./benchmark-ckt61-resident.js");
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const out = "output/ckt61-samecol-v7";
const id = "s8_qaz7_m15_rp34__er_to_0";
const candidate = read(`${out}/neighbors-scores.json`).records.find(
	(r: any) => r.id === id,
);
const references = read(`${out}/neighbors-scores.json`).references;
const args = [
	"D:/C2D/Desktop/Code/Lua/inputMethod/shuangpin-layout-benchmark/tools/ckt_v4_upstream_role_tables.json",
	"output/ckt61-prediction-audit/rebuilt-errors/error-profile-all-roles.json",
	"scripts/data/ckt61-search-approximation.json",
];
const exe = resolve(
	"output/ckt61-speed/rust-target-policy-v7/release/ckt61-stream.exe",
);
const digest = (v: any) =>
	createHash("sha256").update(JSON.stringify(v)).digest("hex");
const sourceHashes = Object.fromEntries(
	[
		exe,
		`${out}/policy-input.json`,
		"scripts/data/ckt61-search-approximation.json",
		"scripts/data/ckt61-contract.json",
	].map((file) => [
		file,
		createHash("sha256").update(readFileSync(file)).digest("hex"),
	]),
);
let baselineHash = "";
const baseline = launch(exe, [`${out}/atomic-input.json`, ...args]);
try {
	await baseline.ready;
	const r = await baseline.request({
		id,
		layout: candidate.layout,
		options: { allOutcomes: true, references },
	});
	assert.ok(Math.abs(r.score - candidate.sample.score) < 1e-12);
	baselineHash = digest(r.allOutcomes);
} finally {
	baseline.child.stdin.end();
	if (baseline.child.exitCode === null)
		await new Promise((r) => baseline.child.once("exit", r));
}
Bun.gc(true);
const pairs = (n: number) =>
	Array.from({ length: n }, (_, i) => i + 1).flatMap((a) =>
		Array.from({ length: n }, (_, i) => i + 1)
			.filter((b) => a !== b)
			.map((b) => `${a}${b}`),
	);
const policies = [
	{ word2: "21", word3: "12", word4: "23" },
	...pairs(2).flatMap((word2) =>
		pairs(3).flatMap((word3) =>
			pairs(4).map((word4) => ({ word2, word3, word4 })),
		),
	),
].filter(
	(p, i, a) =>
		a.findIndex((q) => JSON.stringify(q) === JSON.stringify(p)) === i,
);
assert.equal(policies.length, 144);
const worker = launch(exe, [`${out}/policy-input.json`, ...args]);
const rows: any[] = [];
try {
	console.log(JSON.stringify({ ready: await worker.ready }));
	for (const policy of policies) {
		const r = await worker.request({
			id,
			layout: candidate.layout,
			wordAuxiliaryPolicy: policy,
			options: { references, allOutcomes: rows.length === 0 },
		});
		if (rows.length === 0) {
			assert.equal(
				digest(r.allOutcomes),
				baselineHash,
				"expanded auxiliary namespace changes baseline outcomes",
			);
			assert.ok(Math.abs(r.score - candidate.sample.score) < 1e-12);
		}
		const row = {
			policy,
			key: Object.values(policy).join("/"),
			score: r.score,
			tracks: r.tracks,
			feeComponents: r.feeComponents,
			seconds: r.seconds,
			peakMiB: r.memory.peakMiB,
		};
		rows.push(row);
		writeFileSync(
			`${out}/word-policies.json`,
			JSON.stringify(
				{
					id,
					layout: candidate.layout,
					references,
					baselineHash,
					baselinePolicy: "21/12/23",
					sourceHashes,
					scope:
						"standard 2/3/4 first-shape order; frozen single/long and SBS competition; each request rebuilds buckets and routes",
					rows,
				},
				null,
				2,
			),
		);
		console.log(
			JSON.stringify({
				done: rows.length,
				policy: row.key,
				score: r.score,
				seconds: r.seconds,
				peakMiB: r.memory.peakMiB,
			}),
		);
	}
} finally {
	worker.child.stdin.end();
	if (worker.child.exitCode === null)
		await new Promise((r) => worker.child.once("exit", r));
}
