package.path = "./lua/?.lua;" .. package.path
local cache_query = require "snow.sbs_query"
local cache = cache_query.new()
local queries, generated = 0, 0
local prefix = 10
local source_rows = {}
ShadowCandidate = function(candidate, kind)
  return setmetatable({ type = kind, _start = candidate._start, _end = candidate._end,
    quality = candidate.quality, text = candidate.text }, { __index = {
      get_genuine = function() return candidate end,
    } })
end
local native = { query = function(_, proxy, segment)
  queries = queries + 1
  local state = { cursor = 0 }
  state.iter = function()
    return function(actual)
      assert(actual == state, "native iterator requires its owning Translation")
      state.cursor = state.cursor + 1
      if state.cursor > 3 then return nil end
      generated = generated + 1
      local row = { text = proxy .. state.cursor, type = "phrase", _start = segment.start,
        _end = segment.start + #proxy, quality = prefix + state.cursor,
        comment = "native", preedit = proxy }
      source_rows[#source_rows + 1] = row
      return row
    end
  end
  return state
end }
local segment = { start = 2 }
local state, iterator, copy = cache_query.open(cache, native, "B?F", segment)
local first = copy(iterator(state))
assert(queries == 1 and generated == 1 and first.text == "B?F1")
first._end, first.quality = 99, -1
first:get_genuine().comment = "changed"
first:get_genuine().preedit = "changed"
local state2, iterator2, copy2 = cache_query.open(cache, native, "B?F", segment)
local again = copy2(iterator2(state2))
assert(queries == 1 and generated == 1, "extension/backspace must reuse the same lazy native query")
assert(again._end == 5 and again.quality == 11, "prepare must never corrupt cached raw length or quality")
assert(again:get_genuine().comment == "native" and again:get_genuine().preedit == "B?F")
assert(iterator2(state2).text == "B?F2" and iterator2(state2).text == "B?F3")
assert(iterator2(state2) == nil and generated == 3)
local state3, iterator3 = cache_query.open(cache, native, "B?F", segment)
assert(iterator3(state3).text == "B?F1" and queries == 1, "exhausted native stream can still replay all retained rows")
cache_query.open(cache, native, "B?FG", segment)
cache_query.open(cache, native, "R?G", segment)
assert(#cache.keys == 2 and cache.entries["2\tB?F"] == nil, "retain at most two recent sound skeletons")
cache_query.open(cache, native, "R?G", { start = 4 })
assert(queries == 4, "buffered segments must not share raw candidate offsets")
cache_query.clear(cache)
prefix = 20
local state4, iterator4 = cache_query.open(cache, native, "R?G", segment)
assert(queries == 5 and iterator4(state4).quality == 21, "commit/deletion invalidation must refresh native user weights")

-- Storage cap bounds retained candidates, never the candidate stream itself.
local large_queries = 0
local large = { query = function()
  large_queries = large_queries + 1
  local translation = { count = 0 }
  translation.iter = function() return function(actual)
    assert(actual == translation)
    actual.count = actual.count + 1
    if actual.count > 8200 then return nil end
    return { text = "x" .. actual.count, type = "phrase", _start = 0, _end = 3,
      quality = 1, comment = "", preedit = "" }
  end end
  return translation
end }
cache_query.clear(cache)
local large_state, large_iterator = cache_query.open(cache, large, "B?F", { start = 0 })
local count = 0
while large_iterator(large_state) do count = count + 1 end
assert(count == 8200 and #cache.entries["0\tB?F"].rows == 8192)
assert(not cache.entries["0\tB?F"].reusable)
local fresh = cache_query.open(cache, large, "B?F", { start = 0 })
assert(fresh ~= large_state, "oversized buckets must requery rather than lose uncached candidates")
print("sbs_query.test.lua: lazy reuse, immutable ranking, native state, offsets, invalidation and non-truncating storage cap passed")

-- 缓存的是逐原生候选的元数据和按前缀的命中序列，不能按同文词合并不同读音。
cache_query.clear(cache)
local checks, decoded = 0, 0
local function matches(candidate, memo)
  checks = checks + 1
  if memo.code == nil then decoded = decoded + 1; memo.code = candidate.quality end
  return memo.code % 2 == 1
end
local function filtered(prefix_key)
  local tr, next_row, clone_row, metadata = cache_query.open(cache, native, "B?F", segment, prefix_key, matches)
  local result = {}
  while true do
    local row = next_row(tr)
    if not row then break end
    assert(metadata().code == row.quality)
    result[#result + 1] = clone_row(row).text
  end
  return table.concat(result, "|")
end
assert(filtered("a") == "B?F1|B?F3")
assert(checks == 3 and decoded == 3)
assert(filtered("a") == "B?F1|B?F3" and checks == 3, "相同前缀不重新扫描已完成的原始词桶")
assert(filtered("ai") == "B?F1|B?F3" and checks == 6 and decoded == 3, "新前缀复用每条候选的已解码元数据")
for index = 1, 20 do filtered("prefix" .. index) end
assert(#cache.entries["2\tB?F"].view_keys == 16, "前缀索引也必须有界")
cache_query.clear(cache)
filtered("a")
assert(decoded == 6, "上屏或删词清理后必须重新读取原生条目")

cache_query.clear(cache)
local huge_state, huge_next = cache_query.open(cache, large, "B?F", { start = 0 }, "all", function() return true end)
local total = 0
while huge_next(huge_state) do total = total + 1 end
assert(total == 8200 and #cache.entries["0\tB?F"].views.all.rows == 8192,
  "前缀索引超过留存上限仍完整输出，不能截断候选")
print("sbs_query.test.lua: prefix hits, per-entry metadata, eviction, invalidation and non-truncating filtered streams passed")

-- 极大原桶的稀疏辅码命中不应因原始候选留存上限而每次重新扫描。
cache_query.clear(cache)
local before_large = large_queries
local function sparse_tail()
  return cache_query.open(cache, large, "B?F", { start = 0 }, "tail", function(candidate)
    return tonumber(candidate.text:sub(2)) >= 8198
  end)
end
local tail_state, tail_next = sparse_tail()
assert(tail_next(tail_state).text == "x8198")
-- 只消费首项就重新打开；既要复用已命中项，也要继续原来的惰性迭代。
local replay_state, replay_next = sparse_tail()
assert(replay_next(replay_state).text == "x8198")
assert(replay_next(replay_state).text == "x8199")
assert(replay_next(replay_state).text == "x8200" and replay_next(replay_state) == nil)
assert(large_queries == before_large + 1, "稀疏视图应复用原桶迭代，而非每次重开")
local done_state, done_next = sparse_tail()
assert(done_next(done_state).text == "x8198" and done_next(done_state).text == "x8199")
assert(done_next(done_state).text == "x8200" and done_next(done_state) == nil)
assert(large_queries == before_large + 1, "已完成稀疏视图可以直接重放")
assert(#cache.entries["0\tB?F"].rows == 8192 and #cache.entries["0\tB?F"].views.tail.rows == 3)
local other_state, other_next = cache_query.open(cache, large, "B?F", { start = 0 }, "other", function(candidate)
  return candidate.text == "x1" or candidate.text == "x8200"
end)
assert(other_next(other_state).text == "x1" and other_next(other_state).text == "x8200" and other_next(other_state) == nil)
assert(large_queries == before_large + 2, "越过原始留存上限后，未缓存的新前缀必须重新查询")
cache_query.clear(cache)
local invalidated_state, invalidated_next = sparse_tail()
assert(invalidated_next(invalidated_state).text == "x8198" and large_queries == before_large + 3,
  "学习失效仍须清掉稀疏视图，重新读取原生候选")

local ordinary = cache_query.new(3)

-- 用户重输时会先经过较短辅码视图；不能因此丢掉长辅码的稀疏命中。
cache_query.clear(cache)
local cycling_before = large_queries
local function preview()
  return cache_query.open(cache, large, "B?F", { start = 0 }, "preview", function() return true end)
end
local preview_state, preview_next = preview()
for index = 1, 3 do assert(preview_next(preview_state).text == "x" .. index) end
local cycle_state, cycle_next = sparse_tail()
while cycle_next(cycle_state) do end
local preview_again, preview_again_next = preview()
for index = 1, 3 do assert(preview_again_next(preview_again).text == "x" .. index) end
local cycle_again, cycle_again_next = sparse_tail()
assert(cycle_again_next(cycle_again).text == "x8198")
assert(large_queries == cycling_before + 1, "经过短辅码前缀后仍应复用长辅码视图")
-- 用户继续翻页超过原始留存边界时，按需重开游标补回缺失原记录，不能跳词。
local remaining = 3
for candidate in preview_again_next, preview_again do
  remaining = remaining + 1
  assert(candidate.text == "x" .. remaining, "跨留存边界翻页必须保持原序且不重复")
end
assert(remaining == 8200 and large_queries == cycling_before + 2,
  "视图游标落后于未留存原记录时应重扫补齐，而非丢失后续候选")

for _, proxy in ipairs({ "rg kn", "r g kn", "R G K N" }) do
  cache_query.open(ordinary, native, proxy, segment)
end
assert(#ordinary.keys == 3, "普通词查询的三条并行代理不能互相驱逐")
cache_query.open(ordinary, native, "b d", segment)
assert(#ordinary.keys == 3 and ordinary.entries["2\trg kn"] == nil, "三条代理仍按最近使用顺序有界淘汰")
cache_query.clear(ordinary)
assert(#ordinary.keys == 0 and ordinary.maximum_entries == 3, "学习失效后保持该缓存的容量约束")

-- 被筛掉的原生候选无需读取展示字段；命中的提示按前缀隔离，包括空提示。
local reads, checks = 0, 0
local lazy = { query = function()
  return { iter = function()
    local position = 0
    return function()
      position = position + 1
      if position > 2 then return nil end
      return setmetatable({ type = "phrase", text = tostring(position) }, { __index = function(_, field)
        if field == "comment" or field == "preedit" then
          reads = reads + 1
          return "original"
        end
      end })
    end
  end }
end }
local views = cache_query.new()
local function check_hint(key, expected)
  local state, next_row, copy = cache_query.open(views, lazy, "B?F", segment, key, function(row)
    checks = checks + 1
    return row.text == "2", expected
  end)
  local row, hint = next_row(state)
  assert(row.text == "2" and hint == expected)
  local original = copy(row):get_genuine()
  assert(original.comment == "original" and original.preedit == "original")
  original.comment, original.preedit = "changed", "changed"
end
check_hint("a", "i")
assert(reads == 4)
check_hint("ai", "")
check_hint("a", "i")
assert(checks == 4 and reads == 4)
