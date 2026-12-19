// Isolate librime's process-global session, cwd and native libraries from web workers.
import { readFileSync } from "node:fs";
import { rootPath } from "../lib/paths";
import {
	DeploymentUnavailable,
	RimeCandidateOracle,
} from "../lib/rime-candidate-oracle";
import { allocationOptions } from "../lib/single-allocation-trial";
import { residentAudit } from "../lib/text-bench-boundaries";
import {
	auditWords,
	snapshotMissExit,
	type Requests,
} from "../lib/text-bench-audit";

const schema = Bun.argv[2];
const resident = Bun.argv.includes("--resident");
if (!/^snow_[a-z]+$/.test(schema)) throw Error("未知方案");
let requests: Requests = resident ? {} : await Bun.stdin.json();
if (!resident) {
	const { dictionaries } = await import("../generate_full_benchmark_reports");
	const { expandRequests } = await import("../lib/text-bench-expand");
	const lines: string[] = [];
	for (const file of dictionaries.slice(1)) {
		for (const line of readFileSync(rootPath(file), "utf8").split(/\r?\n/)) {
			if (Object.hasOwn(requests, line.slice(0, line.indexOf("\t"))))
				lines.push(line);
		}
	}
	requests = expandRequests(schema, requests, lines);
}
if (Bun.argv.includes("--plan")) {
	console.log(JSON.stringify(requests));
	process.exit(0);
}
const lane = resident
	? Number(Bun.argv[Bun.argv.indexOf("--resident") + 1] ?? 0)
	: 0;
if (!Number.isSafeInteger(lane) || lane < 0) throw Error("无效核验分区");
let oracle: RimeCandidateOracle;
try {
	oracle = new RimeCandidateOracle([schema], {
		cacheRoot: rootPath(
			"output/text-bench/native",
			schema,
			lane ? "lane-" + lane : "",
		),
		reuseDeployment: true,
		requireDeployment: lane > 0,
	});
} catch (error) {
	if (!(error instanceof DeploymentUnavailable)) throw error;
	process.exit(snapshotMissExit);
}
try {
	oracle.selectSchema(schema);
	oracle.setOptions(allocationOptions);
	if (resident) {
		const audit = residentAudit(oracle, schema, allocationOptions);
		try {
			Bun.gc(true);
			await new Promise<void>((resolve, reject) => {
				process.once("disconnect", resolve);
				process.on("message", ({ requests }: { requests: Requests }) => {
					try {
						process.send!({
							schema,
							evidence: audit.query(requests),
						});
					} catch (error) {
						reject(error);
					}
				});
				process.send!({ schema, ready: true });
			});
		} finally {
			audit.close();
		}
	} else {
		const result = auditWords(requests, oracle);
		console.log(
			JSON.stringify({ schema, ...result, stats: oracle.cacheStats() }),
		);
	}
} finally {
	oracle.close();
}
