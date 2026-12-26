-- 顶屏统计只在对应的同步回调期间生效。嵌套回调和异常退出都要恢复外层状态。
local snow = require "snow.extra_snow"
local dispatch = {}

function dispatch.valid_code(code)
  return code >= 0 and code <= 0x10ffff and (code < 0xd800 or code > 0xdfff)
end

local function scoped(field, value, callback, ...)
  local previous = snow[field]
  snow[field] = value
  local ok, err = pcall(callback, ...)
  snow[field] = previous
  if not ok then error(err, 0) end
end

local function confirm(context, buffered)
  context:confirm_current_selection()
  if not buffered then context:commit() end
end

function dispatch.confirm(context, buffered, count)
  scoped("handover", count, confirm, context, buffered)
end

local function commit(engine, text, reset)
  snow.commit_text(engine, text)
  engine.context:clear()
  reset(engine.context)
end

function dispatch.commit(engine, text, reset, key)
  scoped("handover", key and 1 or snow.handover, commit, engine, text, reset)
  if key then scoped("redispatching", true, engine.process_key, engine, key) end
end

function dispatch.forward(callback, ...)
  scoped("redispatching", true, callback, ...)
end

return dispatch
