import { readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { readRoutes, routesReady } from "./text-bench-routes";

// Only use a published snapshot for this exact schema. Ignore build directories,
// encoding caches and broken patches. A previous version is always opt-in.
export function previousIndex(target: string, schema: string) {
	const directory = dirname(target);
	try {
		const files = readdirSync(directory)
			.filter(
				(name) =>
					name.startsWith(schema + "-") &&
					name !== basename(target) &&
					/^[a-f0-9]{32}\.sqlite$/.test(name.slice(schema.length + 1)),
			)
			.map((name) => join(directory, name))
			.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
		for (const file of files) {
			try {
				if (!routesReady(file)) continue;
				const db = readRoutes(file);
				try {
					db.query(
						"SELECT code,rank,mode FROM routes WHERE word=? ORDER BY rowid",
					).get("的");
					return file;
				} finally {
					db.close();
				}
			} catch {
				continue;
			}
		}
	} catch {
		return;
	}
}

// Revisit every scheme even after the initial pass. Debounce content changes
// across two scans; retry a failed build without blocking other schemas.
export function refreshQueue() {
	const seen = new Map<string, { path: string; after: number }>();
	return {
		next(
			items: { id: string; path: string }[],
			now: number,
			ready = routesReady,
		) {
			let candidate: string | undefined;
			for (const { id, path } of items) {
				let state = seen.get(id);
				if (!state || state.path !== path) {
					state = { path, after: state ? now + 5000 : now };
					seen.set(id, state);
				}
				if (!candidate && now >= state.after && !ready(path)) candidate = id;
			}
			return candidate;
		},
		failed(id: string, now: number) {
			const item = seen.get(id);
			if (item) item.after = now + 60000;
		},
	};
}
