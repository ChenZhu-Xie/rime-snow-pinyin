import { test, expect } from "bun:test";
import { augment } from "./augment-ckt61-aba";
import { pack } from "./pack-ckt61";
const { symbolic } = require("../research/ckt61-template.js");
const { postponed } = require("../research/ckt61-core.js");
const { protectAba } = require("../research/ckt61-aba.js");
test("ABA creates intermediate competitors, never a selectable shortcut", () => {
	const d: any = {
		version: 1,
		id: "toy",
		capacity: "21x26",
		names: ["事实", "实施", "试试", "实时"],
		weights: [4, 3, 2, 1],
		signatures: [symbolic("vivi", 4, 2)],
		competitors: [[0, 1, 2, 3]],
		tasks: [{ target: 3, weight: 1, length: 2, routes: [[0, 0]] }],
		fixed: [],
		sourceHashes: {},
		motorHashes: {},
		taskHash: "toy",
	};
	augment(d, "vvo\t事实\t3\nvV\t实时\t3");
	const packed = pack(d);
	expect(d.abaPrefixIds).toEqual([1]);
	expect(d.tasks[0].routes).toEqual([[0, 0]]);
	expect([...packed.routeIds]).toEqual([0]);
	expect([...packed.competitorIds]).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
});
test("realtime becomes first after implementation and try-try appeared earlier", () => {
	const owners = new Map([
			["事实", null],
			["实时", null],
		]),
		selected = new Map();
	const aba = protectAba(
		["事实", "实施", "试试", "实时"],
		"viv",
		owners,
		selected,
	);
	expect(aba[0]).toBe("实施");
	const known = new Map([[aba[0], 3]]);
	const four = postponed(["事实", "实施", "试试", "实时"], known);
	known.set(four[0], 4);
	const five = postponed(["实施", "试试", "实时"], known);
	expect(five[0]).toBe("试试");
	known.set(five[0], 5);
	expect(postponed(["实施", "试试", "实时"], known)[0]).toBe("实时");
});
