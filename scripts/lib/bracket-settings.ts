import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rootPath } from "./paths";

export type BracketSetting = {
	default: string;
	roles: Array<{ char: string; readings: string[] }>;
	buckets: string[][];
};
export function validateBracketSetting(setting: BracketSetting): void {
	assert(/^\p{Script=Han}$/u.test(setting.default), "默认追加必须是一个汉字");
	const roles = new Set<string>();
	for (const role of setting.roles) {
		assert(
			/^\p{Script=Han}$/u.test(role.char) && !roles.has(role.char),
			"连接尾字重复或不是单字",
		);
		assert(
			role.readings.length > 0 &&
				role.readings.every((r) => /^[a-zê]+[1-5]$/u.test(r)),
			"必须指定合法读音",
		);
		roles.add(role.char);
	}
	const tails = setting.buckets.flat();
	assert(
		setting.buckets.every((bucket) => bucket.length > 0),
		"禁止空字桶",
	);
	assert.equal(new Set(tails).size, tails.length, "同一尾字不能占据多个桶");
	assert.deepEqual(new Set(tails), roles, "字桶与有读音的尾字必须一一对应");
}
export const bracketSettings: {
	candidateLimit: number;
	schemas: Record<string, BracketSetting>;
} = JSON.parse(readFileSync(rootPath("config/bracket-trial.json"), "utf8"));
assert.equal(bracketSettings.candidateLimit, 6);
for (const setting of Object.values(bracketSettings.schemas))
	validateBracketSetting(setting);
