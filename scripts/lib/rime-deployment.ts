import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";

// Only complete, schema-specific builds are eligible to bypass maintenance.
// Hash the private copy so a concurrent writer cannot swap it after validation.
function digest(dir: string, schema: string, fingerprint: string) {
	const hash = new Bun.CryptoHasher("sha256").update(
		JSON.stringify([schema, fingerprint]),
	);
	const names = readdirSync(dir).sort();
	if (
		!names.includes("default.yaml") ||
		!names.includes(schema + ".schema.yaml") ||
		!names.some((n) => n.endsWith(".table.bin"))
	)
		throw Error("部署缺少必要文件");
	for (const name of names) {
		const bytes = readFileSync(join(dir, name));
		if (!bytes.length) throw Error("空部署文件 " + name);
		hash.update(JSON.stringify([name, bytes.length])).update(bytes);
	}
	return hash.digest("hex");
}
export function deployment(root: string, schema: string, fingerprint: string) {
	const path = join(root, schema, fingerprint);
	return {
		restore(dir: string) {
			if (!existsSync(join(path, "digest"))) return false;
			const stage = mkdtempSync(join(dir, "restore-"));
			try {
				const copy = join(stage, "build");
				cpSync(join(path, "build"), copy, { recursive: true });
				if (
					digest(copy, schema, fingerprint) !==
					readFileSync(join(path, "digest"), "utf8")
				)
					return false;
				renameSync(copy, join(dir, "build"));
				return true;
			} catch {
				return false;
			} finally {
				rmSync(stage, { recursive: true, force: true });
			}
		},
		// A sibling's compiled spelling rules and schema are never portable.
		// Only seed shared dictionaries; the target still runs maintenance.
		seedDictionaries(dir: string) {
			if (!existsSync(root) || !/^snow_[a-z]+$/.test(schema)) return false;
			for (const sibling of readdirSync(root)) {
				if (
					sibling === schema ||
					!/^snow_[a-z]+$/.test(sibling) ||
					!existsSync(join(root, sibling, fingerprint, "digest"))
				)
					continue;
				const stage = mkdtempSync(join(dir, "seed-"));
				try {
					if (!deployment(root, sibling, fingerprint).restore(stage)) continue;
					const source = join(stage, "build");
					const names = readdirSync(source).filter((name) =>
						/^(?:snow_pinyin(?:\.(?:base|ext|tencent|user))?|snow_bihua|snow_landao_chaifen|radical_pinyin)\.(table|reverse)\.bin$/.test(
							name,
						),
					);
					if (!names.includes("snow_pinyin.table.bin")) continue;
					const seed = join(stage, "dictionaries");
					mkdirSync(seed);
					for (const name of names)
						renameSync(join(source, name), join(seed, name));
					renameSync(seed, join(dir, "build"));
					return true;
				} catch {
					// A missing or unusable seed must not prevent a clean deployment.
					continue;
				} finally {
					rmSync(stage, { recursive: true, force: true });
				}
			}
			return false;
		},
		save(dir: string) {
			const parent = join(root, schema);
			mkdirSync(parent, { recursive: true });
			const stage = mkdtempSync(join(parent, "publish-"));
			try {
				const copy = join(stage, "build");
				cpSync(join(dir, "build"), copy, { recursive: true });
				writeFileSync(join(stage, "digest"), digest(copy, schema, fingerprint));
				// Another process may have published an identical build first.
				try {
					renameSync(stage, path);
				} catch (error) {
					if (!existsSync(join(path, "digest"))) throw error;
				}
			} finally {
				rmSync(stage, { recursive: true, force: true });
			}
		},
	};
}
