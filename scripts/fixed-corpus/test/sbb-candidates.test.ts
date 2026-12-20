import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	SBB_BUCKET_LIMIT,
	generateSbbBucketText,
	sbbSchemas,
} from "../../generate-sbb-candidates";
import { ROOT, rootPath } from "../../lib/paths";
import { runtimeAssetFiles } from "../../lib/runtime-assets";

test("五套 21×21 声辅辅自由候选索引覆盖 525 槽、按 2→3→4 字词排序截断且纳入运行时资产", () => {
	const assets = new Set(runtimeAssetFiles(ROOT));
	for (const schema of sbbSchemas) {
		const rel = `lua/snow/sbb_candidates/${schema}.txt`;
		assert.equal(assets.has(rel), true, `${rel} 必须登记为运行时资产`);
		const actual = readFileSync(rootPath(rel), "utf8").replace(/\r\n/gu, "\n");
		if (schema === "snow_liandao") {
			assert.equal(actual, generateSbbBucketText(schema), `${rel} 未同步`);
		}
		const lines = actual.trimEnd().split("\n");
		assert.equal(lines.length, 525, `${schema} 应有 525 槽`);
		for (const line of lines) {
			const [code, rest] = line.split("\t");
			assert.match(code, /^[bpmfdtnlgkhjqxzcsrywe][aviuo]{2}$/u);
			const words = rest.split(" ");
			assert.ok(
				words.length >= 1 && words.length <= SBB_BUCKET_LIMIT,
				`${schema} ${code} 候选数超限：${words.length}`,
			);
			let previousLength = 2;
			for (const word of words) {
				const length = [...word].length;
				assert.ok(
					length >= 2 && length <= 4,
					`${schema} ${code} 不得含五字及以上或单字：${word}`,
				);
				assert.ok(
					length >= previousLength,
					`${schema} ${code} 必须按 2→3→4 字词分层排序：${word}`,
				);
				previousLength = length;
			}
		}
	}
});
