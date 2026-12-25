-- 初始化中途失败时，前端未必调用 fini。保留原始错误，并允许之后再次清理。
local lifecycle = {}

function lifecycle.initialize(env, initialize, fini)
  local ok, message = pcall(initialize, env)
  if not ok then
    local cleaned, reason = pcall(fini, env)
    if not cleaned and log then log.error("snow: " .. tostring(reason)) end
    error(message, 0)
  end
end

-- 一个通知或 Memory 断开失败时，仍需继续释放后续资源。
function lifecycle.disconnect(env, field)
  local resource = env[field]
  if resource and resource.disconnect then
    local ok, message = pcall(resource.disconnect, resource)
    if not ok and log then log.error("snow: " .. field .. ": " .. tostring(message)) end
  end
  env[field] = nil
end

return lifecycle
