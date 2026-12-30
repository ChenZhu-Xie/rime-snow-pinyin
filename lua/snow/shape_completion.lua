-- 单字短部件补码
-- 与星空键道单字码表一致：不足四辅时重复一次末码，不影响词语取辅。
local completion = {}

---@param code string
---@return string
function completion.single(code)
  if #code > 0 and #code < 4 then return code .. code:sub(-1) end
  return code
end

-- 补充入口只匹配本字、本声韵和完整四辅。短前缀仍沿用原码。
function completion.swaps(config)
  local rows = config:get_list("single_shape_swaps")
  if not rows then return nil end
  local swaps = {}
  for i = 0, rows.size - 1 do
    local char, original, order = rows:get_value_at(i):get_string():match("^(%S+) ([%l;/][%l;,./]%l%l%l%l) (%d+)$")
    if original and (order == "1243" or order == "2134" or order == "1324"
        or order == "2143" or order == "1432" or order == "2314") then
      swaps[char .. original] = order:gsub("%d", function(n)
        local pos = tonumber(n) + 2
        return original:sub(pos, pos)
      end)
    end
  end
  return swaps
end

return completion
