"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { status } = require("./ckt_v6_collection_status.js");
const {
	sensitivityScenarios,
	evaluateMotorPath,
} = require("./ckt_v6_motor_adapter.js");

test("partial collection cannot masquerade as full frequency coverage or formal score", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckt6-status-"));
	try {
		const manifest = {
			taskHash: "frozen",
			tasks: [
				{ id: "甲", length: 1, weight: 3 },
				{ id: "乙", length: 1, weight: 7 },
			],
			classes: [
				{ tasks: 2, mass: 10 },
				...Array.from({ length: 4 }, () => ({ tasks: 0, mass: 0 })),
			],
		};
		const batch = {
			identity: {
				id: "liandao",
				taskHash: "frozen",
				productionHash: "one",
				start: 0,
				count: 1,
			},
			records: [
				{
					taskId: "甲",
					paths: [
						{
							displayCode: "a",
							instant: true,
							submissionKeys: 1,
							selectionCount: 0,
						},
					],
					pageLimitReached: false,
				},
			],
		};
		fs.writeFileSync(path.join(dir, "liandao-0-1.json"), JSON.stringify(batch));
		const r = status(manifest, dir);
		assert.equal(r.schemes.liandao.classes[0].massCoverage, 0.3);
		assert.equal(r.schemes.liandao.collectionComplete, false);
		assert.equal(r.formalScore, null);
		batch.identity.id = "zhudao";
		batch.identity.productionHash = "two";
		fs.writeFileSync(path.join(dir, "zhudao-0-1.json"), JSON.stringify(batch));
		assert.throws(() => status(manifest, dir), /source mismatch/);
	} finally {
		fs.rmSync(dir, { recursive: true });
	}
});
test("timing adapter rejects physical-key mismatches and varies fees separately", () => {
	const scenarios = sensitivityScenarios();
	assert.equal(Object.keys(scenarios).length, 11);
	assert.equal(scenarios["spaceMs-low"].shiftMs, scenarios.central.shiftMs);
	assert.throws(
		() =>
			evaluateMotorPath(
				{ displayCode: "A", instant: true, submissionKeys: 1 },
				{ projected: () => ({ upperMs: 0 }) },
				scenarios.central,
			),
		/physical count mismatch/,
	);
});
