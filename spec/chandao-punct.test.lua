package.path = "./lua/?.lua;" .. package.path
local context = { input = "", mode = {}, properties = {} }
local segment = {start = 0, selected_index = 2}
function segment:has_tag(tag) return tag == (context.tag or "abc") end
context.composition = {
  toSegmentation = function() return {back = function()
    if context.input == "" then return nil end
    segment._end = #context.input
    return segment
  end} end,
}
function context:get_option(name) return self.mode[name] end
function context:get_property(name) return self.properties[name] end
function context:push_input(key) self.input = self.input .. key end
function context:pop_input() self.input = self.input:sub(1,-2) end
function context:has_menu() return self.input ~= "" and self.input ~= "h," end
function context:commit() self.result = self.input; self.input = "" end
package.loaded["snow.snow"] = { kAccepted = 1, kNoop = 2, current = function(c) return c.input end }
package.loaded["snow.dispatch"] = { confirm = function(c, buffered, count)
  assert(not buffered and count == 1 and segment.selected_index == 2)
  c:commit()
end }
Component = {Processor = function() return {process_key_event = function(_, key)
  assert(context.input == "")
  context.result = context.result .. (key.keycode == 44 and "，" or "。")
  return 1
end} end}
local p = require "snow.chandao_punct"
local env = {engine = {context = context}}
p.init(env)
local function check(input, char, remaining, result, modified)
  context.input, context.caret_pos, context.result = input, #input, ""
  local key = setmetatable({keycode = char:byte()}, {__index = function(_, name)
    return function() return name == modified end
  end})
  assert(p.func(key, env) == (remaining == input and result == "" and 2 or 1))
  assert(context.input == remaining and context.result == result, input .. char)
end
check("", ",", "", "，")
check("", ".", "", "。")
check("t", ",", "t,", "")
check(";", ".", ";.", "")
check("/", ",", "/,", "")
check("jbt", ",", "jbt,", "")
check("t,", ",", "", "t,，")
check("f.", ".", "", "f.。")
check("f.", ",", "", "f.，")
check("h", ",", "", "h，")
check("t", ".", "t", "", "ctrl")
check("t", ",", "t", "", "shift")
context.properties.snow_connector = "M"
check("w", ".", "w", "")
context.properties.snow_connector = ""
context.tag = "stroke"
check("u", ",", "u", "")
local nav = require "snow.code_navigator"
for code, positions in pairs({bcxoeo="65", krfwu="154", krfwue="654", rgsniu="5264"}) do
  assert(table.concat(nav.logical_positions(code, #positions, "snow_chandao")) == positions, code)
end
