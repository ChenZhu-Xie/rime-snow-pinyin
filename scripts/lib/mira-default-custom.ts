import { copyFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rootPath } from "./paths";

export function prepareMiraDefaults(dest: string, schema: string) {
	const patch = makeMiraDefaultCustomization(schema);
	copyFileSync(
		rootPath("spec/fixtures/default.yaml"),
		join(dest, "default.yaml"),
	);
	writeFileSync(join(dest, "default.custom.yaml"), patch);
}

export function makeMiraDefaultCustomization(schema: string) {
	if (!/^snow_[a-z_]+$/u.test(schema))
		throw new Error(`Invalid schema: ${schema}`);
	return `patch:\n  "switcher/hotkeys": [Control+Shift+grave, Control+Shift+asciitilde]\n  schema_list:\n    - schema: ${schema}\n`;
}
