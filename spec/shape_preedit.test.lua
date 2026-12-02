-- 纯 Lua：声辅单字可缩写声母，二字词必须保留两个声母。
package.path = "./lua/?.lua;" .. package.path
if not utf8 then
  utf8 = { len = function(text) local _, count = text:gsub("[^\128-\191]", ""); return count end }
end
package.loaded["snow.snow"] = { current = function(context) return context.input end }
package.loaded["snow.bihua"] = {}
local filter = require "snow.shape_filter"
local function check(text, current, original, prompt, expected)
  local candidate = { text = text, preedit = original }
  local context = {
    input = current,
    get_property = function(_, key) return key == "shape_input" and "o" or "" end,
    composition = { toSegmentation = function() return { back = function() return nil end } end },
  }
  local env = { engine = { schema = { schema_id = "snow_landao" }, context = context } }
  filter.handle_candidate = function() return true, prompt, nil end
  local emitted = 0
  _G.yield = function(row)
    emitted = emitted + 1
    assert(row == candidate and row.preedit == expected, row.preedit)
  end
  filter.func({ iter = function()
    local done = false
    return function() if not done then done = true; return candidate end end
  end }, env)
  assert(emitted == 1)
end
check("也许", "yx", "y x", " 形[o]", "y x 形[o]")
check("把", "ba", "b a", " 形[a]", "b 形[a]")
check("把", "ba", "b a", " 调[a]", "b 调[a]")
check("把", "bo", "b o", " 笔[o]", "b 笔[o]")
check("嗯", "re", "r e", " 形 [oi]", "r e 形 [oi]")
print("shape preedit: 5 cases passed")
