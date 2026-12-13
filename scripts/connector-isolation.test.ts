import { expect, test } from "bun:test";
import {
	assertPrivateObservation,
	assertUserDictionariesDisabled,
} from "./lib/connector-isolation";

test("深层及辅助翻译器漏开的用户词典必须失败", () => {
	expect(() =>
		assertUserDictionariesDisabled({
			translator: { enable_user_dict: false },
			shenyun_sbs: { enable_user_dict: true },
		}),
	).toThrow("shenyun_sbs");
	expect(() =>
		assertUserDictionariesDisabled({
			custom: [{ enable_schema_user_dict: true }],
		}),
	).toThrow("custom/0");
	expect(() =>
		assertUserDictionariesDisabled({
			translator: { enable_user_dict: false },
			extra: { enable_schema_user_dict: false },
		}),
	).not.toThrow();
});
test("不能把只有不同用户目录而共享可写资源的旧观测当成隔离证据", () => {
	const sample = {
		isolationContract: "private-shared-and-user-all-userdict-disabled-v1",
		userDataDir: "private",
		sharedDataDir: "private",
		requestEncoding: "paired-confirmation-v1",
	};
	expect(() => assertPrivateObservation(sample, "private")).not.toThrow();
	expect(() =>
		assertPrivateObservation(
			{ ...sample, sharedDataDir: "old-deploy" },
			"private",
		),
	).toThrow("sharedDataDir");
	expect(() =>
		assertPrivateObservation({ userDataDir: "private" }, "private"),
	).toThrow("重采");
});
