-- 仅用于按键追加、从不单独删除的派生值。命中直接读表，未命中按写入顺序轮换。
-- 不缓存用户状态、候选对象或需要主动释放的原生资源。
local function bounded_cache(capacity)
  assert(capacity > 0 and capacity % 1 == 0)
  local keys, next_slot = {}, 1
  return setmetatable({}, {
    __newindex = function(cache, key, value)
      if value == nil then return end
      local previous = keys[next_slot]
      if previous ~= nil then rawset(cache, previous, nil) end
      keys[next_slot] = key
      next_slot = next_slot % capacity + 1
      rawset(cache, key, value)
    end,
  })
end

return bounded_cache
