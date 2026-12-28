// 与主 README 共用三语表格、脚注和键频图更新流程。
import { execFileSync } from "node:child_process";
import { rootPath } from "./lib/paths";

execFileSync(
	process.execPath,
	[rootPath("scripts/更新神韵README.ts"), ...process.argv.slice(2)],
	{ stdio: "inherit" },
);
