// The bitset only rejects impossible words. Collisions fall through to SQLite.
// Hash UTF-16 code units so supplementary characters match in both processes.
function hash(text: string, start = 0, end = text.length) {
	let h = 2166136261;
	for (let i = start; i < end; i++)
		h = Math.imul(h ^ text.charCodeAt(i), 16777619);
	return h >>> 0;
}
export function possibleWord(bits: Uint8Array, word: string) {
	const h = hash(word);
	return !!(bits[(h >>> 3) & (bits.length - 1)] & (1 << (h & 7)));
}

// Keep offsets instead of several million JS objects. Colliding entries are
// checked against the complete spelling, retaining source and reading order.
export function buildLexicon(files: string[], extra: Iterable<string>) {
	const bits = new Uint8Array(new SharedArrayBuffer(1 << 23));
	const mark = (h: number) => {
		bits[(h >>> 3) & (bits.length - 1)] |= 1 << (h & 7);
	};
	for (const word of extra) mark(hash(word));
	const tables = files.map((text) => {
		let rows = 1;
		for (let p = text.indexOf("\n"); p >= 0; p = text.indexOf("\n", p + 1))
			rows++;
		const heads = new Uint32Array(1 << Math.ceil(Math.log2(rows)));
		const offsets = new Uint32Array(rows + 1),
			next = new Uint32Array(rows + 1);
		let i = 0;
		for (let start = 0; start < text.length; ) {
			let end = text.indexOf("\n", start);
			if (end === -1) end = text.length;
			const tab = text.indexOf("\t", start);
			if (tab > start && tab < end) {
				const h = hash(text, start, tab),
					bucket = h & (heads.length - 1);
				mark(h);
				offsets[++i] = start;
				next[i] = heads[bucket];
				heads[bucket] = i;
			}
			start = end + 1;
		}
		return { text, heads, offsets, next };
	});
	return {
		bits,
		lines(word: string) {
			const h = hash(word),
				target = word + "\t",
				lines: string[] = [];
			for (const { text, heads, offsets, next } of tables) {
				const matches: string[] = [];
				for (let i = heads[h & (heads.length - 1)]; i; i = next[i]) {
					const start = offsets[i];
					if (!text.startsWith(target, start)) continue;
					const end = text.indexOf("\n", start);
					matches.push(
						text.slice(start, end < 0 ? text.length : end).replace(/\r$/u, ""),
					);
				}
				lines.push(...matches.reverse());
			}
			return lines;
		},
	};
}
