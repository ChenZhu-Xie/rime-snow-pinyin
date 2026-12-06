/** Resident, exact-to-static-model scoring of frozen sound-group layouts. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { deserialize } from "bun:jsc";
import { createInterface } from "node:readline";
const { validateLayout, ALPHABET } = require("../research/ckt61-template.js");
const { loadMotor } = require("../research/ckt_v6_motor_adapter.js");
const {
	choose,
	postponed,
	searchParameters,
	scenarios,
} = require("../research/ckt61-core.js");
const { powerScores } = require("../research/ckt61-power.js");

export function prepare(file: string, benchmark: string) {
	const data = deserialize(readFileSync(file));
	if (data.version !== 2)
		throw Error("compact version 2 required; run pack-ckt61.ts");
	const calibration = JSON.parse(
		readFileSync(join(dirname(file), "motor-calibration.json"), "utf8"),
	);
	const model = loadMotor(benchmark, { blockError: true, calibration });
	for (const [file, hash] of Object.entries(data.motorHashes))
		if (model.hashes[file] !== hash) throw Error(`changed motor input ${file}`);
	const old = require(join(benchmark, "tools/ckt_v4_model.js"));
	const order = data.order;
	const lengthText = Array.from({ length: 256 }, (_, i) => "字".repeat(i));
	const fixed = new Map<string, number>(data.fixed);
	const longTemplate = new Uint8Array(data.signatureOffsets.length - 1);
	for (let i = 0; i < longTemplate.length; i++) {
		const begin = data.signatureOffsets[i],
			end = data.signatureOffsets[i + 1];
		if (end - begin < 5 || data.tokens[begin + 4] < 78) continue;
		let eligible = true;
		for (let j = begin; j < end; j++)
			if (data.tokens[j] % 78 >= 26) {
				eligible = false;
				break;
			}
		if (eligible) longTemplate[i] = 1;
	}
	const longRank = new Uint32Array(data.routeIds.length);
	for (let ti = 0; ti < data.targets.length; ti++)
		for (let ri = data.taskOffsets[ti]; ri < data.taskOffsets[ti + 1]; ri++) {
			const signature = data.routeIds[ri];
			if (!longTemplate[signature]) continue;
			let rank = 1,
				found = false;
			for (
				let j = data.competitorOffsets[signature];
				j < data.competitorOffsets[signature + 1];
				j++
			) {
				const id = data.competitorIds[j];
				if (id === data.targets[ti]) found = true;
				if (order[id] < order[data.targets[ti]]) rank++;
			}
			if (found) longRank[ri] = rank;
		}
	return {
		data,
		score(layout: any, options: any = {}) {
			validateLayout(layout);
			const start = performance.now();
			const motorCache = new Map<string, number>();
			const intervalCost = (code: string) => {
				if (code.length < 2) return 0;
				const physical = code.toUpperCase();
				let cost = motorCache.get(physical);
				if (cost === undefined) {
					cost = model.native(physical)?.upperMs;
					if (!Number.isFinite(cost)) throw Error(`unsupported motor ${code}`);
					motorCache.set(physical, cost!);
				}
				return cost;
			};
			const letters = layout.initial + layout.final + ALPHABET;
			const lookup = letters + letters.toUpperCase();
			const reuseLong =
				new Set(layout.initial).size === 26 && !options.forceRebuildLong;
			const decodeAt = (i: number) => {
				let code = "";
				for (
					let j = data.signatureOffsets[i];
					j < data.signatureOffsets[i + 1];
					j++
				)
					code += lookup[data.tokens[j]];
				return code;
			};
			const codes: string[] = new Array(data.signatureOffsets.length - 1);
			for (let i = 0; i < codes.length; i++) {
				if (!(reuseLong && longTemplate[i])) codes[i] = decodeAt(i);
			}
			const buckets = new Map<string, number | number[]>();
			for (let i = 0; i < codes.length; i++) {
				if (codes[i] === undefined) continue;
				const code = codes[i],
					prior = buckets.get(code);
				if (prior === undefined) buckets.set(code, i);
				else if (typeof prior === "number") buckets.set(code, [prior, i]);
				else prior.push(i);
			}
			const menus = new Map<string, number[]>();
			function menu(code: string): number[] {
				const cached = menus.get(code);
				if (cached) return cached;
				const entry = buckets.get(code),
					raw: number[] = [];
				if (entry !== undefined)
					for (const template of typeof entry === "number" ? [entry] : entry)
						for (
							let j = data.competitorOffsets[template];
							j < data.competitorOffsets[template + 1];
							j++
						)
							raw.push(data.competitorIds[j]);
				if (raw.length <= 1 && !fixed.has(code)) return raw;
				let values = [...new Set(raw)].sort((a, b) => order[a] - order[b]);
				if (
					data.capacity === "21x26" &&
					code.length >= 4 &&
					/^[a-z]+$/.test(code)
				)
					values = old
						.lengthBalanceRows(
							values.map((id) => ({
								text: lengthText[Math.min(data.lengths[id], 255)],
								id,
							})),
							{ pageSize: 6, maximumCandidates: 120 },
						)
						.map((r: any) => r.id);
				const owner = fixed.get(code);
				if (owner !== undefined)
					values = [owner, ...values.filter((id) => id !== owner)];
				const known = new Map<number, number>();
				if (!(/[A-Z]/.test(code) && code.length >= 5))
					for (let n = 1; n < code.length; n++) {
						const prefix = code.slice(0, n);
						if (!buckets.has(prefix)) continue;
						const first = menu(prefix)[0];
						if (first !== undefined) known.set(first, n);
					}
				const result = postponed(values, known, owner);
				menus.set(code, result);
				return result;
			}
			const built = performance.now();
			const maxRssMiB = Number(process.env.CKT61_MAX_RSS_MIB || 4096);
			let lastGcRss = 0;
			const checkMemory = () => {
				if (
					process.memoryUsage().rss / 1048576 >
					Math.min(Math.max(2048, lastGcRss + 256), maxRssMiB * 0.9)
				) {
					Bun.gc(true);
					lastGcRss = process.memoryUsage().rss / 1048576;
				}
				if (process.memoryUsage().rss / 1048576 > maxRssMiB)
					throw Error(
						`resident scoring exceeded ${maxRssMiB} MiB memory guard`,
					);
			};
			checkMemory();
			const parameters = options.legacyEngineering
				? scenarios().central
				: searchParameters(options.shiftRunMs ?? 70);
			const tracks = Array.from({ length: 5 }, () => ({
				mass: 0,
				tasks: 0,
				motor: 0,
				cognitive: 0,
				keys: 0,
				selections: 0,
				aux: 0,
				length: 0,
				oneMass: 0,
			}));
			let missing = 0;
			for (let ti = 0; ti < data.targets.length; ti++) {
				if (ti % 10000 === 0) checkMemory();
				const t = {
					target: data.targets[ti],
					weight: data.weights[ti],
					length: data.taskLengths[ti],
					fixed: data.taskFixed[ti]
						? String.fromCharCode(data.taskFixed[ti])
						: "",
				};
				const paths = new Map<string, any>();
				for (
					let ri = data.taskOffsets[ti];
					ri < data.taskOffsets[ti + 1];
					ri++
				) {
					const signature = data.routeIds[ri],
						aux = data.routeAux[ri];
					const code = codes[signature] ?? decodeAt(signature),
						rank =
							reuseLong && longTemplate[signature]
								? longRank[ri]
								: menu(code).indexOf(t.target) + 1;
					if (!rank) continue;
					paths.set(`${code}:${aux}`, {
						code,
						aux,
						rank,
						intervals: 0,
						fixed: false,
					});
				}
				if (t.fixed)
					paths.set(t.fixed, {
						code: t.fixed,
						aux: 0,
						rank: 1,
						intervals: 0,
						fixed: true,
					});
				if (!paths.size) {
					missing++;
					continue;
				}
				const candidates = [...paths.values()];
				for (const p of candidates) {
					p.selections = Number(p.rank > 1);
					const shift = (
						p.code.match(
							parameters.motor.shiftRunMs === undefined ? /[A-Z]/g : /[A-Z]+/g,
						) || []
					).length;
					p.keys = p.code.length + shift + Math.floor((p.rank - 1) / 6) + 1;
				}
				const minSelections = Math.min(...candidates.map((p) => p.selections));
				const minKeys = Math.min(
					...candidates
						.filter((p) => p.selections === minSelections)
						.map((p) => p.keys),
				);
				const finalists = candidates
					.filter((p) => p.selections === minSelections && p.keys === minKeys)
					.map((p) => {
						const intervals = intervalCost(p.code);
						return { ...p, intervals };
					});
				const p = choose(finalists, parameters),
					track = tracks[Math.min(t.length, 5) - 1];
				track.tasks++;
				track.mass += t.weight;
				track.length += t.weight * t.length;
				for (const field of [
					"motor",
					"cognitive",
					"keys",
					"selections",
					"aux",
				] as const)
					track[field] += t.weight * p[field];
				if (p.fixed) track.oneMass += t.weight;
			}
			if (missing) throw Error(`missing ${missing} targets`);
			const scores = options.references
				? powerScores(
						{
							...options.references.costs,
							candidate: tracks.map((t) => (t.motor + t.cognitive) / t.mass),
						},
						options.references.q,
					).scores
				: undefined;
			return {
				score: scores?.candidate,
				scheme: data.id,
				tracks,
				taskHash: data.taskHash,
				seconds: (performance.now() - start) / 1000,
				buildSeconds: (built - start) / 1000,
			};
		},
	};
}
if (import.meta.main) {
	const [
		file,
		benchmark = "D:/C2D/Desktop/Code/Lua/inputMethod/shuangpin-layout-benchmark",
	] = process.argv.slice(2);
	const start = performance.now(),
		worker = prepare(file, benchmark);
	Bun.gc(true);
	console.log(
		JSON.stringify({
			ready: true,
			retainedMiB: process.memoryUsage().rss / 1048576,
			scheme: worker.data.id,
			tasks: worker.data.targets.length,
			initializationSeconds: (performance.now() - start) / 1000,
			identity: { initial: ALPHABET, final: ALPHABET },
		}),
	);
	for await (const line of createInterface({
		input: process.stdin,
		crlfDelay: Infinity,
	})) {
		const request = JSON.parse(line);
		try {
			const begin = performance.now();
			const response = worker.score(request.layout, request.options);
			const beforeGcMiB = process.memoryUsage().rss / 1048576;
			Bun.gc(true);
			console.log(
				JSON.stringify({
					id: request.id,
					...response,
					computeSeconds: response.seconds,
					seconds: (performance.now() - begin) / 1000,
					beforeGcMiB,
					retainedMiB: process.memoryUsage().rss / 1048576,
					peakMiB: process.resourceUsage().maxRSS / 1024,
				}),
			);
		} catch (error) {
			console.log(JSON.stringify({ id: request.id, error: String(error) }));
		}
	}
}
