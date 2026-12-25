import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { zipSync, type Zippable } from "fflate";
import { ROOT } from "./lib/paths";
import {
	collectDesktopFiles,
	collectRimeFiles,
	splitReleaseFiles,
} from "./lib/release-package";
import { prepareRuntimeAssets } from "./lib/runtime-assets";

const output = resolve(
	process.argv.find((arg) => arg.startsWith("--output-dir="))?.slice(13) ||
		"output/release-packages",
);
prepareRuntimeAssets(ROOT);
const helperDir = process.argv
	.find((arg) => arg.startsWith("--helper-dir="))
	?.slice(13);
if (process.argv.includes("--require-helpers"))
	throw new Error("请改用 --helper-dir=目录 单独打包桌面程序");
const packages = {
	...splitReleaseFiles(collectRimeFiles(ROOT)),
	...(helperDir ? { desktop: collectDesktopFiles(helperDir) } : {}),
};
mkdirSync(output, { recursive: true });
for (const [kind, files] of Object.entries(packages)) {
	const zip: Zippable = Object.fromEntries(
		Object.entries(files).map(([name, data]) => [
			name,
			[
				data,
				{
					mtime: new Date("2000-01-01T00:00:00Z"),
					...(name.startsWith("lua/snow/bin/") && /-(linux|macos)$/.test(name)
						? { os: 3, attrs: 0o100755 << 16 }
						: {}),
				},
			],
		]),
	);
	const path = resolve(
		kind === "desktop" ? resolve(output, "optional") : output,
		kind === "main" ? "snow-pinyin.zip" : `snow-pinyin-${kind}.zip`,
	);
	if (kind === "desktop")
		mkdirSync(resolve(output, "optional"), { recursive: true });
	writeFileSync(path, zipSync(zip, { level: 9 }));
	console.log(`${path}：${Object.keys(files).length} 个文件`);
}
