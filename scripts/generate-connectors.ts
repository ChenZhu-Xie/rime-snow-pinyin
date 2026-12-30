import { connectorShortcutPlan } from "./lib/connector-shortcuts";
import { connectorFileKey, connectorUpper } from "./lib/connector-keys";
// Bounded static candidate index for the opt-in pending connector experiment.
import {
	createReadStream,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { createInterface } from "node:readline";
import { rootPath } from "./lib/paths";
import {
	connectorFirstChoices,
	promoteConnectorFirst,
	qualifiedConnectorFallback,
} from "./lib/connector-first-choices";
import {
	type BenchmarkSchemeId,
	exactShapeCodes,
	pronunciationCodes,
	initialPairCodes,
	sbsCodes,
} from "./lib/benchmark-schemes";

type Role = { char: string; side: "pre" | "post"; readings: string[] };
type Key = {
	default: string;
	roles: Role[];
	fallbackRoles?: Role[];
	ordered?: boolean;
	buckets?: string[][];
	singleOnly?: boolean;
};
export function rolePriority(key: Key, role: Role): number {
	if (key.buckets)
		return key.buckets.findIndex((bucket) => bucket.includes(role.char));
	return key.ordered ? key.roles.indexOf(role) : 0;
}
export function validateBuckets(key: Key): void {
	if (!key.buckets) return;
	const chars = key.buckets.flat();
	if (
		key.ordered ||
		key.buckets.some((bucket) => bucket.length === 0) ||
		new Set(chars).size !== chars.length ||
		chars.length !== key.roles.length ||
		key.roles.some((role) => role.side !== "post" || !chars.includes(role.char))
	)
		throw new Error("Invalid connector buckets");
}
type Settings = {
	candidateLimit: number;
	schemas: Record<
		string,
		{ benchmark: BenchmarkSchemeId; keys: Record<string, Key> }
	>;
};
const settings: Settings = JSON.parse(
	readFileSync(rootPath("config/connector-trial.json"), "utf8"),
);
const S = "[bpmfdtnlgkhjqwvxrzcsy;/]",
	B = "[aeuio]";
const longWordCore = new RegExp(`^${S}{4}$`);
const corePatterns = [false, true].map(
	(longSingle) =>
		new RegExp(
			`^(?:${S}|${S}[a-z;,./]${B}${longSingle ? "*" : "{0,4}"}|${S}[a-z;,./]${S}|${S}[a-z;,./]${S}[a-z;,./]${B}{0,2}|${S}{3}${B}{1,3}|${S}${B}${S}${B}{0,3})$`,
		),
);
export function legalCore(code: string, longSingle = false): boolean {
	return (
		!longWordCore.test(code) && corePatterns[longSingle ? 1 : 0].test(code)
	);
}

// 普通单字码保留叶节点供前缀查询；换辅码加 = 标记，只接受完整输入。
export function compactSingleCodes(
	codes: Set<string>,
	exact: ReadonlySet<string> = new Set(),
): string[] {
	const sorted = [...codes].filter((code) => !exact.has(code)).sort();
	for (const code of sorted) {
		if (code.length > 1 && !codes.has(code.slice(0, -1)))
			throw new Error(`Missing single-code prefix: ${code}`);
	}
	const leaves = sorted.filter((code, i) => !sorted[i + 1]?.startsWith(code));
	const extras = [...exact].map((code) => {
		if (code.length !== 6 || !codes.has(code))
			throw new Error("Invalid exact shape code: " + code);
		return "=" + code;
	});
	return extras.sort().concat(leaves);
}

const occupiedSounds = new Map<BenchmarkSchemeId, Set<string>>();
function occupied(id: BenchmarkSchemeId): Set<string> {
	let result = occupiedSounds.get(id);
	if (result) return result;
	result = new Set();
	for (const line of readFileSync(
		rootPath("snow_pinyin.dict.yaml"),
		"utf8",
	).split(/\r?\n/)) {
		const [char, reading, weight] = line.split("\t");
		if (!reading || [...char].length !== 1 || Number(weight) <= 1) continue;
		for (const c of pronunciationCodes(id, char, [reading]))
			if (c.mainLength === 2 && c.auxiliaryLength === 0) result.add(c.code);
	}
	occupiedSounds.set(id, result);
	return result;
}
export function connectionCodes(
	id: BenchmarkSchemeId,
	word: string,
	syllables: string[],
): string[] {
	const chars = [...word];
	if (chars.length !== syllables.length) return [];
	const sound = (i: number) =>
		pronunciationCodes(id, chars[i], [syllables[i]]).find(
			(c) => c.mainLength === 2 && c.auxiliaryLength === 0,
		)?.code ?? "";
	if (chars.length < 1 || chars.length > 4) return [];
	const ordinary = pronunciationCodes(id, word, syllables, {
		singleAuxiliaryLimit: id === "rc26-tone" ? Infinity : 4,
	});
	let codes: string[] = ordinary.map((c) => c.code);
	if (chars.length === 2) {
		const a = sound(0),
			b = sound(1);
		codes.push(
			...initialPairCodes(id, word, syllables, undefined, new Set()).map(
				(c) => c.code,
			),
		);
		if (a && b) codes.push(a + b[0]);
	}
	if (chars.length === 3) {
		const sounds = syllables.map((_, i) => sound(i));
		if (sounds.every(Boolean)) codes.push(sounds.map((s) => s[0]).join(""));
		// AAA+B only exists when the last initial plus the first auxiliary is vacant.
		for (const c of ordinary) {
			if (c.mainLength !== 4 || c.auxiliaryLength === 0) continue;
			const prefix = sounds.map((s) => s[0]).join("");
			const suffix = c.code.slice(4);
			if (!occupied(id).has(prefix[2] + suffix[0])) codes.push(prefix + suffix);
		}
		codes.push(
			...sbsCodes(id, word, syllables)
				.filter((c) => c.code.length === 3)
				.map((c) => c.code),
		);
	}
	return [
		...new Set(codes.filter((code) => legalCore(code, id === "rc26-tone"))),
	];
}
type Entry = {
	word: string;
	weight: number;
	tier: number;
	side: string;
	priority?: number;
};
// Match the runtime tier gate and bounded menu, not merely the existence of a longer code.
export function nextKeys(
	bucket: Map<string, Entry[]>,
	code: string,
	entry: Entry,
): string {
	return [..."aeuio"]
		.filter((key) => {
			const next = bucket.get(code + key);
			return (
				next?.[0]?.tier === entry.tier &&
				next.some(
					(value) =>
						value.tier === entry.tier &&
						value.word === entry.word &&
						value.side === entry.side,
				)
			);
		})
		.join("");
}
export function insertCandidate(
	list: Entry[],
	entry: Entry,
	limit: number,
): Entry[] {
	const old = list.find((e) => e.word === entry.word);
	if (old) {
		if (
			entry.tier < old.tier ||
			(entry.tier === old.tier && entry.weight > old.weight)
		)
			Object.assign(old, entry);
	} else list.push(entry);
	list.sort(
		(a, b) =>
			a.tier - b.tier ||
			(a.priority ?? 0) - (b.priority ?? 0) ||
			b.weight - a.weight ||
			(a.word < b.word ? 1 : a.word > b.word ? -1 : 0),
	);
	// Keep each parse tier separately: shorter-core matches gate longer-core ones at runtime.
	return list.filter(
		(e, i, all) =>
			(e.priority ?? 0) ===
				(all.find((x) => x.tier === e.tier)?.priority ?? 0) &&
			all.slice(0, i).filter((x) => x.tier === e.tier).length < limit,
	);
}
if (import.meta.main) {
	const check = process.argv.includes("--check");
	const onlySchema = process.argv
		.find((arg) => arg.startsWith("--schema="))
		?.slice(9);
	if (onlySchema && !settings.schemas[onlySchema])
		throw new Error(`Unknown schema ${onlySchema}`);
	const write = (path: string, content: string) => {
		if (check) {
			if (
				readFileSync(rootPath(path), "utf8").replaceAll("\r\n", "\n") !==
				content
			)
				throw new Error(`Regenerate ${path}`);
		} else writeFileSync(rootPath(path), content);
	};
	if (!check) {
		mkdirSync(rootPath("lua/snow/connectors"), { recursive: true });
		mkdirSync(rootPath("lua/snow/connector_firsts"), { recursive: true });
	}
	const lua = ["-- Generated by scripts/generate-connectors.ts", "return {"];
	for (const [schema, config] of Object.entries(settings.schemas)) {
		const buckets = new Map<string, Map<string, Entry[]>>();
		const preferred = connectorFirstChoices(schema);
		const preferredEntries = new Map<string, Entry>();
		const byChar = new Map<string, { key: string; role: Role }[]>();
		lua.push(`  ${schema} = {`);
		for (const [key, c] of Object.entries(config.keys)) {
			if (
				!/^[bpmfdtnlgkhjqwvxrzcsy;/]$/.test(key) &&
				!(key === "[" && c.singleOnly)
			)
				throw new Error(key);
			validateBuckets(c);
			buckets.set(key, new Map());
			lua.push(
				`    ${/^[a-z]$/.test(key) ? key : `[${JSON.stringify(key)}]`} = ${JSON.stringify(c.default)},`,
			);
			for (const role of [...c.roles, ...(c.fallbackRoles ?? [])]) {
				for (const reading of role.readings) {
					const main = pronunciationCodes(config.benchmark, role.char, [
						reading,
					]).find((c) => c.mainLength === 2 && c.auxiliaryLength === 0)?.code;
					if (key !== "[" && main?.[0] !== key)
						throw new Error(`Initial mismatch ${schema}/${key}/${role.char}`);
				}
				const values = byChar.get(role.char) ?? [];
				values.push({ key, role });
				byChar.set(role.char, values);
			}
		}
		lua.push("  },");
		if (onlySchema && schema !== onlySchema) continue;
		if (config.keys["["]?.singleOnly) {
			const singles = new Set<string>();
			for (const line of readFileSync(
				rootPath("snow_pinyin.dict.yaml"),
				"utf8",
			).split(/\r?\n/)) {
				const [char, reading] = line.split("\t");
				if ([...char].length !== 1 || !/^[a-zê]+[1-5]$/.test(reading ?? ""))
					continue;
				for (const code of connectionCodes(config.benchmark, char, [reading]))
					singles.add(code);
			}
			write(
				`lua/snow/connectors/${schema}_single.txt`,
				"\n" +
					compactSingleCodes(singles, exactShapeCodes(config.benchmark)).join(
						"\n",
					) +
					"\n",
			);
		}
		for (const dict of ["base", "ext", "tencent", "user"]) {
			for await (const line of createInterface({
				input: createReadStream(rootPath(`snow_pinyin.${dict}.dict.yaml`)),
				crlfDelay: Infinity,
			})) {
				if (line.startsWith("#")) continue;
				const [word, reading, f] = line.split("\t");
				if (!word || !reading) continue;
				const chars = [...word],
					syllables = reading.split(" ");
				if (
					chars.length < 2 ||
					chars.length > 5 ||
					syllables.length !== chars.length ||
					!/^\p{Script=Han}+$/u.test(word)
				)
					continue;
				const weight = Number(f) || 0;
				for (const side of ["post", "pre"] as const) {
					const at = side === "post" ? chars.length - 1 : 0;
					for (const { key, role } of byChar.get(chars[at]) ?? []) {
						const keyConfig = config.keys[key];
						if (
							!keyConfig.roles.includes(role) &&
							!qualifiedConnectorFallback(word, weight, dict === "base")
						)
							continue;
						if (keyConfig.singleOnly && (chars.length !== 2 || side !== "post"))
							continue;
						if (role.side !== side || !role.readings.includes(syllables[at]))
							continue;
						const core = (
							side === "post" ? chars.slice(0, -1) : chars.slice(1)
						).join("");
						const rs =
							side === "post" ? syllables.slice(0, -1) : syllables.slice(1);
						for (const code of connectionCodes(config.benchmark, core, rs)) {
							const bucket = buckets.get(key)!;
							const priority = keyConfig.roles.includes(role)
								? rolePriority(keyConfig, role)
								: keyConfig.roles.length + 1;
							if (
								preferred.get(code + connectorUpper(key)) === word &&
								chars.length === 2
							) {
								const old = preferredEntries.get(code + connectorUpper(key));
								if (!old || weight > old.weight)
									preferredEntries.set(code + connectorUpper(key), {
										word,
										weight,
										tier: 0,
										side,
										priority,
									});
							}
							bucket.set(
								code,
								insertCandidate(
									bucket.get(code) ?? [],
									{
										word,
										weight,
										tier: chars.length - 2,
										side,
										priority,
									},
									settings.candidateLimit,
								),
							);
						}
					}
				}
			}
		}
		for (const [code, word] of preferred) {
			const entry = preferredEntries.get(code);
			if (!entry)
				throw new Error(
					`${schema}/${code}：首选「${word}」无合法词典读音或连接角色`,
				);
			if (
				!code.endsWith("[") &&
				!qualifiedConnectorFallback(word, entry.weight, true)
			)
				throw new Error(
					`${schema}/${code}：首选「${word}」不满足通用二字词与五万门槛`,
				);
			const key = code.endsWith("[")
				? "["
				: code.at(-1)!.toLowerCase().replace(":", ";").replace("?", "/");
			const core = code.slice(0, -1),
				bucket = buckets.get(key)!;
			bucket.set(
				core,
				promoteConnectorFirst(
					bucket.get(core) ?? [],
					entry,
					settings.candidateLimit,
				),
			);
		}
		const firsts = new Map<string, string>();
		let total = 0;
		for (const [key, bucket] of buckets) {
			const lines = ["# input\ttier\ttext\tweight\tdirection\tnext_keys"];
			for (const [code, values] of [...bucket].sort(([a], [b]) =>
				a < b ? -1 : a > b ? 1 : 0,
			)) {
				if (/^[a-z;,./]{1,2}$/u.test(code) && values.length)
					firsts.set(code + connectorUpper(key), values[0].word);
				for (const v of values)
					lines.push(
						`${code}\t${v.tier}\t${v.word}\t${v.weight}\t${v.side}\t${nextKeys(bucket, code, v) || "-"}`,
					);
			}
			write(
				`lua/snow/connectors/${schema}_${connectorFileKey(key)}.txt`,
				lines.join("\n") + "\n",
			);
			total += lines.length - 1;
		}
		if (schema === "snow_chandao") {
			// 23×23 个短连接含无匹配时的一简追加。与 [ 在同一层分配首选。
			const ones = new Map<string, string>();
			for (const line of readFileSync(
				rootPath(schema + ".fixed.txt"),
				"utf8",
			).split(/\r?\n/)) {
				const [code, text] = line.split("\t");
				if (code.length === 1 && text) ones.set(code, text.split(" ")[0]);
			}
			const plan = connectorShortcutPlan(schema, ones, new Set());
			for (const [code, choice] of plan.connectorFirsts)
				firsts.set(code, choice.word);
		}
		write(
			"lua/snow/connector_firsts/" + schema + ".txt",
			[...firsts]
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([code, word]) => code + "\t" + word)
				.join("\n") + "\n",
		);
		console.log(`${schema}: ${total} bounded candidates`);
	}
	lua.push("}", "");
	write("lua/snow/connector_config.lua", lua.join("\n"));
}
