"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
	os = require("node:os"),
	path = require("node:path");
const { SCHEMES } = require("./ckt_v6_production.js");
const {
	cognitiveCost,
	aggregate,
	PROFILES,
	score,
} = require("./ckt_v6_production_score.js");
test("semantic operations, not suffix length, drive cognition; unknown never free", () => {
	assert.equal(
		cognitiveCost({ state: "generated", auxiliaryCount: 1, selections: 0 }),
		300,
	);
	assert.equal(cognitiveCost({ state: "fixed-recall", selections: 0 }), 150);
	assert.equal(cognitiveCost({ state: "unmapped", selections: 0 }), null);
	assert.equal(
		cognitiveCost({
			state: "generated",
			auxiliaryCount: 0,
			selections: 1,
			rank: null,
		}),
		null,
	);
	assert.equal(
		cognitiveCost({
			state: "generated",
			auxiliaryCount: 0,
			selections: 1,
			rank: 7,
			pageTurns: 1,
		}),
		1250,
	);
});
test("full batched scorer normalizes both classic references and blocks missing semantics", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ckt6-score-"));
	try {
		const collected = path.join(dir, "paths"),
			annotated = path.join(dir, "semantics");
		fs.mkdirSync(collected);
		fs.mkdirSync(annotated);
		const tasks = [1, 2, 3, 4, 5].map((length) => ({
			id: "字".repeat(length),
			length,
			weight: 10,
		}));
		const manifest = {
			taskHash: "test",
			tasks,
			classes: tasks.map((t) => ({
				tasks: 1,
				mass: 10,
				weightedLength: 10 * t.length,
			})),
		};
		for (const id of SCHEMES) {
			const filename = id + "-0-5.json";
			fs.writeFileSync(
				path.join(collected, filename),
				JSON.stringify({
					identity: {
						taskHash: "test",
						productionHash: "one",
						id,
						start: 0,
						count: 5,
					},
					records: tasks.map((t) => ({
						taskId: t.id,
						paths: [
							{
								displayCode: "a",
								instant: true,
								submissionKeys: 1,
								selectionCount: 0,
							},
						],
						pageLimitReached: false,
					})),
				}),
			);
			fs.writeFileSync(
				path.join(annotated, filename),
				JSON.stringify({
					taskHash: "test",
					records: tasks.map((t) => ({
						scheme: id,
						taskId: t.id,
						displayCode: "a",
						state: "generated",
						auxiliaryCount: 0,
						selections: 0,
						productionHash: "one",
					})),
				}),
			);
		}
		const motor = {
			projected: () => ({ upperMs: 0 }),
			hashes: { test: "one" },
		};
		const result = score(manifest, collected, annotated, motor);
		assert.equal(Object.keys(result.scenarios).length, 21);
		for (const profile of Object.values(result.formalScores)) {
			assert.equal(
				(profile.scores["classic-shape"] + profile.scores["classic-tone"]) / 2,
				10,
			);
			assert.equal(profile.layouts.lan, 10);
		}
		fs.unlinkSync(path.join(annotated, "liandao-0-5.json"));
		assert.equal(
			score(manifest, collected, annotated, motor).formalScores,
			null,
		);
	} finally {
		fs.rmSync(dir, { recursive: true });
	}
});
test("frozen class mass and long-word lengths determine per-character aggregation", () => {
	const classes = [1, 2, 3, 4, 6].map((length) => ({
		mass: 10,
		weightedLength: 10 * length,
	}));
	const tracks = classes.map((c) => ({
		motor: c.weightedLength * 100,
		cognitive: c.weightedLength * 50,
		keys: c.weightedLength * 2,
	}));
	for (const q of Object.values(PROFILES)) {
		const result = aggregate(tracks, classes, q);
		assert.ok(Math.abs(result.motor - 100) < 1e-10);
		assert.ok(Math.abs(result.cognitive - 50) < 1e-10);
		assert.ok(Math.abs(result.keys - 2) < 1e-10);
	}
});
