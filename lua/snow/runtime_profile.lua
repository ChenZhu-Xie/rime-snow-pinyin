-- 仅供手动性能诊断。前端可以禁用环境变量、时钟或标准错误流。
local profile = {}

function profile.enabled(flag)
  if not (os and os.getenv and os.clock and io and io.stderr) then return false end
  local ok, value = pcall(os.getenv, flag)
  return ok and value == "1"
end

function profile.start()
  local ok, value = pcall(os.clock)
  if ok then return value end
end

-- 仅输出路线、计数和时间，不记录输入码或候选文本。
function profile.finish(started, format, ...)
  if not started then return end
  local function write(...)
    local elapsed = (os.clock() - started) * 1000
    io.stderr:write(format:format(...) .. ("%.3f\n"):format(elapsed))
  end
  pcall(write, ...)
end

return profile
