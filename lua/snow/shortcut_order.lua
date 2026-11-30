-- 简码让位共用排序
-- 路径与归属由方案判断；这里只调整首选，不改权重、不删候选。

local order = {}
order.limit = 100

---@param translation Translation
---@param blocked fun(candidate: Candidate): boolean
---@param allowed? fun(candidate: Candidate): boolean
function order.stream(translation, blocked, allowed)
  local pending = {}
  local emitted = false
  for candidate in translation:iter() do
    if not allowed or allowed(candidate) then
      if not emitted and #pending < order.limit and blocked(candidate) then
        pending[#pending + 1] = candidate
      else
        if not emitted and #pending == order.limit then
          for _, previous in ipairs(pending) do yield(previous) end
          pending = {}
        end
        yield(candidate)
        if not emitted then
          emitted = true
          for _, previous in ipairs(pending) do yield(previous) end
          pending = {}
        end
      end
    end
  end
  for _, candidate in ipairs(pending) do yield(candidate) end
end

---@param candidates Candidate[]
---@param blocked fun(candidate: Candidate): boolean
---@param placeholder string
function order.protect(candidates, blocked, placeholder)
  if not candidates[1] or not blocked(candidates[1]) then return end
  for index = 2, #candidates do
    local candidate = candidates[index]
    if candidate.text ~= placeholder and not blocked(candidate) then
      table.remove(candidates, index)
      table.insert(candidates, 1, candidate)
      return
    end
  end
end

return order
