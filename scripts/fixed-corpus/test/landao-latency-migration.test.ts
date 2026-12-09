import assert from "node:assert/strict";
import test from "node:test";
import { LATENCY_CASES } from "../../data/latency-cases";
import { SpellingAlgebra } from "../../lib/algebra";
import { rootPath } from "../../lib/paths";

const algebra = new SpellingAlgebra(
	rootPath("snow_lanpin.schema.yaml"),
	"sanpin_algebra",
	{ derive: false },
);
const sound = (reading: string) => algebra.apply(reading).slice(0, 2);
const initials = (readings: string) =>
	readings
		.split(" ")
		.map((reading) => sound(reading)[0])
		.join("");

for (const schema of ["snow_landao", "snow_lanpin"]) {
	test(`${schema} 整句与词长直选按当前声韵语义重编码，不遗漏动态追加场景`, () => {
		const cases = LATENCY_CASES[schema];
		const iceSnow = ["bing1", "xue3"].map(sound).join("");
		const inputMethod = initials("shu1 ru4 fa3");
		const hope = initials("chong1 man3 xi1 wang4");
		const nation = initials("zhong1 hua2 ren2 min2 gong4 he2 guo2");
		const long = nation.slice(0, 4) + nation.slice(4).toUpperCase();
		assert.equal(
			cases.find((row) => row.id === "sentence")?.keys,
			`${iceSnow}${inputMethod} ${hope} ${long} .`,
		);
		assert.equal(
			cases.find((row) => row.id === "sentence")?.commit,
			"冰雪输入法充满希望中华人民共和国主席。",
		);
		assert.equal(
			cases.find((row) => row.id === "select-four")?.keys,
			`${initials("ren2 gong1 zhi4 neng2")}{less}`,
		);
		assert.equal(
			cases.find((row) => row.id === "select-preferred")?.keys,
			`${initials("ke1 xue2 fa1 zhan3")}{greater}`,
		);
	});
}
