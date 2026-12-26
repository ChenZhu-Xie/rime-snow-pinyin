-- 声声空桶提示过滤器
-- 一级固顶候选之后逐桶提示二字词，再保留原生单字的频率顺序。

local snow = require "snow.extra_snow"
local hints = require "snow.shenyun_hints"
local auxiliary_hint = require "snow.auxiliary_hint"
local shortcut_priority = require "snow.shortcut_priority"

---@class ShenyunHintEnv: Env
---@field hints table<string, ShenyunHint[]>
---@field initial_keys string
---@field fixed table<string, string[]>
---@field is_21x26 boolean|nil
---@field base_shortcut_owners ShortcutOwners|nil
---@field shortcut_owners ShortcutOwners|nil
---@field resolved_version integer|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string|nil

local filter = {}

---@param env ShenyunHintEnv
function filter.init(env)
  local schema = env.engine.schema
  local config = schema and schema.config
  local id = schema.schema_id
  env.hints = hints[id] or {}
  env.initial_keys = config:get_string("translator/shenyun_initial_keys") or ""
  env.fixed = snow.read_dictionary(snow.get_dictionary_path(env), true)
  env.is_21x26 = config and config.get_string and config:get_string("word_length/layout") == "21x26" or false
  if env.is_21x26 and config and config.get_bool and config:get_bool("translator/enable_schema_user_dict") and snow.get_db then
    env.user_dict_name = config:get_string("translator/user_dict_name") or id
    env.user_dict = snow.get_db(env.user_dict_name)
    env.base_shortcut_owners = shortcut_priority.load(id)
    env.shortcut_owners = env.base_shortcut_owners
  end
end

---@param segment Segment
---@param env ShenyunHintEnv
function filter.tags_match(segment, env)
  local input = snow.current(env.engine.context) or ""
  local shape_input = env.engine.context:get_property("shape_input") or ""
  return segment:has_tag("abc") and input:len() == 1 and shape_input == ""
      and env.engine.context:get_property("snow_connector") == ""
      and env.initial_keys:find(input, 1, true) ~= nil
end

---@param translation Translation
---@param env ShenyunHintEnv
function filter.func(translation, env)
  local input = snow.current(env.engine.context) or ""
  local owners = env.user_dict and shortcut_priority.resolve(env) or nil
  -- 数字别名属于一级固顶前缀，不能被空桶提示插到后面。
  local fixed_count = math.max(#(env.fixed[input] or {}), 1)
  local index = 0
  for candidate in translation:iter() do
    yield(candidate)
    index = index + 1
    if index == fixed_count then
      for _, hint in ipairs(env.hints[input] or {}) do
        local unpinned = owners and owners.unpinned_codes and owners.unpinned_codes[hint.code]
        local text = not unpinned and (owners and owners.codes[hint.code] or hint.text) or nil
        if text then
          local completion = Candidate("hint", candidate._start, candidate._end, text, auxiliary_hint.label("声声", hint.code))
          completion.preedit = input
          yield(completion)
        end
      end
    end
  end
end

---@param env ShenyunHintEnv
function filter.fini(env)
  if env.user_dict then
    env.user_dict = nil
    if snow.release_db then snow.release_db(env.user_dict_name) end
  end
end

return filter
