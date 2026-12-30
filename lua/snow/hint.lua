-- 提示过滤器
-- 按 21×21 方案的五辅语义提示简词，并为长简拼候选标注 630 编码。

local snow = require "snow.snow"
local auxiliary_semantics = require "snow.auxiliary_semantics"
local short_codes_store = require "snow.short_codes"

local filter = {}

---@class HintEnv: Env
---@field fixed table<string, string>
---@field reverse_630 table<string, string>
---@field dynamic_630 boolean|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string|nil
---@field shortcut_keys string
---@field shortcut_pattern string
---@field phrase_pattern string

---@param env HintEnv
function filter.init(env)
  local schema = env.engine.schema
  local config = schema and schema.config
  local id = schema.schema_id
  local semantics = auxiliary_semantics["21x21"]
  local uses_tone = (id == "snow_lanpin" or id == "snow_zhupin") or id == "snow_sanpin"
  env.shortcut_keys = uses_tone and semantics.tone_keys_by_tone or semantics.stroke_keys_by_stroke
  local initials = "bpmfdtnlgkhjqxzcsrywe"
  local initial_pattern = "[" .. initials .. "]"
  local shortcut_key_pattern = "[" .. env.shortcut_keys .. "]"
  env.shortcut_pattern = initial_pattern .. shortcut_key_pattern .. "?"
  env.phrase_pattern = initial_pattern .. "{3,}" .. shortcut_key_pattern .. "*"
  if config and config.get_bool and config:get_bool("translator/enable_schema_user_dict") and snow.get_db then
    env.user_dict_name = config:get_string("translator/user_dict_name") or id
    env.user_dict = snow.get_db(env.user_dict_name)
  end
  env.dynamic_630 = true
  local state = short_codes_store.resolve(env)
  env.fixed = state.hint_by_code
  env.reverse_630 = state.reverse_630
end

---@param translation Translation
---@param env HintEnv
function filter.func(translation, env)
  -- 单字连接有独立候选序列；630 提示字不能插入其选词数字对应的位置。
  if env.engine.context:get_property("snow_bracket") == "1" then
    for candidate in translation:iter() do yield(candidate) end
    return
  end
  local fixed = env.fixed
  local number_aliases
  local reverse_630 = env.reverse_630
  if env.dynamic_630 then
    -- O(1) 版本号比对：手动固顶／取消固顶 630 后，预览与标准码「630: ...」注释即时同步。
    local state = short_codes_store.resolve(env)
    fixed = state.hint_by_code
    local id = env.engine.schema.schema_id
    if id == "snow_zhudao" or id == "snow_zhupin" then
      number_aliases = state.number_aliases
    end
    reverse_630 = state.reverse_630
    env.fixed = fixed
    env.reverse_630 = reverse_630
  end
  local input = snow.current(env.engine.context) or ""
  local shape_input = env.engine.context:get_property("shape_input")
  local full_input = input
  if shape_input then
    full_input = full_input .. shape_input
  end
  if rime_api.regex_match(full_input, env.shortcut_pattern) then
    -- 竹系声辅字随附的数字保留次选，声辅辅提示顺延。
    local after = number_aliases and number_aliases[full_input] and 2 or 1
    local index = 0
    for candidate in translation:iter() do
      yield(candidate)
      index = index + 1
      if index == after then
        for letter in env.shortcut_keys:gmatch(".") do
          local code = full_input .. letter
          local word = fixed[code]
          if word then
            local hint_candidate = Candidate("hint", candidate._start, candidate._end, word, code)
            hint_candidate.preedit = full_input
            yield(hint_candidate)
          end
        end
      end
    end
  elseif rime_api.regex_match(full_input, env.phrase_pattern) then
    -- 四码，提示所有简词
    for candidate in translation:iter() do
      if reverse_630[candidate.text] then
        local code = reverse_630[candidate.text]
        snow.comment(candidate, "630: " .. code)
      end
      yield(candidate)
    end
  else
    -- 其他情况，直接返回
    local segment = env.engine.context.composition:toSegmentation():back()
    local is_not_first_segment = segment and segment.start ~= 0 or false
    for candidate in translation:iter() do
      -- 造词过程中屏蔽二简词
      if is_not_first_segment and candidate:get_dynamic_type() == "Simple" then
        goto continue
      end
      yield(candidate)
      ::continue::
    end
  end
end

---@param segment Segment
---@param env Env
function filter.tags_match(segment, env)
  return segment:has_tag("abc")
end

---@param env HintEnv
function filter.fini(env)
  if env.user_dict then
    env.user_dict = nil
    if snow.release_db then snow.release_db(env.user_dict_name) end
  end
end

return filter
