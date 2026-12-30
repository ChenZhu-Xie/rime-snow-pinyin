import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { SpellingAlgebra } from "../lib/algebra";
import { loadAuxiliarySemantics } from "../lib/auxiliary-semantics";

// Research only: frozen production inputs, no Rime/Mira invocation or schema writes.
const schema = process.argv[2] || "snow_hedao";
if (
	!["snow_hedao", "snow_hepin", "snow_huandao", "snow_chandao"].includes(schema)
)
	throw Error(schema);
const threshold = Number(process.argv[3] || 1);
if (!(threshold > 0)) throw Error("invalid threshold");
const A = "bpmfdtnlgkhjqwvxrzcsy" + (schema === "snow_chandao" ? ";/" : ""),
	B = "aeuio";
const semantics = loadAuxiliarySemantics("21x26");
if (semantics.toneDigitsByShapeMeaning !== "42310")
	throw Error("semantic invariant");
// 据冷存 sbs-aux-order-study-20261128/audit.ts 恢复，二字辅序读取当前方案。
const files = [
	"snow_pinyin.base.dict.yaml",
	"snow_pinyin.ext.dict.yaml",
	"snow_pinyin.tencent.dict.yaml",
	"snow_pinyin.user.dict.yaml",
	"snow_landao_chaifen.dict.yaml",
	"lua/snow/radical_jiandao.txt",
	"snow_bihua.dict.yaml",
	"snow_shenyun_common.yaml",
	`${schema}.schema.yaml`,
	"config/shenyun-21x26-mapping.json",
];
const hashes = Object.fromEntries(
	files.map((file) => [
		file,
		createHash("sha256").update(readFileSync(file)).digest("hex"),
	]),
);
const roots = new Map(
	readFileSync("lua/snow/radical_jiandao.txt", "utf8")
		.trim()
		.split(/\r?\n/u)
		.map((x) => x.split("\t") as [string, string]),
);
const shapes = new Map<string, string[]>();
for (const line of readFileSync("snow_landao_chaifen.dict.yaml", "utf8").split(
	/\r?\n/u,
)) {
	const [c, parts] = line.split("\t");
	if (!parts) continue;
	const encoded = [...parts]
		.map((p) => roots.get(p) || "")
		.join("")
		.replaceAll("v", "e");
	if (encoded) shapes.set(c, [encoded]);
}
const strokes = new Map<string, string[]>();
for (const line of readFileSync("snow_bihua.dict.yaml", "utf8").split(
	/\r?\n/u,
)) {
	const [c, raw] = line.split("\t"),
		match = raw?.match(/^([1-5]+)([A-Z]*)$/u);
	if (!match || [...c].length !== 1 || (match[2] && !match[2].includes("G")))
		continue;
	const encoded = [...match[1]]
		.map((d) => semantics.strokeKeysByStroke[Number(d) - 1])
		.join("");
	const values = strokes.get(c) || [];
	if (!values.includes(encoded)) values.push(encoded);
	strokes.set(c, values);
}
const algebra = new SpellingAlgebra(
	["snow_huandao", "snow_chandao"].includes(schema)
		? schema + ".schema.yaml"
		: "snow_shenyun_common.yaml",
	"shenyun_algebra",
	{ derive: false },
);
const soundCache = new Map<string, string>();
const sound = (p: string) => {
	if (!soundCache.has(p)) soundCache.set(p, algebra.apply(p));
	return soundCache.get(p)!;
};
const auxCache = new Map<string, string[]>();
function auxiliary(c: string, p: string): string[] {
	if (schema !== "snow_hepin") return shapes.get(c) || [];
	const cacheKey = c + p;
	if (auxCache.has(cacheKey)) return auxCache.get(cacheKey)!;
	const digit = p.match(/([1-5])$/u)?.[1];
	if (!digit) return [];
	const tone = semantics.toneKeysByTone[Number(digit) - 1];
	const values = strokes.get(c);
	const result = values?.length
		? [...new Set(values.map((s) => tone + s))]
		: [tone];
	auxCache.set(cacheKey, result);
	return result;
}
type Row = { id: number; codes: string[]; aux: string[][] };
const names: string[] = [],
	weights: number[] = [],
	lengths: number[] = [];
