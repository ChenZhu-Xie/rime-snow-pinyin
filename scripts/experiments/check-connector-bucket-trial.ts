/** 仅核对 Actions 构件中的试验候选，不调用真实 Rime。 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { rootPath } from "../lib/paths";
import { createHash } from "node:crypto";
const directory = resolve(process.argv[2]);
const expected = JSON.parse(
	readFileSync(
		rootPath("scripts/data/connector-bucket-trial-expected.json"),
		"utf8",
	),
);
const results: any[] = [];
for (const name of readdirSync(directory, { recursive: true })) {
	if (typeof name !== "string" || !name.endsWith("observations.jsonl"))
		continue;
	const file = join(directory, name),
		mp = join(dirname(file), "manifest.json");
	if (!existsSync(mp)) continue;
	const manifest = JSON.parse(readFileSync(mp, "utf8"));
	if (!manifest.collectionContract) continue;
	assert.equal(manifest.collectionContract, "per-key-menu-v1");
	assert(manifest.sessionAudit.isolatedEqualsReused);
	for (const [path, hash] of Object.entries(manifest.sources))
		assert.equal(
			createHash("sha256")
				.update(readFileSync(rootPath(path), "utf8").replaceAll("\r\n", "\n"))
				.digest("hex"),
			hash,
			`试验资源已变化：${path}`,
		);
	const records = readFileSync(file, "utf8")
		.trim()
		.split(/\r?\n/u)
		.map((s) => JSON.parse(s));
	assert.equal(records.length, manifest.probes[0].codes.length);
	const rows = new Map(records.map((row) => [row.code, row]));
	const schema = manifest.probes[0].schema;
	assert(expected.schemas[schema]);
	let changed = 0,
		longPairs = 0,
		boundaries = 0;
	const longDifferences: any[] = [];
	for (const [input, text] of Object.entries(
		expected.schemas[schema].changed,
	)) {
		const raw: any = rows.get(input),
			confirmed: any = rows.get(input + " ");
		assert(raw && confirmed, `缺试验入口：${input}`);
		assert(!raw.commit);
		assert.equal(raw.candidates[0]?.text, text, `${schema}/${input}`);
		assert.equal(confirmed.commit, text, `${schema}/${input}确认`);
		assert.equal(confirmed.candidates.length, 0);
		changed++;
		const next: any = rows.get(input + "b"),
			base: any = rows.get("b");
		assert(next && base);
		assert.equal(next.commit, text, `${schema}/${input}顶屏`);
		assert.deepEqual(
			next.candidates,
			base.candidates,
			`${schema}/${input}顶屏后的新核心`,
		);
		boundaries++;
	}
	for (const [input, row] of rows as Map<string, any>) {
		if (!/^[a-z]{3,6}\[$/u.test(input)) continue;
		const leaf = input.slice(0, -1),
			other: any = rows.get(leaf.slice(0, 2) + "[" + leaf.slice(2));
		assert(other, `缺前置标记：${input}`);
		const first: any = rows.get(input + " "),
			second: any = rows.get(leaf.slice(0, 2) + "[" + leaf.slice(2) + " ");
		assert(first && second);
		if (
			row.commit !== other.commit ||
			JSON.stringify(row.candidates.map((c: any) => c.text)) !==
				JSON.stringify(other.candidates.map((c: any) => c.text)) ||
			first.commit !== second.commit
		)
			longDifferences.push({
				input,
				other: other.code,
				raw: row,
				early: other,
				commit: first.commit,
				earlyCommit: second.commit,
			});
		longPairs++;
	}
	results.push({
		schema,
		runtime: manifest.runtime,
		changed,
		boundaries,
		longPairs,
		productionReady: false,
		longDifferences,
	});
}
assert(results.length, "没有已完成的逐键试验构件");
writeFileSync(
	join(directory, "trial-verification.json"),
	JSON.stringify({ results }, null, 2) + "\n",
);
console.log(
	JSON.stringify(
		results.map(({ longDifferences, ...row }) => ({
			...row,
			longDifferences: longDifferences.length,
		})),
	),
);
