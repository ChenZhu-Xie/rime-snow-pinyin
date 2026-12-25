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
	const characters = [...text];
	const positions = new Array<number>(characters.length + 1).fill(0);
	// 按原文码点从左到右确定列位置。每个键码只约束同一方案的下一列，
	// 各方案取最大下界，避免反复平移整行或因方案排列不同而重复留白。
	const cursors = schemes.map(() => 0);
	for (const { name, replay } of schemes) {
		let previous = -1;
		for (const [start] of replay) {
			if (
				!Number.isInteger(start) ||
				start <= previous ||
				start >= characters.length
			)
				throw new RangeError(
					`${name}回放起点无效：${start}，须在原文范围内严格递增`,
				);
			previous = start;
		}
	}
	for (let i = 0; i < characters.length; i++) {
		positions[i + 1] = Math.max(
			positions[i + 1],
			positions[i] + width(characters[i]) + 1,
		);
		for (let j = 0; j < schemes.length; j++) {
			const { replay } = schemes[j];
			const token = replay[cursors[j]];
			if (!token || token[0] !== i) continue;
			cursors[j]++;
			const next = replay[cursors[j]];
			if (next)
				positions[next[0]] = Math.max(
					positions[next[0]],
					positions[i] + width(token[1]) + 1,
				);
		}
	}
	const place = (items: ReadonlyArray<BenchmarkReplayToken>) => {
		let output = "";
		let cursor = 0;
		for (const [start, itemText] of items) {
			output += " ".repeat(Math.max(0, positions[start] - cursor));
			output += itemText;
			cursor = positions[start] + width(itemText);
		}
		return output;
	};
	const lines = [
		`原文       ${place(characters.map((character, start) => [start, character]))}`,
	];
	for (const { name, replay } of schemes)
		lines.push(`${name.padEnd(5, "　")} ${place(replay)}`);
	return lines.join("\n");
}