const ids = new Map<string, number>();
const rows: Row[][] = [[], [], [], [], []];
let rejectedReadings = 0,
	acceptedReadings = 0;
for (const file of files.slice(0, 4)) {
	for (const line of readFileSync(file, "utf8").split(/\r?\n/u)) {
		const [text, spelling, rawWeight] = line.split("\t");
		const weight = Number(rawWeight) || 0;
		if (weight < threshold || !spelling || !/^\p{Script=Han}{2,4}$/u.test(text))
			continue;
		const chars = [...text],
			syllables = spelling.split(" ");
		if (chars.length !== syllables.length) {
			rejectedReadings++;
			continue;
		}
		const codes = syllables.map(sound);
		if (
			codes.some(
				(c) =>
					c.length !== 2 ||
					!A.includes(c[0]) ||
					!(A + B + (schema === "snow_chandao" ? ",." : "")).includes(c[1]),
			)
		) {
			rejectedReadings++;
			continue;
		}
		const aux = chars.map((c, i) => auxiliary(c, syllables[i]));
		if (chars.length === 2 && !B.includes(codes[0][1])) continue;
		if (chars.length > 2 && !aux[1].length) continue;
		let id = ids.get(text);
		if (id === undefined) {
			id = names.length;
			ids.set(text, id);
			names.push(text);
			weights.push(weight);
			lengths.push(chars.length);
		} else weights[id] = Math.max(weights[id], weight);
		rows[chars.length].push({ id, codes, aux });
		acceptedReadings++;
	}
}
console.log(
	JSON.stringify({
		schema,
		threshold,
		words: names.length,
		acceptedReadings,
		rejectedReadings,
		phase: "loaded",
	}),
);

type Buckets = Map<string, Set<number>>;
function put(buckets: Buckets, code: string, id: number) {
	let bucket = buckets.get(code);
	if (!bucket) {
		bucket = new Set();
		buckets.set(code, bucket);
	}
	bucket.add(id);
}
function expandAux(row: Row, order: string): string[] {
	if (schema !== "snow_hepin") {
		let keys = "";
		for (let i = 0; i < order.length; i++) {
			const pos = order[i],
				key = row.aux[Number(pos) - 1][0]?.[order.indexOf(pos) === i ? 0 : 1];
			if (!key) return [];
			keys += key;
		}
		return [keys];
	}
	let values = [""];
	const used = [0, 0, 0, 0];
	for (const position of order) {
		const index = Number(position) - 1,
			offset = used[index]++;
		const keys = [
			...new Set((row.aux[index] || []).map((c) => c[offset]).filter(Boolean)),
		];
		if (!keys.length) return [];
		values = values.flatMap((prefix) => keys.map((k) => prefix + k));
	}
	return values;
}
// Explicit sound/auxiliary roles: SBS base always uses the second character's FIRST auxiliary.
function addNew(buckets: Buckets, family: 3 | 4, order: string, size: number) {
	const needed = family === 3 ? size - 2 : size - 3;
	for (const row of rows[family]) {
		for (const aux of expandAux(row, order.slice(0, needed))) {
			const code =
				row.codes[0][0] +
				aux[0] +
				row.codes[2][0] +
				(family === 4 ? row.codes[3][0] : "") +
				aux.slice(1);
			if (code.length !== size) throw Error("length mismatch");
			put(buckets, code, row.id);
		}
	}
}
const pairOrder = readFileSync(schema + ".schema.yaml", "utf8").match(
	/translator\/word_auxiliary_order:\s*"(12|21)"/u,
)?.[1];
if (!pairOrder) throw Error("Missing pair order");
function addPairs(buckets: Buckets, size: number, family: 3 | 4) {
	for (const row of rows[2]) {
		const full = row.codes[0] + row.codes[1];
		if (size === 3) {
			put(buckets, full.slice(0, 3), row.id);
			continue;
		}
		if (family === 3 ? !B.includes(full[3]) : !A.includes(full[3])) continue;
		if (size === 4) {
			put(buckets, full, row.id);
			continue;
		}
		for (const aux of expandAux(row, pairOrder!.slice(0, size - 4)))
			put(buckets, full + aux, row.id);
	}
}
const pairGroup = new Uint8Array(names.length);
for (const row of rows[2])
	pairGroup[row.id] |= B.includes(row.codes[1][1])
		? 1
		: A.includes(row.codes[1][1])
			? 2
			: 0;
