/** 枚举连续汉字子串；不针对特定词人工指定切分或排除合法长词。 */
export function benchmarkTargetWords(lines: readonly string[]): Set<string> {
	const words = new Set<string>();
	for (const line of lines) {
		const characters = [...line];
		for (let start = 0; start < characters.length; start++) {
			let word = "";
			for (
				let end = start;
				end < Math.min(start + 12, characters.length);
				end++
			) {
				if (!/\p{Script=Han}/u.test(characters[end])) break;
				word += characters[end];
				words.add(word);
			}
		}
	}
	return words;
}

// Keep original file and reading order. Single characters outside the corpus
// still occupy codes, but unrelated multi-word readings need no parsing.
export function* corpusDictionaryLines(
	text: string,
	targets: ReadonlySet<string>,
) {
	for (let start = 0; start < text.length; ) {
		let end = text.indexOf("\n", start);
		if (end < 0) end = text.length;
		const tab = text.indexOf("\t", start);
		if (tab > start && tab < end) {
			const word = text.slice(start, tab);
			if (
				word.length === 1 ||
				(word.length === 2 && word.codePointAt(0)! > 0xffff) ||
				targets.has(word)
			)
				yield text.slice(start, text[end - 1] === "\r" ? end - 1 : end);
		}
		start = end + 1;
	}
}
