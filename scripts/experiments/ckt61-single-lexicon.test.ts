import { test, expect } from "bun:test";
import { buildSingleLexicon } from "./ckt61-single-lexicon";
test("rare readings remain competitors but cannot replace the frozen primary sound; alphanumerics stay outside the pool", () => {
	const data = {
		id: "rc26-tone",
		targets: [0, 1],
		taskLengths: [1, 1],
		taskOffsets: [0, 1, 2],
		routeIds: [0, 1],
		signatureOffsets: [0, 2, 4],
		tokens: [1, 34, 11, 28],
	};
	const lexicon = buildSingleLexicon(data, ["比", "量"]);
	expect(lexicon.excludeAlphanumeric).toBe(true);
	expect(lexicon.texts.some((t) => /^[A-Za-z0-9]+$/.test(t))).toBe(false);
	const bi = lexicon.texts.indexOf("比");
	expect(lexicon.entries.some((e) => e.text === bi && e.sound[0] !== 1)).toBe(
		true,
	);
	expect(lexicon.targets[0]).toEqual([0, bi, 1, 34]);
	expect(lexicon.texts).toContain("丶");
	expect(lexicon.toneInSound).toBe(false);
	expect(lexicon.targets).toHaveLength(2);
});
