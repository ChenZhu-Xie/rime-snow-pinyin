-- 简码字让位过滤器
-- 一简字和声笔字在自己的短码上优先，其他路径让出单字位置并保留候选。

local snow = require "snow.snow"

---@class ShortCharacterEnv: Env
---@field short_codes table<string, string>
---@field abb_codes table<string, boolean>

local filter = {}

---@param env Env
---@return table<string, string>, table<string, boolean>
function filter.load_codes(env)
  ---@type table<string, string>
  local short_codes = {}
  ---@type table<string, boolean>
  local abb_codes = {}
  local dictionary = snow.read_dictionary(snow.get_dictionary_path(env))
  for code, words in pairs(dictionary) do
    if code:match("^[bpmfdtnlgkhjqxzcsrywe][aviuo]*$") and code:len() <= 3 and words[1]
        and ((code:len() <= 2 and utf8.len(words[1]) == 1)
          or (code:len() == 3 and utf8.len(words[1]) == 2)) then
      short_codes[words[1]] = code
      if code:len() == 3 then abb_codes[code] = true end
    end
  end
  return short_codes, abb_codes
end

---@param env ShortCharacterEnv
function filter.init(env)
  env.short_codes, env.abb_codes = filter.load_codes(env)
end

---@param candidate Candidate
---@param input string
---@param context Context
---@param short_codes table<string, string>
---@return boolean
function filter.needs_postponing(candidate, input, context, short_codes)
  local code = short_codes[candidate.text]
  local pair = context:get_property("shape_status") == "initial_pair"
      or candidate.type == "initial_pair"
  return code ~= nil and code ~= input and (utf8.len(candidate.text) == 1
      or pair and input:len() >= 4)
end

---@param segment Segment
---@param env ShortCharacterEnv
function filter.tags_match(segment, env)
  return segment:has_tag("abc")
end

---@param translation Translation
---@param env ShortCharacterEnv
function filter.func(translation, env)
  local context = env.engine.context
  local input = (snow.current(context) or "") .. (context:get_property("shape_input") or "")
  local is_abb = input:match("^[bpmfdtnlgkhjqxzcsrywe][aviuo][aviuo]$") ~= nil
  ---@type Candidate[]
  local postponed = {}
  local promoted = false
  for candidate in translation:iter() do
    -- 生产词表只分配二字词；用户手动固顶仍可覆盖默认词长与空槽。
    local pinned = candidate.comment:find("📌", 1, true) or candidate.comment:find("📍", 1, true)
    if not is_abb or pinned or env.abb_codes[input] and utf8.len(candidate.text) == 2 then
      if not promoted and filter.needs_postponing(candidate, input, context, env.short_codes) then
        postponed[#postponed + 1] = candidate
      else
        yield(candidate)
        if not promoted then
          promoted = true
          for _, previous in ipairs(postponed) do yield(previous) end
          postponed = {}
        end
      end
    end
  end
  for _, candidate in ipairs(postponed) do yield(candidate) end
end

return filter
