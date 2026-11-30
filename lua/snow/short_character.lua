-- 简码字让位过滤器
-- 一简字和声笔字在自己的短码上优先，其他路径让出单字位置并保留候选。

local snow = require "snow.snow"

---@class ShortCharacterEnv: Env
---@field short_codes table<string, string>
---@field abb_codes table<string, boolean>

local filter = {}

---@param env ShortCharacterEnv
function filter.init(env)
  env.short_codes = {}
  env.abb_codes = {}
  local dictionary = snow.read_dictionary(snow.get_dictionary_path(env))
  for code, words in pairs(dictionary) do
    if code:match("^[bpmfdtnlgkhjqxzcsrywe][aviuo]*$") and code:len() <= 3 and words[1]
        and ((code:len() <= 2 and utf8.len(words[1]) == 1)
          or (code:len() == 3 and utf8.len(words[1]) == 2)) then
      env.short_codes[words[1]] = code
      if code:len() == 3 then env.abb_codes[code] = true end
    end
  end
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
  if is_abb and not env.abb_codes[input] then return end
  ---@type Candidate[]
  local postponed = {}
  for candidate in translation:iter() do
    if not is_abb or utf8.len(candidate.text) == 2 then
      local code = env.short_codes[candidate.text]
      local pair = context:get_property("shape_status") == "initial_pair"
          or candidate.type == "initial_pair"
      if code and code ~= input and (utf8.len(candidate.text) == 1
          or (pair and input:len() >= 4)) then
        postponed[#postponed + 1] = candidate
      else
        yield(candidate)
      end
    end
  end
  for _, candidate in ipairs(postponed) do yield(candidate) end
end

return filter
