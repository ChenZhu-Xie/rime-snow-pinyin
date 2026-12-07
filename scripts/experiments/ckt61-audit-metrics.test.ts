import assert from "node:assert/strict";
import { test } from "node:test";
import {
	auditEndpoint,
	auditFirst,
	auditHasFailure,
	auditPhysicalKeys,
} from "./ckt61-audit-metrics";

test("a matching non-first rank is not a failure when Space selects another target", () => {
	const row = {
		endpointMatch: true,
		actualRank: 15,
		missedAnyFirst: false,
		missedShorterFirst: false,
		commitAudit: { predictedCommitValid: false, bestCommitValid: null },
	};
	assert.equal(auditHasFailure(row), false);
	assert.equal(auditHasFailure({ ...row, actualRank: 1 }), true);
	assert.equal(auditHasFailure({ ...row, missedShorterFirst: true }), true);
});

test("an absent first-page target is a known mismatch, not an unknown rank match", () => {
	const o = { candidates: ["甲"], commit: "", completed: true };
	assert.deepEqual(auditEndpoint(o, "乙", 1), { rank: null, match: false });
	assert.deepEqual(auditEndpoint(o, "乙", 8), { rank: null, match: null });
});
test("observed pages establish exact ranks and an exhausted menu proves absence", () => {
	const o = {
		candidates: ["甲"],
		commit: "",
		completed: true,
		pages: [
			{ page: 0, candidates: ["甲"] },
			{ page: 1, candidates: ["丙", "乙"], last: true },
		],
	};
	assert.deepEqual(auditEndpoint(o, "乙", 8), { rank: 8, match: true });
	assert.deepEqual(auditEndpoint(o, "丁", 15), { rank: 0, match: false });
});
test("a mid-code commit cannot certify a completed first-choice path", () => {
	assert.equal(
		auditFirst({ candidates: [], commit: "甲", completed: false }, "甲"),
		false,
	);
	assert.equal(
		auditFirst({ candidates: [], commit: "甲", completed: true }, "甲"),
		true,
	);
	assert.equal(
		auditFirst({ candidates: ["乙", "甲"], commit: "", completed: true }, "甲"),
		false,
	);
});
test("shortest-path comparison counts uppercase Shift runs rather than uppercase letters", () => {
	assert.equal(auditPhysicalKeys("abcd"), 5);
	assert.equal(auditPhysicalKeys("abcdEF"), 8);
	assert.equal(auditPhysicalKeys("aBcD"), 7);
});
