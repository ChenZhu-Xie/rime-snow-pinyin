/** 隔离验证受限分配；仅重排实际候选，不注入合成字、不修改生产文件。 */
import assert from "node:assert/strict";
import {
	cpSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { RimeCandidateOracle } from "../lib/rime-candidate-oracle";
import { copyRimeDependencies } from "../lib/rime-dependencies";
import { rootPath } from "../lib/paths";
import { physicalKeys } from "../lib/character-first-choice";
const [schema] = process.argv.slice(2);
const base = rootPath("output/single-repair-v4");
const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const plan = read(
	join(base, "route-allocation-preserve-length.json"),
).result.find((r: any) => r.schema === schema);
assert.ok(plan, "需要五个道系列 schema_id");
const output = resolve(`output/single-allocation-verified/${schema}`),
	source = join(output, "source");
mkdirSync(join(source, "spec/fixtures"), { recursive: true });
for (const name of readdirSync(rootPath()))
	if (/^snow_.*\.(yaml|txt)$/.test(name) && !name.endsWith(".custom.yaml"))
		cpSync(rootPath(name), join(source, name));
cpSync(rootPath("lua"), join(source, "lua"), {
	recursive: true,
	filter: (p) => !p.replaceAll("\\", "/").includes("/lua/snow/bin"),
});
cpSync(
	rootPath("spec/fixtures/default.yaml"),
	join(source, "spec/fixtures/default.yaml"),
);
copyRimeDependencies(rootPath(), source);
const changes = new Map<string, string>();
for (const w of plan.witnesses)
	for (const c of w.changes) changes.set(c.text, c.after);
const audit = read(join(base, "run", schema, "audit.json")).results[0]
	.characters;
const options = {
	popping: true,
	buffered: false,
	character: false,
	ascii_mode: false,
	full_shape: false,
	traditionalization: false,
};
function query(
	oracle: RimeCandidateOracle,
	text: string,
	code: string,
	fresh = false,
) {
	const prefixes: any[] = [];
	const result = oracle.observeUncached(code, fresh, (prefix, row) =>
		prefixes.push({ code: prefix, ...row }),
	);
	const choice = prefixes.find(
		(r) => r.completed && (r.commit || r.candidates[0]) === text,
	);
	return {
		text,
		code,
		choice: choice
			? { code: choice.code, keys: physicalKeys(choice.code) }
			: null,
		result,
		prefixes,
	};
}
const control = new RimeCandidateOracle([schema], {
	sourceDirectory: source,
	cacheRoot: join(output, "control-cache"),
	compiledCacheRoot: rootPath("output/oracle-comparison/compiled"),
});
const controlRows = [];
let controlFingerprint = "";
try {
	control.selectSchema(schema);
	control.setOptions(options);
	controlFingerprint = control.cacheDirectory().split(/[\\/]/).at(-1)!;
	for (const [text, code] of changes) {
		const row = query(control, text, code);
		assert.ok(
			row.result.completed &&
				!row.result.commit &&
				row.result.candidates.includes(text),
			`当前候选中缺少目标 ${text}/${code}`,
		);
		controlRows.push(row);
	}
} finally {
	control.close();
}
const owners = [...changes]
	.map(([text, code]) => `[${JSON.stringify(code)}]=${JSON.stringify(text)}`)
	.join(",\n");
writeFileSync(
	join(source, "lua/snow/allocation_trial.lua"),
	`-- 隔离实验：原候选排序，最多检查100项，不合成候选。
local snow = require "snow.snow"
local owners = {${owners}}
local filter = {}
function filter.tags_match(segment) return segment:has_tag("abc") end
function filter.func(translation, env)
 local context = env.engine.context
 local code = (snow.current(context) or "") .. (context:get_property("shape_input") or "")
 local target = owners[code]
 if not target then for c in translation:iter() do yield(c) end; return end
 local pending, emitted = {}, false
 for c in translation:iter() do
  if emitted then yield(c)
  elseif (c.comment or ""):find("📌",1,true) or (c.comment or ""):find("📍",1,true) or utf8.len(c.text) ~= 1 or c.type == "user_phrase" then
   for _, p in ipairs(pending) do yield(p) end; pending={}; yield(c); emitted=true
  elseif c.text == target then
   yield(c); for _, p in ipairs(pending) do yield(p) end; pending={}; emitted=true
  else
   pending[#pending+1]=c
   if #pending>=100 then for _,p in ipairs(pending) do yield(p) end; pending={}; emitted=true end
  end
 end
 for _,p in ipairs(pending) do yield(p) end
end
return filter
`,
);
let inserted = 0;
for (const name of readdirSync(source).filter((n) => n.endsWith(".yaml"))) {
	const p = join(source, name),
		content = readFileSync(p, "utf8");
	if (content.includes("    - lua_filter@*snow.postpone")) {
		writeFileSync(
			p,
			content.replace(
				"    - lua_filter@*snow.postpone",
				"    - lua_filter@*snow.allocation_trial\n    - lua_filter@*snow.postpone",
			),
		);
		inserted++;
	}
}
assert.ok(inserted);
const oracle = new RimeCandidateOracle([schema], {
	sourceDirectory: source,
	cacheRoot: join(output, "trial-cache"),
	compiledCacheRoot: rootPath("output/oracle-comparison/compiled"),
});
try {
	oracle.selectSchema(schema);
	oracle.setOptions(options);
	const chainRows = [...changes].map(([text, code]) =>
		query(oracle, text, code),
	);
	const retained: any[] = [],
		regressions: any[] = [];
	// 每个原有首选字至少复核原最短路线；分配改道时同时核查新路线，不能遗漏受前缀影响的其他字。
	for (const row of audit.filter((r: any) => r.choice)) {
		const old = query(oracle, row.text, row.choice.code);
		if (retained.length % 1000 === 0) {
			assert.deepEqual(
				query(oracle, row.text, row.choice.code, true),
				old,
				"复用与独立会话观测不一致",
			);
		}
		let best = old.choice;
		const assigned = chainRows.find((r) => r.text === row.text)?.choice;
		if (assigned && (!best || assigned.keys < best.keys)) best = assigned;
		const record = { text: row.text, before: row.choice, after: best };
		retained.push(record);
		if (!best || best.keys > row.choice.keys)
			regressions.push({ ...record, originalRoute: old });
		if (retained.length % 2000 === 0)
			console.log(`${schema}: ${retained.length} 原有首选已核验`);
	}
	const missing = new Set(
		audit.filter((r: any) => r.rank > 0 && !r.choice).map((r: any) => r.text),
	);
	const gained = chainRows.filter((r) => missing.has(r.text) && r.choice);
	const failed = chainRows.filter((r) => !r.choice);
	const report = {
		schema,
		contract:
			"候选前置在原首选后置之前执行；不跨固顶、词语或学习词；扫描上限100。仅核验原最短路线及分配路线，失败不等于所有替代路径均不可达。",
		controlFingerprint,
		fingerprint: oracle.cacheDirectory().split(/[\\/]/).at(-1),
		controlRows,
		chainRows,
		retained,
		regressions,
		gained,
		failed,
	};
	writeFileSync(
		join(output, "report.json"),
		JSON.stringify(report, null, 2) + "\n",
	);
	console.log(
		JSON.stringify({
			schema,
			planned: changes.size,
			gained: gained.map((r) => r.text),
			failed: failed.map((r) => r.text),
			verified: retained.length,
			regressions: regressions.map((r) => r.text),
		}),
	);
} finally {
	oracle.close();
}
