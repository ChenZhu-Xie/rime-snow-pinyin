package.path = "./lua/?.lua;" .. package.path
utf8 = utf8 or { len = function(text)
  local _, count = text:gsub("[^\128-\191]", "")
  return count
end }
local vacancy = require "snow.vacancy"
local pulls, queries = 0, 0
local memory = { decode = function(_, code) return { code } end }
local projection = { apply = function(_, spelling)
  return spelling == "wrong1" and "zz" or "bh"
end }
local function candidate(text, code, consumed)
  local value = { text = text, start = 0, _end = consumed or 2 }
  function value:get_genuine() return self end
  function value:to_phrase() return code and { entry = { code = code } } or nil end
  return value
end
local function translator(candidates, forbid_end)
  return { query = function()
    queries = queries + 1
    return { iter = function()
      local index = 0
      return function()
        index = index + 1
        pulls = pulls + 1
        if forbid_end then assert(index <= #candidates, "占桶后不应继续拉取候选") end
        return candidates[index]
      end
    end }
  end }
end
local rejected = {
  candidate("不", nil), candidate("不是", "bu4"), candidate("不", "bu4", 1),
  candidate("不", "~b"), candidate("不", "wrong1"), candidate("不", "biang1"),
}
local empty_cache = {}
assert(vacancy.is_empty("bh", {}, translator(rejected), memory, projection, empty_cache))
assert(pulls == #rejected + 1, "空桶必须遍历完所有候选")
local occupied = {}
for _, value in ipairs(rejected) do occupied[#occupied + 1] = value end
occupied[#occupied + 1] = candidate("不", "bu4")
local cache = {}
pulls = 0
local source = translator(occupied, true)
assert(not vacancy.is_empty("bh", {}, source, memory, projection, cache))
assert(pulls == #occupied and cache.bh == false)
local previous_queries = queries
assert(not vacancy.is_empty("bh", {}, source, memory, projection, cache))
assert(vacancy.is_empty("bh", {}, source, memory, projection, empty_cache))
assert(queries == previous_queries, "占桶和空桶均须命中缓存")
for _, id in ipairs({ "snow_jiandao", "snow_sanpin" }) do
  local classic = vacancy.new_cache(id)
  for _, code in ipairs({ "wm", "wx", "fe", "qe", "fm", "fx" }) do
    assert(classic[code] == false, id .. " " .. code)
  end
  assert(classic.ln == nil and classic.dx == nil)
end
assert(vacancy.new_cache("snow_lanpin").wm == nil)
assert(vacancy.has_marginal_characters("snow_sanpin", "ln"))
assert(not vacancy.has_marginal_characters("snow_sanpin", "dx"))
assert(vacancy.has_marginal_characters("snow_lanpin", "pc"))
assert(vacancy.has_marginal_characters("snow_hepin", "pb"))
-- 首选字数不参与分流。普通音节与兜底桶接受部首，纯空桶放行导航。
package.loaded["snow.snow"] = { current = function(ctx) return ctx.input end, kNoop = 2, kAccepted = 1, kBackSpace = 0xff08 }
local processor = require "snow.shape_processor"
rime_api = { regex_match = function(value, pattern) return value == pattern end }
local properties = {}
local ctx = {
  composition = { toSegmentation = function() return { back = function()
    return { has_tag = function(_, tag) return tag == "abc" end }
  end } end },
  get_property = function(_, name) return properties[name] or "" end,
  set_property = function(_, name, value) properties[name] = value end,
  refresh_non_confirmed_composition = function() end,
}
local env = {
  engine = { context = ctx, schema = { schema_id = "snow_sanpin" } },
  config = { { accept = "1", occupied_base = true } },
  vacancy_cache = vacancy.new_cache("snow_sanpin"), vacancy_translator = translator({}),
  vacancy_memory = memory, vacancy_projection = projection,
}
for code, expected in pairs({ wm = 1, wxi = 1, ln = 1, dx = 2 }) do
  properties = {}
  ctx.input = code
  assert(processor.func({ keycode = 49, modifier = 0 }, env) == expected, code)
  assert((properties.shape_input == "1") == (expected == 1), code)
end
-- 已有声声词辅码时，不能把 1 拼成无法匹配的「a1」，也不能清掉原来的补辅状态。
ctx.input = "ln"
properties = { shape_input = "a", shape_status = "initial_pair" }
assert(processor.func({ keycode = 49, modifier = 0 }, env) == 2)
assert(properties.shape_input == "a" and properties.shape_status == "initial_pair")

-- 重复引导不增加退格次数。部首路径不能被声声词补辅规则重新接管。
local function press(code)
  return processor.func({ keycode = code, modifier = 0 }, env)
end
env.config = {
  { accept = "a", vacant = true, status = "initial_pair" },
  { accept = "1", occupied_base = true },
  { accept = "k", match_shape = "1" },
  { accept = "a", match_shape = "1" },
}
properties = {}
assert(press(49) == 1 and properties.shape_input == "1")
assert(press(49) == 1 and properties.shape_input == "1", "重复引导不能写入 11")
assert(press(string.byte("k")) == 1 and properties.shape_input == "1k")
assert(press(49) == 1 and properties.shape_input == "1k", "保留已输入的部首")
assert(press(0xff08) == 1 and properties.shape_input == "1")
assert(press(string.byte("a")) == 1 and properties.shape_input == "1a" and properties.shape_status == "")
assert(press(0xff08) == 1 and properties.shape_input == "1")
assert(press(0xff08) == 1 and properties.shape_input == "" and properties.shape_status == "")
assert(press(string.byte("a")) == 1 and properties.shape_status == "initial_pair")
print("vacancy.test.lua: ok")
