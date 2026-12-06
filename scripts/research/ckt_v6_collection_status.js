"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { SCHEMES } = require("./ckt_v6_production.js");
const {
	loadMotor,
	sensitivityScenarios,
	evaluateMotorPath,
} = require("./ckt_v6_motor_adapter.js");

function status(manifest, base, motor) {
	const tasks = new Map(manifest.tasks.map((t) => [t.id, t]));
	const productionHashes = new Set();
	const schemes = Object.fromEntries(
		SCHEMES.map((id) => [
			id,
			{
				records: new Set(),
				hashes: new Set(),
				classes: manifest.classes.map((c) => ({
					totalTasks: c.tasks,
					totalMass: c.mass,
					collected: 0,
					observed: 0,
					observedMass: 0,
					unresolved: 0,
					pageLimitReached: 0,
				})),
				diagnostics: Object.fromEntries(
					Object.entries(sensitivityScenarios()).map(([name, parameters]) => [
						name,
						{ parameters, weightedMotor: 0, mass: 0 },
					]),
				),
			},
		]),
	);
	for (const file of fs
		.readdirSync(base)
		.filter((f) => /^[a-z0-9-]+-\d+-\d+\.json$/u.test(f))) {
		const batch = JSON.parse(fs.readFileSync(path.join(base, file), "utf8"));
		if (batch.identity.taskHash !== manifest.taskHash)
			throw Error(`task mismatch: ${file}`);
		if (!batch.identity.productionHash)
			throw Error(`missing production identity: ${file}`);
		productionHashes.add(batch.identity.productionHash);
		if (productionHashes.size > 1)
			throw Error("cross-scheme production source mismatch");
		const scheme = schemes[batch.identity.id];
		if (!scheme) throw Error(`unexpected scheme: ${file}`);
		if (batch.records.length !== batch.identity.count)
			throw Error(`record count mismatch: ${file}`);
		const expected = manifest.tasks.slice(
			batch.identity.start,
			batch.identity.start + batch.identity.count,
		);
		if (batch.records.some((r, i) => r.taskId !== expected[i]?.id))
			throw Error(`task order mismatch: ${file}`);
		scheme.hashes.add(batch.identity.productionHash);
		if (scheme.hashes.size > 1)
			throw Error(`mixed production source: ${batch.identity.id}`);
		for (const r of batch.records) {
			if (scheme.records.has(r.taskId))
				throw Error(`duplicate collected task: ${file}/${r.taskId}`);
			scheme.records.add(r.taskId);
			const task = tasks.get(r.taskId);
			const c = scheme.classes[Math.min(task.length, 5) - 1];
			c.collected++;
			if (r.pageLimitReached) c.pageLimitReached++;
			if (!r.paths.length) {
				c.unresolved++;
				continue;
			}
			c.observed++;
			c.observedMass += task.weight;
			if (motor)
				for (const d of Object.values(scheme.diagnostics)) {
					const scored = r.paths.map((p) => ({
						p,
						m: evaluateMotorPath(p, motor, d.parameters).motorMs,
					}));
					scored.sort(
						(a, b) =>
							a.p.selectionCount - b.p.selectionCount ||
							a.p.submissionKeys - b.p.submissionKeys ||
							a.m - b.m,
					);
					d.weightedMotor += task.weight * scored[0].m;
					d.mass += task.weight;
				}
		}
	}
	const output = {
		taskHash: manifest.taskHash,
		definition:
			"collection coverage and motor-only diagnostic; NOT CKT v6 score",
		motorEvidence: motor?.hashes,
		schemes: {},
	};
	for (const [id, s] of Object.entries(schemes)) {
		const { classes, diagnostics } = s;
		output.schemes[id] = {
			productionHashes: [...s.hashes],
			classes: classes.map((c) => ({
				...c,
				massCoverage: c.observedMass / c.totalMass,
			})),
			collectionComplete:
				s.records.size === manifest.tasks.length &&
				classes.every((c) => !c.unresolved && !c.pageLimitReached),
			pathOptimalityProven: false,
			motorOnlyObservedDiagnostic: motor
				? Object.fromEntries(
						Object.entries(diagnostics).map(([name, d]) => [
							name,
							{
								parameters: d.parameters,
								weightedMean: d.mass ? d.weightedMotor / d.mass : null,
							},
						]),
					)
				: null,
		};
	}
	output.formalScore = null;
	output.remaining = [
		"all fixed task batches and unresolved/page-limit outcomes",
		"path-specific cognitive semantics and repeated-aux policy",
		"full scoring and cross-scheme coverage validation",
	];
	return output;
}
module.exports = { status };
if (require.main === module) {
	const [manifestFile, base, outputFile, benchmark] = process.argv.slice(2);
	if (!manifestFile || !base || !outputFile)
		throw Error("manifest collection output [benchmark-root]");
	const result = status(
		JSON.parse(fs.readFileSync(manifestFile, "utf8")),
		base,
		benchmark ? loadMotor(benchmark) : null,
	);
	fs.writeFileSync(outputFile, JSON.stringify(result, null, 2) + "\n");
	console.log(
		JSON.stringify({
			outputFile,
			schemes: Object.fromEntries(
				Object.entries(result.schemes).map(([s, v]) => [
					s,
					v.classes.map((c) => c.collected),
				]),
			),
		}),
	);
}
