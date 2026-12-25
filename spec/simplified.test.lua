package.path = "./lua/?.lua;./lua/?/init.lua;" .. package.path

local conversions = { ["這"] = "这", ["來"] = "来" }
local calls = 0
Opencc = function()
  return { convert_text = function(_, text) calls = calls + 1; return conversions[text] or text end }
end
local filter = require "snow.simplified"
local traditional = false
local env = { engine = { context = { get_option = function() return traditional end } } }
filter.init(env)
local input = { { text = "這" }, { text = "㬚" }, { text = "这" }, { text = "𤭢" } }
local function collect()
  local result = {}
  local translation = { iter = function()
    local index = 0
    return function() index = index + 1; return input[index] end
  end }
  yield = function(candidate) result[#result + 1] = candidate.text end
  filter.func(translation, env)
  return table.concat(result, " ")
end
traditional = true
assert(collect() == "這 㬚 这 𤭢" and calls == 0, "繁体模式首次查询无需转换")
traditional = false
assert(collect() == "㬚 这 𤭢 這", "简体模式后置繁体原字，不丢失生僻及扩展区字")
traditional = true
assert(collect() == "這 㬚 这 𤭢", "繁体模式保留固顶原序，交由 simplifier 转换")
assert(calls == #input, "切换简繁后仅简体模式执行转换")
traditional = false
local original = input
input = {}
for i = 1, 10000 do input[i] = { text = "词" .. i } end
collect()
local size = 0
for _ in pairs(env.cache) do size = size + 1 end
assert(size == 4096 and env.cache["词1"] == nil and env.cache["词10000"] == true)
input = original
assert(collect() == "㬚 这 𤭢 這", "旧条目淘汰后仍能重新计算排序")
env.converter = nil
assert(collect() == "這 㬚 这 𤭢", "缺少 OpenCC 时透传，不吞候选")
filter.fini(env)
assert(env.converter == nil and env.cache == nil)
print("simplified candidate contracts passed")
