export interface RimeCandidateQueryDriver {
	clearComposition(): void;
	processKey(keycode: number, modifier: number): void;
	/** Always fetch the full context. Unobserved intermediate pages may skip string conversion. */
	readCandidates(decode?: boolean): string[];
	takeCommit(): string;
}

/** Preserve symbol keysyms while recording the physical Shift modifier. */
export function rimeKeyEvent(character: string): [number, number] {
	return [
		character === "<" ? 44 : character === ">" ? 46 : character.codePointAt(0)!,
		Number(/[A-Z<>:?]/u.test(character)),
	];
}

/** 仅续按当前真实会话刚生成的字母码预览；其他会话操作必须使它失效。 */
export class RimeCandidatePreview {
	private code: string | undefined;
	hits = 0;
	extensionHits = 0;
	selectionHits = 0;
	private recorded = false;
	invalidate(): void {
		this.code = undefined;
		this.recorded = false;
	}
	query(
		code: string,
		driver: RimeCandidateQueryDriver,
		observePrefix?: Parameters<typeof queryRimeCandidates>[2],
		reuse = true,
		recordPrefixes = false,
	): ReturnType<typeof queryRimeCandidates> {
		const previous = this.code;
		const continuation =
			recordPrefixes &&
			this.recorded &&
			previous !== undefined &&
			code.length === previous.length + 1 &&
			code.startsWith(previous);
		const extend = continuation && /[a-zA-Z]$/.test(code);
		const select = continuation && /[23890]$/.test(code);
		this.invalidate();
		let result: ReturnType<typeof queryRimeCandidates>;
		if (
			reuse &&
			previous !== undefined &&
			(code === previous + " " || extend || select)
		) {
			if (driver.takeCommit() !== "")
				throw new Error(`确认前有未消费的上屏文本：${code}`);
			const key = code.at(-1)!;
			driver.processKey(...rimeKeyEvent(key));
			const candidates = driver.readCandidates(),
				commit = driver.takeCommit();
			result = {
				candidates: commit ? [] : candidates,
				commit,
				completed: true,
			};
			observePrefix?.(code, { ...result, candidates: [...result.candidates] });
			if (extend) this.extensionHits++;
			else if (select) this.selectionHits++;
			else this.hits++;
		} else result = queryRimeCandidates(code, driver, observePrefix);
		if (
			/^[a-zA-Z]+$/u.test(code) &&
			result.completed &&
			!result.commit &&
			result.candidates.length
		) {
			this.code = code;
			this.recorded = recordPrefixes && !!observePrefix;
		}
		return result;
	}
}

/** 每键读取完整候选页，并拒绝中途上屏后只剩尾段的伪候选。 */
export function queryRimeCandidates(
	code: string,
	driver: RimeCandidateQueryDriver,
	observePrefix?: (
		code: string,
		result: { candidates: string[]; commit: string; completed: boolean },
	) => void,
): { candidates: string[]; commit: string; completed: boolean } {
	driver.clearComposition();
	if (driver.takeCommit() !== "")
		throw new Error(`查询前有未消费的上屏文本：${code}`);
	let result: string[] = [];
	const characters = [...code];
	let prefix = "";
	for (const [index, character] of characters.entries()) {
		driver.processKey(...rimeKeyEvent(character));
		result = driver.readCandidates(
			!!observePrefix || index === characters.length - 1,
		);
		const commit = driver.takeCommit();
		if (observePrefix)
			observePrefix((prefix += character), {
				candidates: commit ? [] : [...result],
				commit,
				completed: true,
			});
		if (commit !== "")
			return {
				candidates: [],
				commit,
				completed: index === characters.length - 1,
			};
	}
	return { candidates: result, commit: "", completed: true };
}
