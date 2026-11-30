-- 真实过滤器：简码字全路径让位；简词只在声声补辅桶让位，标准四码保留。
package.path = "./lua/?.lua;" .. package.path
package.loaded["snow.snow"] = {
  placeholder = "∅",
  current = function(context) return context.input end,
  get_dictionary_path = function() return "fixed" end,
  read_dictionary = function() return { b = { "不" }, bv = { "本" }, bva = { "不过" } } end,
}
local filter = require "snow.short_character"
local properties = {}
local context = { input = "", get_property = function(_, key) return properties[key] or "" end }
local env = { engine = { context = context } }
filter.init(env)
local function run(input, shape, status, texts, pinned)
  context.input = input
  properties.shape_input, properties.shape_status = shape, status
  local output = {}
  yield = function(candidate) output[#output + 1] = candidate.text end
  local i = 0
  filter.func({ iter = function() return function()
    i = i + 1
    if texts[i] then return { text = texts[i], type = "phrase", comment = pinned and "📌" or "" } end
  end end }, env)
  return table.concat(output, "|")
end
assert(run("b", "", "", {"不", "比"}) == "不|比")
assert(run("b", "v", "", {"本", "不", "比"}) == "本|不|比")
assert(run("bn", "", "", {"本", "奔", "不"}) == "奔|本|不")
assert(run("bn", "v", "", {"本", "奔"}) == "奔|本")
assert(run("b", "va", "", {"不过", "本"}) == "不过")
assert(run("b", "vi", "", {"不存在", "本"}) == "", "未分配的调辅槽保持空桶")
assert(run("b", "va", "", {"风平浪静"}, true) == "风平浪静", "手动固顶可覆盖默认二字词")
assert(run("b", "vi", "", {"风平浪静"}, true) == "风平浪静", "手动固顶可使用空槽")
assert(run("bg", "va", "initial_pair", {"不过", "变革"}) == "变革|不过")
assert(run("bg", "vau", "initial_pair", {"不过", "变革"}) == "变革|不过")
assert(run("bhgg", "", "", {"不过", "变革"}) == "不过|变革", "标准四码不能避让简词")
assert(run("bg", "v", "initial_pair", {"不过", "变革"}) == "不过|变革", "三码入口不额外后置")
assert(run("bn", "", "", {"本"}) == "本", "只有简码字时仍可选择")
assert(filter.tags_match({ has_tag = function(_, tag) return tag == "abc" end }, env))
assert(not filter.tags_match({ has_tag = function() return false end }, env))
rime_api = { regex_match = function() return false end }
local postpone = require "snow.postpone"
context.input = "bg"
properties.shape_input, properties.shape_status = "va", "initial_pair"
local history_env = {
  engine = env.engine,
  known_candidates = { ["变革"] = 3 },
  disable = "",
  hard_short_codes = env.short_codes,
}
local reordered = {}
yield = function(candidate) reordered[#reordered + 1] = candidate.text end
postpone.finalize({ { text = "变革", type = "phrase" } }, { { text = "不过", type = "phrase" } },
  { { text = "∅" }, { text = "∅" } }, "bgva", history_env)
assert(table.concat(reordered, "|") == "变革|不过", "历史后置不能把已有简词重新推回首位")
assert(history_env.known_candidates["变革"] == 4, "记录实际展示首选")
print("short_character.test.lua: passed")

assert(run("bhgg", "va", "", {"不过", "变革"}) == "不过|变革", "标准四码补辅不因简词归属让位")
local repeated = {}; for i = 1, 101 do repeated[i] = "不过" end; repeated[102] = "变革"
assert(run("bg", "va", "initial_pair", repeated):sub(1, #"不过") == "不过", "21×21 同样有扫描上限，耗尽时保留原序")
