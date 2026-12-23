import type { analyze } from "./text-bench-solver";
type Sentences = ReturnType<typeof analyze>["sentences"];
// Avoid structured-cloning a dozen properties for each occurrence. Keep strings
// intact (including supplementary characters) and transfer the numeric columns.
const stride = 8;
export function packSentences(sentences: Sentences) {
	const count = sentences.reduce((n, line) => n + line.tokens.length, 0);
	const data = new Uint32Array(count * stride + sentences.length);
	const strings: string[] = [];
	let p = 0;
	for (const { text, tokens } of sentences) {
		strings.push(text);
		data[p++] = tokens.length;
		for (const t of tokens) {
			strings.push(t.word, t.code);
			data[p++] = t.start;
			data[p++] = t.keys;
			data[p++] = t.botKeys;
			data[p++] = t.konstantinKeys;
			data[p++] = t.segmentKeys;
			data[p++] = t.rank;
			data[p++] = "shifts" in t ? t.shifts : 0;
			data[p++] =
				Number(t.space) |
				(Number(t.botSpace) << 1) |
				(Number(t.segmentSpace) << 2) |
				("released" in t ? 8 | (Number(t.released) << 4) : 0);
		}
	}
	return { strings, data };
}
export function unpackSentences({
	strings,
	data,
}: ReturnType<typeof packSentences>): Sentences {
	const lines: Sentences = [];
	let p = 0,
		s = 0;
	while (p < data.length) {
		const text = strings[s++],
			count = data[p++],
			tokens: Sentences[number]["tokens"] = [];
		for (let i = 0; i < count; i++) {
			const word = strings[s++],
				code = strings[s++],
				start = data[p++],
				keys = data[p++],
				botKeys = data[p++],
				konstantinKeys = data[p++],
				segmentKeys = data[p++],
				rank = data[p++],
				shifts = data[p++],
				flags = data[p++];
			const space = !!(flags & 1),
				botSpace = !!(flags & 2),
				segmentSpace = !!(flags & 4);
			tokens.push(
				flags & 8
					? {
							word,
							code,
							rank,
							space,
							released: !!(flags & 16),
							shifts,
							keys,
							start,
							segmentSpace,
							segmentKeys,
							botSpace,
							botKeys,
							konstantinKeys,
						}
					: {
							word,
							start,
							code,
							keys,
							botKeys,
							konstantinKeys,
							segmentSpace,
							segmentKeys,
							rank,
							space,
							botSpace,
						},
			);
		}
		lines.push({ text, tokens });
	}
	return lines;
}