const targetIds = (family: 3 | 4) =>
	names.flatMap((_, id) =>
		lengths[id] === family ||
		(lengths[id] === 2 && pairGroup[id] & (family === 3 ? 1 : 2))
			? [id]
			: [],
	);
function emptyScores() {
	const scores = new Float64Array(names.length);
	scores.fill(Infinity);
	return scores;
}
function update(buckets: Buckets, size: number, best: Float64Array) {
	const bucketSizes: number[] = [];
	let ties = 0;
	for (const bucket of buckets.values()) {
		const ordered = [...bucket].sort(
			(a, b) =>
				weights[b] - weights[a] ||
				(names[a] < names[b] ? -1 : names[a] > names[b] ? 1 : 0),
		);
		bucketSizes.push(ordered.length);
		for (let index = 0; index < ordered.length; index++) {
			if (index && weights[ordered[index]] === weights[ordered[index - 1]])
				ties++;
			// Cost units: each code key=1; three-code first choice requires Space=1;
			// non-first selection=2, rejected-candidate scan=1/6, page action=1.
			// This is a static proxy, NOT measured latency or native Rime ranking.
			const cost =
				size +
				(index === 0
					? size === 3
						? 1
						: 0
					: 2 + index / 6 + Math.floor(index / 6));
			best[ordered[index]] = Math.min(best[ordered[index]], cost);
		}
	}
	bucketSizes.sort((a, b) => a - b);
	return {
		occupied: buckets.size,
		median: bucketSizes[Math.ceil(bucketSizes.length * 0.5) - 1] || 0,
		p95: bucketSizes[Math.ceil(bucketSizes.length * 0.95) - 1] || 0,
		max: bucketSizes.at(-1) || 0,
		tiedRankAdjacencies: ties,
	};
}
function summary(best: Float64Array, targets: number[]) {
	let total = 0,
		sum = 0,
		unreachable = 0;
	const groups: Record<
		string,
		{ weight: number; cost: number; unreachable: number }
	> = {};
	for (const id of targets) {
		const group = (groups[lengths[id]] ||= {
			weight: 0,
			cost: 0,
			unreachable: 0,
		});
		const cost = best[id];
		if (!Number.isFinite(cost)) {
			unreachable++;
			group.unreachable++;
			continue;
		}
		total += weights[id];
		sum += weights[id] * cost;
		group.weight += weights[id];
		group.cost += weights[id] * cost;
	}
	return {
		weightedCost: sum / total,
		words: targets.length,
		totalWeight: total,
		unreachable,
		byWordLength: Object.fromEntries(
			Object.entries(groups).map(([k, v]) => [
				k,
				{ ...v, weightedCost: v.cost / v.weight },
			]),
		),
	};
}
function orders3() {
	const found: string[] = [];
	function walk(order: string, counts: number[]) {
		if (order.length === 4) {
			if (counts.every((n) => n > 0)) found.push(order);
			return;
		}
		for (let i = 0; i < 3; i++)
			if (counts[i] < 2) {
				const next = [...counts];
				next[i]++;
				walk(order + (i + 1), next);
			}
	}
	walk("2", [0, 1, 0]);
	return found;
}
const orders4 = [1, 3, 4].flatMap((a) =>
	[1, 3, 4].filter((b) => a !== b).map((b) => `2${a}${b}`),
);
type Trial = ReturnType<typeof summary> & {
	order: string;
	stages: Record<string, ReturnType<typeof update>>;
};
type Family = {
	rootStats: ReturnType<typeof update>;
	ranked: Trial[];
	restricted: Trial[];
};
const result = {
	schema,
	threshold,
	pairOrder,
	createdAt: new Date().toISOString(),
	hashes,
	method: {
		scope:
			"SBS mixed branches only; B2 fixed; max six keys; static max dictionary weight per text, lexical tie break; no user learning, fixed overrides, native quality or length balance",
		score:
			"min over valid prefixes: code length + (first-choice at length 3 ? 1 : 0); non-first adds 2 + rejected/6 + floor(rejected/6)",
		shapeRepeat: "next shape key of same character",
		toneRepeat: "tone then first allowed G/untagged stroke of same character",
		search3:
			"B2 fixed, all three characters covered, exactly one character repeated, each at most two auxiliary keys",
		search4:
			"B2 fixed, ordered pairs of distinct first auxiliaries from characters 1,3,4",
	},
	input: { words: names.length, acceptedReadings, rejectedReadings },
	families: {} as Record<string, Family>,
};
// Stage three is invariant for all searched policies and has two/three-word competition.
let buckets: Buckets = new Map();
addPairs(buckets, 3, 3);
addNew(buckets, 3, "2", 3);
const base = emptyScores(),
	rootStats = update(buckets, 3, base);
