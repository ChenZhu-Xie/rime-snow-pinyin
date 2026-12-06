"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { SCHEMES } = require("./ckt_v6_production.js");
const {
	loadMotor,
	sensitivityScenarios,
	evaluateMotorPath,
} = require("./ckt_v6_motor_adapter.js");
const { status } = require("./ckt_v6_collection_status.js");
const { normalize } = require("./ckt_v6_shortcut_model.js");
const PROFILES = {
	"21x21": [
		0.2781532270274901, 0.3642287189491503, 0.1777195759484432,
		0.1289974455747107, 0.050901032500205626,
	],
	"21x26": [
		0.24215889811950805, 0.4075170764576434, 0.17852776871390538,
		0.11984382044469634, 0.05195243626424689,
	],
};
const COGNITIVE = {
	auxiliaryMs: 300,
	recallMs: 150,
	selectionDecisionMs: 600,
	scanMs: 50,
	pageMs: 300,
};
function cognitiveCost(semantic, parameters = COGNITIVE) {
	if (!semantic || !["generated", "fixed-recall"].includes(semantic.state))
		return null;
	if (semantic.selections && !Number.isInteger(semantic.rank)) return null;
	const extraction =
		semantic.state === "fixed-recall"
			? parameters.recallMs
			: semantic.auxiliaryCount * parameters.auxiliaryMs;
	const choice = semantic.selections
		? parameters.selectionDecisionMs +
			parameters.scanMs * semantic.rank +
			parameters.pageMs * semantic.pageTurns
		: 0;
	const result = extraction + choice;
	if (!Number.isFinite(result) || result < 0)
		throw Error("invalid cognitive cost");
	return result;
}
function aggregate(tracks, classes, q) {
	const length = q.reduce(
		(n, w, i) => n + (w * classes[i].weightedLength) / classes[i].mass,
		0,
	);
	return Object.fromEntries(
		["motor", "cognitive", "keys"].map((key) => [
			key,
			q.reduce((n, w, i) => n + (w * tracks[i][key]) / classes[i].mass, 0) /
				length,
		]),
	);
}
function score(manifest, collection, semantics, motor) {
	const batched = typeof semantics === "string";
	if (!batched && manifest.taskHash !== semantics.taskHash)
		throw Error("semantic task mismatch");
	const coverage = status(manifest, collection);
	const index = new Map(
		(batched ? [] : semantics.records).map((r) => [
			JSON.stringify([r.scheme, r.taskId, r.displayCode]),
			r,
		]),
	);
	const tasks = new Map(manifest.tasks.map((t) => [t.id, t]));
	const scenarios = Object.fromEntries(
		Object.entries(sensitivityScenarios()).map(([name, p]) => [
			name,
			{ motor: p, cognitive: COGNITIVE },
		]),
	);
	for (const field of Object.keys(COGNITIVE))
		for (const factor of [0, 2])
			scenarios[`${field}-${factor}x`] = {
				motor: scenarios.central.motor,
				cognitive: { ...COGNITIVE, [field]: COGNITIVE[field] * factor },
			};
	const output = {
		taskHash: manifest.taskHash,
		motorEvidence: motor.hashes,
		definition:
			"engineering equivalent-time estimates, not measured human typing speed",
		coverage,
		scenarios: {},
		formalScores: null,
	};
	for (const [name, parameters] of Object.entries(scenarios)) {
		const schemes = Object.fromEntries(
			SCHEMES.map((id) => [
				id,
				{
					tracks: manifest.classes.map(() => ({
						motor: 0,
						cognitive: 0,
						keys: 0,
						mass: 0,
						tasks: 0,
					})),
					unknown: 0,
				},
			]),
		);
		for (const file of fs
			.readdirSync(collection)
			.filter((f) => /^[a-z0-9-]+-\d+-\d+\.json$/u.test(f))) {
			const batch = JSON.parse(
				fs.readFileSync(path.join(collection, file), "utf8"),
			);
			let semanticIndex = index;
			if (batched) {
				const filename = path.join(semantics, file);
				const sidecar = fs.existsSync(filename)
					? JSON.parse(fs.readFileSync(filename, "utf8"))
					: { taskHash: manifest.taskHash, records: [] };
				if (sidecar.taskHash !== manifest.taskHash)
					throw Error("semantic task mismatch");
				semanticIndex = new Map(
					sidecar.records.map((r) => [
						JSON.stringify([r.scheme, r.taskId, r.displayCode]),
						r,
					]),
				);
			}
			const id = batch.identity.id,
				s = schemes[id];
			for (const r of batch.records) {
				if (!r.paths.length) continue;
				const candidates = r.paths.map((p) => ({
					p,
					m: evaluateMotorPath(p, motor, parameters.motor).motorMs,
				}));
				candidates.sort(
					(a, b) =>
						a.p.selectionCount - b.p.selectionCount ||
						a.p.submissionKeys - b.p.submissionKeys ||
						a.m - b.m ||
						a.p.displayCode.localeCompare(b.p.displayCode),
				);
				const best = candidates[0],
					semantic = semanticIndex.get(
						JSON.stringify([id, r.taskId, best.p.displayCode]),
					);
				if (
					semantic &&
					semantic.productionHash !== batch.identity.productionHash
				)
					throw Error("stale semantic source");
				const h = cognitiveCost(semantic, parameters.cognitive);
				if (h === null) {
					s.unknown++;
					continue;
				}
				const t = tasks.get(r.taskId),
					track = s.tracks[Math.min(t.length, 5) - 1];
				track.motor += t.weight * best.m;
				track.cognitive += t.weight * h;
				track.keys += t.weight * best.p.submissionKeys;
				track.mass += t.weight;
				track.tasks++;
			}
		}
		const complete = SCHEMES.every(
			(id) => coverage.schemes[id].collectionComplete && !schemes[id].unknown,
		);
		const normalized = {};
		if (complete)
			for (const [profile, q] of Object.entries(PROFILES)) {
				const costs = Object.fromEntries(
					SCHEMES.map((id) => [
						id,
						aggregate(schemes[id].tracks, manifest.classes, q),
					]),
				);
				const n = normalize(
					Object.fromEntries(
						SCHEMES.map((id) => [id, costs[id].motor + costs[id].cognitive]),
					),
					["classic-shape", "classic-tone"],
				);
				normalized[profile] = {
					costs,
					...n,
					layouts: {
						classic: 10,
						lan: (n.scores["oc21-shape"] + n.scores["oc21-tone"]) / 2,
						he: (n.scores["rc26-shape"] + n.scores["rc26-tone"]) / 2,
						lian: n.scores.liandao,
						huan: n.scores.zhudao,
					},
				};
			}
		output.scenarios[name] = {
			parameters,
			schemes,
			normalized: complete ? normalized : null,
		};
	}
	// Finite generator coverage is distinct from a proof of globally minimal routes.
	output.formalScores = output.scenarios.central.normalized;
	output.optimality =
		"best among enumerated verified production paths; global optimality unproven";
	return output;
}
module.exports = { cognitiveCost, aggregate, score, PROFILES, COGNITIVE };
if (require.main === module) {
	const [manifest, collection, semantics, benchmark, output] =
		process.argv.slice(2);
	if (!output)
		throw Error("manifest collection semantic-audit benchmark-root output");
	const result = score(
		JSON.parse(fs.readFileSync(manifest, "utf8")),
		collection,
		fs.statSync(semantics).isDirectory()
			? semantics
			: JSON.parse(fs.readFileSync(semantics, "utf8")),
		loadMotor(benchmark),
	);
	fs.writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
	console.log(
		JSON.stringify({ output, complete: result.formalScores !== null }),
	);
}
