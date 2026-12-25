import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** default.yaml 在根目录被忽略；隔离目录必须显式使用受跟踪的 CI 基础配置。 */
export function miraDefaultFiles(source: string, schema: string) {
	return {
		"default.yaml": readFileSync(
			join(source, "spec/fixtures/default.yaml"),
			"utf8",
		),
		"default.custom.yaml": makeMiraDefaultCustomization(schema),
	};
}

export function prepareMiraDefaults(
	source: string,
	dest: string,
	schema: string,
) {
	for (const [name, content] of Object.entries(
		miraDefaultFiles(source, schema),
	))
		writeFileSync(join(dest, name), content);
}

export function makeMiraDefaultCustomization(schema: string) {
	if (!/^snow_[a-z_]+$/u.test(schema))
		throw new Error(`Invalid schema: ${schema}`);
	return `patch:\n  "switcher/hotkeys": [Control+Shift+grave, Control+Shift+asciitilde]\n  schema_list:\n    - schema: ${schema}\n`;
}