buckets.clear();
Bun.gc(true);
for (const family of [3, 4] as const) {
	const targets = targetIds(family),
		policies = family === 3 ? orders3() : orders4,
		records: Trial[] = [];
	for (const order of policies) {
		const best = family === 3 ? base.slice() : emptyScores();
		if (family === 4) for (const row of rows[2]) best[row.id] = base[row.id];
		const stages: Trial["stages"] = {};
		if (family === 3) stages[3] = rootStats;
		for (let size = 4; size <= 6; size++) {
			const stage: Buckets = new Map();
			addPairs(stage, size, family);
			addNew(stage, family, order, size);
			stages[size] = update(stage, size, best);
			stage.clear();
			Bun.gc(true);
		}
		const record = { order, ...summary(best, targets), stages };
		if (record.unreachable || !Number.isFinite(record.weightedCost))
			throw Error("混合辅序存在不可达目标：" + order);
		records.push(record);
		console.log(
			JSON.stringify({
				schema,
				threshold,
				family,
				order,
				weightedCost: record.weightedCost,
				unreachable: record.unreachable,
			}),
		);
	}
	records.sort(
		(a, b) => a.weightedCost - b.weightedCost || a.order.localeCompare(b.order),
	);
	result.families[family] = {
		rootStats,
		ranked: records,
		restricted: records.filter((r) =>
			family === 3
				? ["2313", "2331"].includes(r.order)
				: ["214", "241"].includes(r.order),
		),
	};
}
mkdirSync("output/sbs-orders", { recursive: true });
const destination = new URL(
	`../../output/sbs-orders/${schema}-weight-${threshold}.json`,
	import.meta.url,
);
writeFileSync(destination, JSON.stringify(result, null, 2) + "\n");
console.log(
	JSON.stringify({
		schema,
		threshold,
		output: destination.pathname,
		winners: Object.fromEntries(
			Object.entries(result.families).map(([k, v]) => [
				k,
				{
					order: v.ranked[0].order,
					score: v.ranked[0].weightedCost,
					restricted: v.restricted.map((r) => ({
						order: r.order,
						score: r.weightedCost,
					})),
				},
			]),
		),
	}),
);
