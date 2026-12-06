"use strict";
const fs = require("node:fs"),
	path = require("node:path");
const { SCHEMES } = require("./ckt_v6_production.js");
const contract = require("../data/ckt61-contract.json");
function powerScores(costs, q) {
	if (
		q.length !== 5 ||
		q.some((v) => !Number.isFinite(v) || v < 0) ||
		Math.abs(q.reduce((a, b) => a + b, 0) - 1) > 1e-10
	)
		throw Error("invalid profile");
	for (const row of Object.values(costs))
		if (row.length !== 5 || row.some((v) => !Number.isFinite(v) || v <= 0))
			throw Error("invalid track costs");
	const baseline = costs["classic-shape"].map(
		(v, i) => (v + costs["classic-tone"][i]) / 2,
	);
	const raw = Object.fromEntries(
		Object.entries(costs).map(([id, row]) => [
			id,
			Math.pow(
				row.reduce((s, v, i) => s + q[i] * Math.pow(v / baseline[i], 4), 0),
				0.25,
			),
		]),
	);
	const anchor = (raw["classic-shape"] + raw["classic-tone"]) / 2;
	return {
		baseline,
		anchor,
		raw,
		scores: Object.fromEntries(
			Object.entries(raw).map(([id, v]) => [id, (10 * v) / anchor]),
		),
	};
}
module.exports = { powerScores };
if (require.main === module) {
	const base = path.resolve(process.argv[2] || "output/ckt61-static-v3");
	// Reuse the report's source/task consistency checks before repricing.
	require("./report-ckt61-static.js").report(base);
	const records = Object.fromEntries(
		SCHEMES.map((id) => [
			id,
			JSON.parse(fs.readFileSync(path.join(base, id + ".json"), "utf8")),
		]),
	);
	const matrix = {};
	for (const scenario of Object.keys(records["classic-shape"].scenarios)) {
		const costs = Object.fromEntries(
			SCHEMES.map((id) => [
				id,
				records[id].scenarios[scenario].tracks.map(
					(t) => (t.motor + t.cognitive) / t.mass,
				),
			]),
		);
		matrix[scenario] = Object.fromEntries(
			Object.entries(contract.profiles).map(([g, p]) => [
				g,
				powerScores(costs, p.q),
			]),
		);
	}
	const own = {
		"oc21-shape": "21x21-untoned",
		"oc21-tone": "21x21-untoned",
		"classic-shape": "21x21-untoned",
		"classic-tone": "21x21-untoned",
		liandao: "21x21-toned",
		"rc26-shape": "21x26-untoned",
		"rc26-tone": "21x26-untoned",
		zhudao: "21x26-toned",
	};
	const rows = SCHEMES.map((id) => ({
		id,
		name: records[id].name,
		profile: own[id],
		score: matrix.central[own[id]].scores[id],
	}));
	const result = {
		version: "CKT6.1-power4-aggregation-only",
		definition:
			"common per-track classic mean; weighted fourth-power ratios; final classic arithmetic mean anchored at ten",
		warning:
			"Motor still uses pre-5.2 upstreamMotor; this changes aggregation only, not a corrected 5.2-based final score",
		profiles: contract.profiles,
		inputHashes: Object.fromEntries(
			SCHEMES.map((id) => [
				id,
				require("node:crypto")
					.createHash("sha256")
					.update(fs.readFileSync(path.join(base, id + ".json")))
					.digest("hex"),
			]),
		),
		rows,
		matrix,
	};
	fs.writeFileSync(
		path.join(base, "power4.json"),
		JSON.stringify(result, null, 2) + "\n",
	);
	fs.writeFileSync(
		path.join(base, "power4.md"),
		[
			"# CKT 6.1 四次幂聚合重算",
			"",
			"仅重聚合已有分轨成本，尚未补回 5.2 五六码错误风险修正；不能视为修正后的最终分数。各词长轨先除以经典两方案同轨平均成本，再按 q 做四次幂平均，最后整体缩放使经典两方案分数的算术平均恰为 10。",
			"",
			"| 方案 | 口径 | 分数 |",
			"| --- | --- | ---: |",
			...rows.map(
				(r) => `| ${r.name} | ${r.profile} | ${r.score.toFixed(3)} |`,
			),
			"",
		].join("\n"),
	);
	console.log(JSON.stringify(rows));
}
