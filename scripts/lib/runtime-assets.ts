import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "./paths";

export const extraSchemas = [
	"snow_landao",
	"snow_lanpin",
	"snow_liandao",
	"snow_hedao",
	"snow_hepin",
	"snow_huandao",
];

// 每批独立运行，避免大词库的中间索引同时常驻内存。失败时中止安装或打包。
export function prepareRuntimeAssets(source = ROOT) {
	for (const name of [
		"shortcut-owners",
		"easy-shortcuts",
		"append-shi",
		"shenyun-hints",
		"sbb-candidates",
		"brackets",
		"connectors",
	]) {
		execFileSync(
			process.execPath,
			[join(source, "scripts", "generate-" + name + ".ts")],
			{ cwd: source, stdio: "inherit" },
		);
	}
}
