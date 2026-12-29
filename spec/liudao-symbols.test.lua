-- 不启动 Rime：通过真实 Lua 过滤器验证 23×23 符号码与形辅字位。
package.path = "./lua/?.lua;./lua/?/init.lua;" .. package.path
package.loaded["snow.snow"] = {
  kAccepted = 1, kNoop = 2,
  sub = function(text, first, last)
    local start = utf8.offset(text, first)
    local finish = utf8.offset(text, last + 1)
    return text:sub(start, finish and finish - 1 or -1)
  end,
}
local filter = require "snow.shape_filter"
local navigator = require "snow.code_navigator"
local short = require "snow.short_codes"
local env = {
  shape_mapping = {},
  jiandao_shape_cache = { ["吃"] = "oa", ["饭"] = "ua", ["狗"] = "ua", ["不"] = "vu", ["理"] = "vv" },
  pair_standard_order = "21", three_word_order = "231", four_word_order = "41",
  pair_aux_cache = {}, pair_aux_cache_size = 0,
  engine = { schema = { schema_id = "snow_liudao" } },
}
local state = { id = "snow_liudao", is_pinyin = false, jiandao_active = true, show_chaifen = false }
state.current = ";bfr"
assert(filter.handle_candidate("吃饭", "uo", env, state))
assert(not filter.handle_candidate("吃饭", "ou", env, state))
state.current = "g:bl"
assert(filter.handle_candidate("狗不理", "vvu", env, state))
assert(not filter.handle_candidate("狗不理", "uvv", env, state))
for _, code in ipairs({ ";a", ";av", "/i", "/vv" }) do assert(short.is_exclusive_slot(code), code) end
for _, code in ipairs({ ";;", ";/", "//", "/;" }) do assert(not short.is_exclusive_slot(code), code) end
local actual = navigator.logical_positions(";bfruo", 2, "snow_liudao")
assert(actual[1] == 6 and actual[2] == 5)
actual = navigator.logical_positions("/buoav", 2, "snow_liudao")
assert(actual[1] == 4 and actual[2] == 6)
print("冰雪柳道：符号声韵、Shift 补韵、形辅与独占简码路由通过")
