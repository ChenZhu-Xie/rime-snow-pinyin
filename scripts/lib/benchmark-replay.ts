import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { BenchmarkPathResult } from "./benchmark-paths";

export type BenchmarkReplayToken = [start: number, code: string];
export type BenchmarkLineReplay = BenchmarkReplayToken[];
export type BenchmarkArticleReplay = BenchmarkLineReplay[];

export interface BenchmarkReplayCache {
	contract: string;
	schemes: Record<string, BenchmarkArticleReplay[]>;
}

export function readBenchmarkReplayCache(path: string): BenchmarkReplayCache {
	return JSON.parse(readFileSync(path, "utf8")) as BenchmarkReplayCache;
}

export function writeBenchmarkReplayCache(
	path: string,
	cache: BenchmarkReplayCache,
): void {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${JSON.stringify(cache)}\n`, "utf8");
}

export function assertBenchmarkReplaySchemes(
	cache: BenchmarkReplayCache,
	expectedIds: readonly string[],
	label: string,
): void {
	const actualIds = Object.keys(cache.schemes);
	if (
		actualIds.length !== expectedIds.length ||
		actualIds.some((id, index) => id !== expectedIds[index])
	)
		throw new Error(
			`${label}回放方案顺序不一致：${actualIds.join(",")} / ${expectedIds.join(",")}`,
		);
}

export function benchmarkReplay<Source extends string>(
	path: BenchmarkPathResult<Source>,
): BenchmarkLineReplay {
	return path.tokens.map((token) => [
		token.start,
		token.displayCode + (token.separator ? "_" : ""),
	]);
}

function width(text: string): number {
	// Codes, including page and selection markers, are usually ASCII.
	if (!/[^\x00-\x7f]/u.test(text)) return text.length;
	return [...text].reduce(
		(sum, character) =>
			sum +
			Number(
				/\p{Script=Han}|[，。；：！？、“”‘’（）《》【】]/u.test(character),
			) +
			1,
		0,
	);
}

export function renderBenchmarkReplays(
	text: string,
	schemes: ReadonlyArray<{
		name: string;
		replay: BenchmarkLineReplay;
	}>,
): string {
	return renderTokenReplays(
		text,
		schemes.map(({ name, replay }) => ({
			name,
			tokens: replay.map(([start, code]) => ({
				start,
				code,
				space: false,
				segmentSpace: false,
			})),
		})),
	).continuous;
}

type ReplayStep = {
	start: number;
	code: string;
	space: boolean;
	segmentSpace: boolean;
};
export function renderTokenReplays(
	text: string,
	schemes: ReadonlyArray<{ name: string; tokens: readonly ReplayStep[] }>,
) {
	const chars = [...text],
		original = chars.map(width);
	const columns = new Uint32Array(chars.length + 1);
	const segmented = new Uint32Array(chars.length + 1);
	const cursors = schemes.map(() => 0);
	const labelWidth = Math.max(10, ...schemes.map(({ name }) => width(name)));
	const sizes = schemes.map(({ name, tokens }) => {
		let previous = -1;
		return tokens.map(({ start, code }) => {
			if (
				!Number.isInteger(start) ||
				start <= previous ||
				start >= chars.length
			)
				throw new RangeError(
					`${name}回放起点无效：${start}，须在原文范围内严格递增`,
				);
			previous = start;
			return width(code);
		});
	});
	let differs = false;
	// Same token boundaries for both layouts, but different confirmation spaces
	// can push subsequent columns right by different amounts.
	for (let i = 0; i < chars.length; i++) {
		columns[i + 1] = Math.max(columns[i + 1], columns[i] + original[i] + 1);
		segmented[i + 1] = Math.max(
			segmented[i + 1],
			segmented[i] + original[i] + 1,
		);
		for (let j = 0; j < schemes.length; j++) {
			const tokens = schemes[j].tokens,
				k = cursors[j],
				t = tokens[k];
			if (!t || t.start !== i) continue;
			cursors[j]++;
			if (t.space !== t.segmentSpace) differs = true;
			const next = tokens[k + 1]?.start;
			if (next === undefined) continue;
			const advance = sizes[j][k] + 1;
			columns[next] = Math.max(
				columns[next],
				columns[i] + advance + Number(t.space),
			);
			segmented[next] = Math.max(
				segmented[next],
				segmented[i] + advance + Number(t.segmentSpace),
			);
		}
	}
	function render(positions: Uint32Array, segment: boolean) {
		let out = "原文" + " ".repeat(labelWidth - width("原文") + 1),
			cursor = 0;
		for (let i = 0; i < chars.length; i++) {
			out += " ".repeat(positions[i] - cursor) + chars[i];
			cursor = positions[i] + original[i];
		}
		for (let j = 0; j < schemes.length; j++) {
			const { name, tokens } = schemes[j];
			const padding = labelWidth - width(name);
			out +=
				"\n" +
				name +
				"　".repeat(Math.floor(padding / 2)) +
				" ".repeat(1 + (padding % 2));
			cursor = 0;
			for (let k = 0; k < tokens.length; k++) {
				const t = tokens[k],
					space = segment ? t.segmentSpace : t.space;
				out +=
					" ".repeat(Math.max(0, positions[t.start] - cursor)) +
					t.code +
					(space ? "_" : "");
				cursor = positions[t.start] + sizes[j][k] + Number(space);
			}
		}
		return out;
	}
	const continuous = render(columns, false);
	return {
		continuous,
		segmented: differs ? render(segmented, true) : continuous,
	};
}
