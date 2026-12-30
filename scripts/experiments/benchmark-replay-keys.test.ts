import { expect, test } from "bun:test";
import { physicalReplayKeys, replayKeys } from "./benchmark-replay-keys";

test("逐词回放保留蝉道 Shift+/ 连字和补辅，区分旧 Shift 标记", () => {
	expect(["r?", "soS", ";?", "b:", "x?ea"].map(replayKeys).join("")).toBe(
		"r?soS;?b:x?ea",
	);
	expect(physicalReplayKeys("abcd?A⇧B[2]_")).toBe("abcd?AB2 ");
	expect(replayKeys("x?A⇧B{PageDown}[Space][2]_")).toBe("xAB\uff56 2 ");
});
