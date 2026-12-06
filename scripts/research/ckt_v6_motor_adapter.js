"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {
	motorCost,
	physicalSequence,
	ENGINEERING_SCENARIOS,
} = require("./ckt_v6_production.js");

/** Old tables are motor-plus-error equivalents, not measured elapsed latency. */
function loadMotor(benchmark) {
	const modelPath = path.join(benchmark, "tools/ckt_v4_model.js");
	const loaderPath = path.join(benchmark, "tools/score_completion_ckt_v4.js");
	const tablePath = path.join(
		benchmark,
		"tools/ckt_v4_upstream_role_tables.json",
	);
	const htmlPath = path.join(benchmark, "a7_CKT_R11.html");
	const model = require(modelPath);
	const snapshot = JSON.parse(fs.readFileSync(tablePath, "utf8"));
	const payload = require(loaderPath).loadPayload(htmlPath);
	const projected = model.projectedMotor(
		model.upstreamMotor(snapshot),
		snapshot.keys,
		payload.ckt.calibration.extension_maps,
	);
	const hashes = Object.fromEntries(
		[modelPath, loaderPath, tablePath, htmlPath].map((file) => [
			file,
			crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"),
		]),
	);
	return {
		projected,
		hashes,
		upstreamCommit: snapshot.commit,
		definition:
			"upstream N-1 motor-plus-error intervals + engineering onset/Space/Shift/selection action",
	};
}
function sensitivityScenarios() {
	const result = { ...ENGINEERING_SCENARIOS };
	// Joint low/high alone can hide cancellations: vary each fee independently too.
	for (const field of Object.keys(ENGINEERING_SCENARIOS.central)) {
		for (const endpoint of ["low", "high"])
			result[`${field}-${endpoint}`] = {
				...ENGINEERING_SCENARIOS.central,
				[field]: ENGINEERING_SCENARIOS[endpoint][field],
			};
	}
	return result;
}
function evaluateMotorPath(p, motor, parameters) {
	const events = physicalSequence(p.displayCode, p.instant);
	if (p.submissionKeys !== undefined && events.length !== p.submissionKeys)
		throw Error(
			`physical count mismatch ${p.displayCode}: ${events.length} != ${p.submissionKeys}`,
		);
	return { events, motorMs: motorCost(events, motor.projected, parameters) };
}
module.exports = { loadMotor, sensitivityScenarios, evaluateMotorPath };
