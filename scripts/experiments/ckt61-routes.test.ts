import { expect, test } from "bun:test";
import {
	ALL_BENCHMARK_SCHEMES,
	ckt61StandardCodes,
} from "../lib/benchmark-schemes";

test("eight production adapters retain only standard main routes and semantic aux counts", () => {
	for (const s of ALL_BENCHMARK_SCHEMES.filter(
		(s) => !["sipin", "qingyun"].includes(s.id),
	)) {
		const c = ckt61StandardCodes(s.id, "我们", ["wo3", "men5"]);
		expect(c.length).toBeGreaterThan(0);
		expect(
			c.every(
				(p) =>
					p.mainLength === 4 &&
					p.code.length - p.mainLength === p.auxiliaryLength,
			),
		).toBe(true);
		const single = ckt61StandardCodes(s.id, "我", ["wo3"]);
		expect(single.every((p) => p.mainLength === 2)).toBe(true);
		const long = ckt61StandardCodes(s.id, "中华人民共和国", [
			"zhong1",
			"hua2",
			"ren2",
			"min2",
			"gong4",
			"he2",
			"guo2",
		]);
		expect(long.length).toBeGreaterThan(0);
		expect(
			long.every(
				(p) => /^[a-z]{4}[A-Z]{3}$/.test(p.code) && p.auxiliaryLength === 0,
			),
		).toBe(true);
		const three = ckt61StandardCodes(s.id, "计算机", ["ji4", "suan4", "ji1"]);
		expect(
			three.some((p) => p.mainLength === 3 && p.auxiliaryLength === 0),
		).toBe(true);
		if (s.capacity === "21x26")
			expect(
				three.some((p) => p.mainLength === 4 && p.auxiliaryLength === 0),
			).toBe(true);
	}
});
test("classic standard singles use the production canonical fly-key branch without changing word aliases", () => {
	for (const id of ["classic-shape", "classic-tone"] as const) {
		const single = ckt61StandardCodes(id, "着", ["zhe5"]);
		expect(single.every((r) => r.code.startsWith("qe"))).toBe(true);
		const word = ckt61StandardCodes(id, "着手", ["zhe5", "shou3"]);
		expect(word.some((r) => r.code.startsWith("fe"))).toBe(true);
		// Calling word then single must not poison the sound cache.
		expect(
			ckt61StandardCodes(id, "着", ["zhe5"]).every((r) =>
				r.code.startsWith("qe"),
			),
		).toBe(true);
	}
});
test("three-initial vacant-aux routes retain both semantic families even when their physical codes coincide", () => {
	const codes = ckt61StandardCodes("rc26-shape", "指的是", [
		"zhi3",
		"de5",
		"shi4",
	]);
	expect(
		codes.some(
			(r) => r.code === "sdvi" && r.mainLength === 4 && r.auxiliaryLength === 0,
		),
	).toBe(true);
	expect(
		codes.some(
			(r) => r.code === "sdvi" && r.mainLength === 3 && r.auxiliaryLength === 1,
		),
	).toBe(true);
	const civil = ckt61StandardCodes("rc26-shape", "公务员", [
		"gong1",
		"wu4",
		"yuan2",
	]);
	expect(
		civil.some(
			(r) => r.code === "gjwu" && r.mainLength === 3 && r.auxiliaryLength === 1,
		),
	).toBe(true);
});
