import { test, expect } from "bun:test";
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
