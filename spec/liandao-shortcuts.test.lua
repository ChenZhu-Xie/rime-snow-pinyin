-- 冰雪莲道的真实简词归属表：跨路径让位、标准四码保留、历史重排保护。
package.path = "./lua/?.lua;" .. package.path
package.loaded["snow.snow"] = {
  placeholder = "∅",
  current = function(context) return context.input end,
  get_dictionary_path = function() return "snow_liandao.fixed.txt" end,
  read_dictionary = function(path)
    local result = {}
    for line in io.lines(path) do
      local code, text = line:match("^([^#\t]+)\t(.+)$")
      if code then result[code] = { text:match("^%S+") } end
    end
    return result
  end,
}
rime_api = { get_user_data_dir = function() return "." end, regex_match = function() return false end }
local filter = require "snow.short_character"
local priority = require "snow.shortcut_priority"
local properties = {}
local context = { input = "", get_property = function(_, name) return properties[name] or "" end }
local env = { engine = { context = context, schema = { schema_id = "snow_liandao" } } }
filter.init(env)
assert(env.shortcut_owners and env.shortcut_owners.words["解决"])
local function run(code, kind, texts, pinned)
  context.input = code
  properties.shape_input, properties.shape_status = "", kind == "initial_pair" and "initial_pair" or ""
  local output, index = {}, 0
  yield = function(candidate) output[#output + 1] = candidate.text; assert(candidate.quality == 42) end
  filter.func({ iter = function() return function()
    index = index + 1
    if texts[index] then return { text = texts[index], type = kind, comment = pinned and "📌" or "", quality = 42 } end
  end end }, env)
  return output
end
for code, word in pairs(env.shortcut_owners.codes) do
  if code:sub(2, 2):match("[bpmfdtnlgkhjqxzcsrywe]") then
    local other = word == "解决" and "问题" or "解决"
    local output = run(code, "initial_pair", { other, word })
    assert(output[1] == word and output[2] == nil, code .. " 的 SS/SSB 唯一归属")
  end
end
local base = run("jljl", "phrase", { "解决", "问题" })
assert(base[1] == "解决", "标准四码保留")
base = run("jljlou", "phrase", { "解决", "问题" })
assert(base[1] == "解决", "标准四码补辅保留")
assert(#run("jjv", "initial_pair", { "解决" }) == 0, "三键内重复路径即使无替代项也回收")
assert(run("jju", "initial_pair", { "解决" }, true)[1] == "解决", "用户手动固顶可以覆盖默认唯一归属")
local input = env.shortcut_owners.words["解决"] .. "ua"
local postponed = run(input, "initial_pair", { "解决", "解救" })
assert(postponed[1] == "解救" and postponed[2] == "解决", "其他声声路径让位且保留")
assert(run(input, "initial_pair", { "解决" })[1] == "解决", "没有替代候选仍可输入")
local postpone = require "snow.postpone"
local history = { engine = env.engine, known_candidates = { ["解救"] = 2 }, disable = "", hard_short_codes = env.short_codes, shortcut_owners = env.shortcut_owners }
local output = {}
yield = function(candidate) output[#output + 1] = candidate.text end
postpone.finalize({ { text = "解救", type = "initial_pair" } }, { { text = "解决", type = "initial_pair" } },
  { { text = "∅" }, { text = "∅" } }, input, history)
assert(output[1] == "解救", "历史重排不能恢复跨路径重复首选")
print("liandao-shortcuts.test.lua: passed")
