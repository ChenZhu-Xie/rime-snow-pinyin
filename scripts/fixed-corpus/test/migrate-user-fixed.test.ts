import assert from "node:assert/strict";
import test from "node:test";
import { convertReview, reviewSnapshot } from "../../migrate-user-fixed";

const id = "snow_sanpin";
const data =
	"\uFEFF#@/db_name snow_sanpin\r\nbgv \t冰\tc=20001 d=0 t=1\r\nbgv \t并\tc=20003 d=0 t=1\r\na \t删\tc=20019 d=0 t=1\r\na \t屏\tc=20000 d=0 t=1\r\n";
test("旧固顶先核对，显式改码，保留空位并跳过取消与屏蔽", () => {
	const { text, skipped } = reviewSnapshot(id, data, "bgv\t旧码候选\n");
	assert.equal(skipped, 2);
	assert.ok(text.includes("\tbgv\t1\t冰\t旧码候选"));
	assert.throws(() => convertReview(id, text));
	const approved = text.replaceAll("\n\tbgv", "\nbgi\tbgv");
	assert.equal(
		convertReview(id, approved),
		"# snow-user-fixed v1\n# schema: snow_sanpin\nbgi\t冰 ∅ 并\n",
	);
	assert.throws(() => convertReview("snow_jiandao", approved));
	assert.throws(() => convertReview(id, approved.replace("\t3\t", "\t1\t")));
	assert.throws(() => convertReview(id, approved.replace("bgi", "../")));
});
test("拒绝拼音学习库、错误库名、意外元数据及不可移植的词条", () => {
	for (const bad of [
		data.replace(id, "snow_pinyin"),
		data.replace("t=1", "t=20"),
		data.replace("冰", "冰 雪"),
		data.replace("20001", "-1"),
	])
		assert.throws(() => reviewSnapshot(id, bad, ""));
	assert.throws(() => reviewSnapshot("snow_pinyin", data, ""));
});
