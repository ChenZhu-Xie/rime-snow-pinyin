-- 简体模式排序过滤器
--
-- 主词典为了覆盖生僻字读音，保留了少量繁体原字词条。Rime 的 simplifier
-- 在开关关闭时只会原样放行，因此这些词条仍可能混入默认简体候选。这里用
-- t2s 判断候选是否已经是简体，并把繁体原字后置；不删除词条。切到繁体
-- 模式后则保持原序，交回 simplifier 正常转换。

local bounded_cache = require "snow.bounded_cache"
local filter = {}

---@class SimplifiedEnv: Env
---@field converter Opencc?
---@field cache table<string, boolean>

---@param env SimplifiedEnv
function filter.init(env)
  env.converter = Opencc("t2s.json")
  env.cache = bounded_cache(4096)
end

---@param translation Translation
---@param env SimplifiedEnv
function filter.func(translation, env)
  -- 繁体模式由后续 simplifier 转换；缺少 t2s 资源时也保持原序。
  if env.engine.context:get_option("traditionalization") or not env.converter then
    for candidate in translation:iter() do yield(candidate) end
    return
  end
  local postponed = {}
  for candidate in translation:iter() do
    local simplified = env.cache[candidate.text]
    if simplified == nil then
      simplified = env.converter:convert_text(candidate.text) == candidate.text
      env.cache[candidate.text] = simplified
    end
    if simplified then
      yield(candidate)
    else
      table.insert(postponed, candidate)
    end
  end
  for _, candidate in ipairs(postponed) do
    yield(candidate)
  end
end

function filter.fini(env)
  env.converter = nil
  env.cache = nil
end

return filter
