import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rootPath } from "./lib/paths";
import {
	auditCodes,
	auditSchemas,
	candidateAudit,
} from "./generate-shenyun-candidate-audit";

test("枚举完整笛卡尔积，包含空桶、已占音节桶与二三键连接", () => {
	const codes = auditCodes("bc", "abce", ["b", "c"], "ae");
	expect(codes.length).toBe(2 * 2 * 3 + 2 * (1 + 4) * 2);
	expect(new Set(codes).size).toBe(codes.length);
	for (const code of ["bb", "bba", "bbe", "cc", "bB", "baB", "bcC", "ceC"])
		expect(codes).toContain(code);
	expect(codes).not.toContain("aB");
	expect(codes).not.toContain("bbaB");
});

for (const schema of auditSchemas)
	test(`${schema} 的短码互斥与既定连接首选独立覆盖`, () => {
		const spec = candidateAudit(schema);
		const collision = spec.deploy.shenyun_shortcut_collision;
		const ownership = spec.deploy.shenyun_shortcut_ownership;
		const codes = new Set(collision.tests.map((item) => item.send));
		expect(codes.size).toBe(collision.tests.length);
		const indexed = readFileSync(
			rootPath(`lua/snow/connector_firsts/${schema}.txt`),
			"utf8",
		)
			.trim()
			.split(/\r?\n/u)
			.map((line) => line.split("\t")[0]);
		const longIndexed = indexed.filter((code) =>
			/^[a-z;,./]{2}[A-Z:?]$/u.test(code),
		);
		const size = schema === "snow_chandao" ? 23 : 21;
		expect(codes.size).toBe(size * size * 7 + longIndexed.length);
		for (const code of ["bb", "bba", "bbe", "bB", "rV"])
			expect(codes.has(code)).toBe(true);
		for (const code of longIndexed)
			expect(
				collision.tests.find((item) => item.send === code)?.assert,
			).toContain("cand[1].text ==");
		for (const code of [
			"baB",
			...(schema === "snow_hepin" ? ["cxC"] : []),
			...(schema === "snow_huandao" ? ["ryV"] : []),
		])
			expect(codes.has(code)).toBe(false);
		expect(ownership.tests.length).toBeGreaterThan(
			schema === "snow_chandao" ? 250 : schema === "snow_huandao" ? 300 : 900,
		);
		for (const deployment of Object.values(spec.deploy)) {
			expect(deployment.patch["translator/enable_user_dict"]).toBe(false);
			expect(deployment.patch["translator/enable_schema_user_dict"]).toBe(
				false,
			);
		}
		for (const item of ownership.tests) {
			expect(codes.has(item.send)).toBe(true);
			expect(item.assert).toContain("cand[1].text ==");
		}
		expect(spec.script).toContain("short_word_owners");
	});

test("拒绝将 21×21 或未知方案误当作 21×26", () => {
	expect(() => candidateAudit("snow_landao")).toThrow("不支持");
});
