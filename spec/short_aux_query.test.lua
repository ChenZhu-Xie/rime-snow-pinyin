-- 三码短辅槽遇到短片段立即结束，不能扫描其后的整桶单字。
package.path = "./lua/?.lua;" .. package.path
package.loaded["snow.snow"] = { prepare = function(c) return c end }
package.loaded["snow.vacancy"] = { is_empty = function() return false end }
package.loaded["snow.candidate_priority"] = { promote_exact_user_phrase = function() end }
rime_api = { regex_match = function(_, pattern) return pattern == "t1" end }
local translator = require "snow.table_like".t12
local function run(input, enabled, popping, candidates)
  local examined, output = 0, {}
  yield = function(c) output[#output + 1] = c.text end
  local env = {
    short_aux_complete_only = enabled, pattern = "t1", pattern2 = "t2",
    engine = { context = {
      get_option = function() return popping end,
      composition = { toSegmentation = function() return { get_at = function() return nil end } end },
    } },
    translator = { query = function() return { iter = function() return function()
      examined = examined + 1
      local row = candidates[examined]
      if row == "must-stop" then error("短辅查询不应继续扫描单字尾部") end
      return row
    end end } end },
  }
  translator.func(input, {start=0,_end=#input}, env)
  return table.concat(output, "|"), examined
end
local full = {text="精准",_start=0,_end=3,quality=0}
local partial = {text="精",_start=0,_end=1,quality=0}
for _, input in ipairs({"juo","doa","boa"}) do
  local result, count = run(input,true,true,{full,partial,"must-stop"})
  assert(result == "精准" and count == 2)
end
assert(run("juo",true,true,{partial,"must-stop"}) == "")
assert(run("juo",true,false,{full,partial}) == "精准|精", "整句模式保持原行为")
assert(run("jju",true,true,{full,partial}) == "精准|精", "标准音码不受影响")
assert(run("juo",false,true,{full,partial}) == "精准|精", "其他方案不受影响")
print("short auxiliary query: 7 cases passed")
