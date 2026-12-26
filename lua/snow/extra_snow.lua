-- 复用主方案的数据库、常量和工具。顶屏重投状态与输入统计共用。
local base = require "snow.snow"
local runtime = require "snow.runtime"
local snow = setmetatable({ tsv_pool = {}, tsv_ref_counter = {} }, {
  __index = base,
  __newindex = function(self, key, value)
    if key == "handover" or key == "redispatching" then
      base[key] = value
    else
      rawset(self, key, value)
    end
  end,
})

---@param candidate Candidate
---@param proxy string
function snow.prepare(candidate, proxy)
  local proxy_segment = proxy:sub(1, candidate._end - candidate._start)
  local real_segment = proxy_segment:gsub("[ ?~]", "")
  candidate._end = candidate._start + real_segment:len()
  -- 代理码里补出来的 ` `、`?`、`~` 也被 librime 算进了「全码匹配长度积分」
  -- （`quality_len / full_code_length`，见 script_translator.cc），于是带一个
  -- 分隔符的二字词代理码（`dl xm`）会比不带分隔符的多字词简拼（`dlxm`）凭空高出
  -- 0.25，无论词频如何都稳压后者。这里把虚高减掉，让两路候选和键道直接查词
  -- 一样按词频排序。
  local real_input_length = proxy:gsub("[ ?~]", ""):len()
  local filler_length = proxy_segment:len() - real_segment:len()
  if runtime.quality_length and filler_length > 0 and real_input_length > 0 then
    candidate.quality = candidate.quality - filler_length / real_input_length
  end
  -- candidate.comment = candidate.comment .. (" [%f, %d, %d]"):format(candidate.quality, candidate._start, candidate._end)
  return candidate
end

---@param path string
function snow.table_from_tsv(path)
  ---@type table<string, string>
  local result = {}
  local file = io.open(path, "r")
  if not file then
    return result
  end
  for line in file:lines() do
    ---@type string, string
    local character, content = line:match("([^\t]+)\t([^\t]+)")
    if not content or not character then
      goto continue
    end
    content = content:gsub("\r$", "")
    result[character] = content
    ::continue::
  end
  file:close()
  return result
end

---@param path string
---@param single_key_only? boolean
function snow.read_dictionary(path, single_key_only)
  ---@type table<string, string[]>
  local result = {}
  -- 同步扫描现有只读表，不持有原表引用。每个调用方得到独立的候选数组。
  local raw = snow.tsv_pool[path] or snow.table_from_tsv(path)
  for code, content in pairs(raw) do
    if not single_key_only or #code == 1 then
      local words = {}
      for word in content:gmatch("[^%s]+") do
        table.insert(words, word)
      end
      result[code] = words
    end
  end
  return result
end

--- 多个组件共用同一份只读 TSV 表，避免重复加载并在 Lua 堆里堆积成千上万个子表。
---@param path string
---@return table<string, string>
function snow.acquire_tsv(path)
  local data = snow.tsv_pool[path]
  if not data then
    data = snow.table_from_tsv(path)
    snow.tsv_pool[path] = data
    snow.tsv_ref_counter[path] = 1
  else
    snow.tsv_ref_counter[path] = snow.tsv_ref_counter[path] + 1
  end
  return data
end

---@param path string|nil
function snow.release_tsv(path)
  if not path then
    return
  end
  local count = snow.tsv_ref_counter[path]
  if count == nil or count <= 0 then
    return
  end
  count = count - 1
  if count <= 0 then
    snow.tsv_pool[path] = nil
    snow.tsv_ref_counter[path] = nil
  else
    snow.tsv_ref_counter[path] = count
  end
end

return snow
