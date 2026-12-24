-- 生成的连接表首行为标题或空行，后续编码按 ASCII 字节升序排列。
-- 返回第一条匹配记录前的换行位置。精确查询在编码后附加制表符。
---@param data string
---@param prefix string
---@return integer|nil
local function find(data, prefix)
  -- 末尾换行后没有记录，不能把它当作排序靠前的空编码。
  local left, right, first = 1, #data - 1, nil
  while left <= right do
    local mid = math.floor((left + right) / 2)
    local pos = data:find("\n", mid, true)
    if not pos or pos > right then
      right = mid - 1
    else
      -- 比较原始字节，避免受宿主的区域排序规则影响。
      local diff = 0
      for i = 1, #prefix do
        diff = (data:byte(pos + i) or 0) - prefix:byte(i)
        if diff ~= 0 then break end
      end
      if diff < 0 then
        left = pos + 1
      else
        if diff == 0 then first = pos end
        right = mid - 1
      end
    end
  end
  return first
end

return find
