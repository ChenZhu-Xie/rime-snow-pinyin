-- 23×30 的逗号、句号优先作有效韵码；其余位置确认当前候选，再交原生标点器。
local snow = require "snow.snow"
local dispatch = require "snow.dispatch"
local processor = {}

function processor.init(env)
  env.punctuator = Component.Processor(env.engine, "punctuator", "punctuator")
end

function processor.func(key, env)
  if key.keycode ~= 44 and key.keycode ~= 46 then return snow.kNoop end
  if key:shift() or key:release() or key:ctrl() or key:alt() or key:super() or key:caps() then return snow.kNoop end
  local context = env.engine.context
  if context:get_option("ascii_mode") then return snow.kNoop end
  local segment = context.composition:toSegmentation():back()
  -- 反查、计算器、日期等标签保留原有标点处理。
  if (context:get_property("snow_connector") or "") ~= "" or segment and not segment:has_tag("abc") then return snow.kNoop end
  local input = snow.current(context) or ""
  local A, U = "[bcdfghjklmnpqrstvwxyz;/]", "[a-z;,./]"
  local legal_position = input:match("^" .. A .. "$")
      or input:match("^" .. A .. U .. A .. "$")
  if legal_position and context.caret_pos == #context.input
      and (context:get_property("shape_input") or "") == "" then
    local index = segment and segment.selected_index or 0
    local start = segment and segment.start or 0
    context:push_input(string.char(key.keycode))
    local appended = context.composition:toSegmentation():back()
    if appended and appended.start == start and appended._end == #context.input
        and appended:has_tag("abc") and context:has_menu() then return snow.kAccepted end
    context:pop_input(1)
    local restored = context.composition:toSegmentation():back()
    if restored then restored.selected_index = index end
  end
  if context:has_menu() then
    -- 保留原生确认／学习和缓冲区中已经确认的前缀。
    dispatch.confirm(context, false, 1)
  elseif context.input ~= "" then
    context:commit()
  end
  return env.punctuator:process_key_event(key)
end

return processor
