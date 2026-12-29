import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { rootPath } from "./lib/paths";

// 仅显式导入本机 benchmark；日常生成和 CI 使用仓库内冻结数据。
const directory = process.argv[2];
if (!directory)
	throw new Error("用法：bun scripts/import-liudao.ts <benchmark 目录>");
const id = "T2323-WSX5P-G9-M14-D1";
const sha256 = (value: string | Buffer) =>
	createHash("sha256").update(value).digest("hex");
const files = [
	"a7_CKT_R11.html",
	"research/config/toned-2323-wsx5p-g9-m14-d1.json",
];
const contents = files.map((file) => readFileSync(resolve(directory, file)));
const html = contents[0].toString("utf8");
const start = html.indexOf('<script id="payload"');
assert.ok(start >= 0, "缺少 R11 payload");
const from = html.indexOf(">", start) + 1;
const payload = JSON.parse(
	gunzipSync(
		Buffer.from(html.slice(from, html.indexOf("</script>", from)), "base64"),
	).toString(),
);
const config = JSON.parse(contents[1].toString());
const native = payload.tonedContractBenchmark.schemes.research[id];
assert.equal(config.id, id);
assert.equal(native.id, id);
assert.equal(native.layoutId, "WSX5P-2323-ec5d877c3915");
assert.equal(config.layoutId, native.layoutId);
const rhymeAtoms = [...native.memory.audit.groups]
	.sort((a: any, b: any) => {
		const position = (group: any) =>
			config.state.groupKeys[0].findIndex((_: string, i: number) =>
				group.keys.every(
					(key: string, row: number) => config.state.groupKeys[row][i] === key,
				),
			);
		return position(a) - position(b);
	})
	.map(({ roots }: any, i: number) => ({
		name: roots.join("-"),
		roots,
		finals: [
			["a", "ia", "ua", "er", "ong", "iong", "v"],
			["ai", "uai", "ang", "iang", "uang"],
			["an", "ian", "uan", "van"],
			["ao", "iao"],
			["e", "ie", "ve", "ei", "uei", "eng", "ueng"],
			["uen", "en", "in", "vn", "ing", "o", "io", "uo"],
			["i"],
			["ou", "iou"],
			["u"],
		][i],
	}));
assert.deepEqual(native.contract.wordAuxiliaryPolicy, {
	word2: "21",
	word3: "231",
	word4: "41",
});
const previous = JSON.parse(
	readFileSync(rootPath("config/snow-jiandao-toned-mapping.json"), "utf8"),
);
assert.deepEqual(
	config.wordAuxiliaryPolicy,
	native.contract.wordAuxiliaryPolicy,
);
assert.equal(config.ckt61.score, native.ckt.v61.score);
const bucketSummary = (codes: string[]) => {
	const buckets = new Map<string, number>();
	for (const code of codes) buckets.set(code, (buckets.get(code) ?? 0) + 1);
	const collisions = [...buckets.values()].filter((count) => count > 1);
	return {
		occupiedBuckets: buckets.size,
		vacantBuckets: 529 - buckets.size,
		collisionBuckets: collisions.length,
		affectedSyllables: collisions.reduce((a, b) => a + b, 0),
	};
};
const output = {
	id,
	name: config.name,
	sourceRepository: "more-14-different/shuangpin-layout-benchmark",
	sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], {
		cwd: directory,
		encoding: "utf8",
		windowsHide: true,
	}).trim(),
	cktV51ShapeOnly: native.ckt.v51.score,
	cktV52ShapeOnly: native.ckt.v52.score,
	sourceFiles: Object.fromEntries(
		files.map((file, i) => [file, sha256(contents[i])]),
	),
	config,
	pinyin: payload.pinyin,
	tonedCodes: native.tonedCodes,
	firstByKey: native.keyboards.firstByKey,
	rhymeAtoms,
	previousLayoutAudit: {
		id: previous.layoutId,
		capacity: 441,
		...bucketSummary(Object.values(previous.referenceTonedCodes)),
		vacantBuckets:
			441 - new Set(Object.values(previous.referenceTonedCodes)).size,
		runtimeVacantCodes: previous.runtimeVacantCodes,
	},
	researchSummary: bucketSummary(
		native.tonedCodes
			.flat()
			.filter(Boolean)
			.map((code: string) => code.toLowerCase()),
	),
};
assert.equal(output.researchSummary.occupiedBuckets, 498);
writeFileSync(
	rootPath("docs/liudao-wsx5p-source.json"),
	`${JSON.stringify(output, null, 2)}\n`,
);
console.log(
	`${id}：冻结 ${payload.pinyin.length} 组音节、${native.inventory.legalTonedSyllables} 个带调读音及来源摘要。`,
);
