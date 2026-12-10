package.path = "./lua/?.lua;./lua/?/init.lua;" .. package.path

package.loaded["snow.snow"] = {
  current = function(context) return context.current end,
  sub = function(value, first, last)
    local finish = utf8.offset(value, last + 1)
    return value:sub(utf8.offset(value, first), finish and finish - 1 or -1)
  end,
}
package.loaded["snow.bihua"] = {
  codes = function() return { "12G" }, true end,
}
rime_api = { regex_match = function() return false end }

local filter = require "snow.shape_filter"
local context = {
  current = "bkxh",
  composition = { toSegmentation = function()
    return { back = function() return nil end }
  end },
}
local env = {
  engine = { schema = { schema_id = "snow_landao" }, context = context },
  shape_elements = { lookup = function(_, char)
    return ({ ["甲"] = "rs", ["乙"] = "tu", ["丙"] = "vw", ["丁"] = "xy", ["戊"] = "zr" })[char]
  end },
  shape_mapping = { r = "a", s = "i", t = "b", u = "o", v = "c", w = "u", x = "d", y = "e", z = "f" },
  jiandao_shape_cache = {},
  pair_standard_order = "12", three_word_order = "231", four_word_order = "24",
}

local function active_state(current)
  return {
    id = "snow_landao",
    current = current,
    is_pinyin = false,
    show_chaifen = false,
    initial_pair = false,
    jiandao_active = true,
  }
end

local match, _, comment = filter.handle_candidate("甲乙", "ab", env, active_state("bkxh"))
assert(match and comment == "ab", "full two-character Keytao code must be first B then second B")
assert(not filter.handle_candidate("甲乙", "ba", env, active_state("bkxh")), "reverse B order must not match")

context.current = "xyz"
match, _, comment = filter.handle_candidate("甲乙丙", "bca", env, active_state("xyz"))
assert(match and comment == "bca", "three-character Keytao order must be second, third, first")

context.current = "xyzw"
match, _, comment = filter.handle_candidate("甲乙丙丁", "bd", env, active_state("xyzw"))
assert(match and comment == "bd", "four-character Keytao order must stop after second, fourth")
assert(not filter.handle_candidate("甲乙丙丁戊", "df", env, active_state("xyzw")),
  "four-initial auxiliary must not match an incomplete five-character completion")
match = filter.handle_candidate("甲乙", "ab", env, active_state("xyzw"))
assert(match, "four-letter two-character full code must remain matchable under auxiliary")

context.current = "xyzwp"
match, _, comment = filter.handle_candidate("甲乙丙丁戊", "df", env, active_state("xyzwp"))
assert(match and comment == "df", "five-character Keytao order must use PL (4th, 5th)")
assert(not filter.handle_candidate("甲乙丙丁戊", "ab", env, active_state("xyzwp")),
  "five-character Keytao must not use legacy 1-2 order")

context.current = "b"
match, _, comment = filter.handle_candidate("甲乙", "bo", env, active_state("b"))
assert(match and comment == "", "630 shorthand must keep its separate second-character rule")

local sanpin_state = {
  id = "snow_lanpin",
  current = "bkxh",
  sanpin_initial_pair = false,
  sanpin_passthrough = false,
}
match, _, comment = filter.handle_candidate("甲", "vi", {}, sanpin_state)
assert(match and comment == "vi", "Three-Code B2 must map horizontal-vertical strokes to VI")
assert(not filter.handle_candidate("甲", "iv", {}, sanpin_state),
  "Three-Code B2 must not reuse the IV tone-key order for horizontal-vertical strokes")

local tone_env = {
  pinyin = { lookup = function(_, char)
    return ({ ["甲"] = "x1", ["乙"] = "y2", ["丙"] = "z3", ["丁"] = "w4", ["戊"] = "q1" })[char] or ""
  end },
}
sanpin_state.current = "bx"
match, _, comment = filter.handle_candidate("甲", "", tone_env, sanpin_state)
assert(match and comment == "调[i]", "two-code character must hint its next tone key")

tone_env.memory = { decode = function() return { "x4" } end }
local exact_candidate = {
  get_genuine = function()
    return { to_phrase = function() return { entry = { code = "ignored" } } end }
  end,
}
match, _, comment = filter.handle_candidate("甲", "", tone_env, sanpin_state, exact_candidate)
assert(match and comment == "调[a]", "candidate spelling must override polyphonic fallback tones")
tone_env.memory = nil

sanpin_state.current = "xyz"
match, _, comment = filter.handle_candidate("甲乙丙", "", tone_env, sanpin_state)
assert(match and comment == "调₂₁₃[vi]",
  "three-initial word must hint the next two tones in 2-1-3 order")

local classic_state = {
  id = "snow_sanpin",
  current = "xyzw",
  sanpin_initial_pair = false,
  sanpin_passthrough = true,
}
match, _, comment = filter.handle_candidate("甲乙丙丁", "", tone_env, classic_state)
assert(match and comment == "调₂₃[vu]",
  "classic four-initial word must use the schema's IVUAO tone keys in 2-3 order")

sanpin_state.current = "xyzwp"
match, _, comment = filter.handle_candidate("甲乙丙丁戊", "", tone_env, sanpin_state)
assert(match and comment == "调₄₅[ai]",
  "five-initial word must hint PL tones in 4-5 order")

print("shape_filter Keytao word-order tests passed")
