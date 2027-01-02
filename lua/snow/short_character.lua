-- 简码字让位过滤器
-- 一简字和声笔字在自己的短码上优先，其他路径让出单字位置并保留候选。

local snow = require "snow.snow"
local profile = require "snow.runtime_profile"
local order = require "snow.shortcut_order"
local shortcut_priority = require "snow.shortcut_priority"
local short_codes_store = require "snow.short_codes"

---@class ShortCharacterEnv: Env
---@field short_codes table<string, string>
---@field abb_codes table<string, boolean>
---@field short_state ShortCodesState|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string|nil
---@field postpone_sbb_in_standard boolean
---@field profile boolean
---@field shortcut_owners ShortcutOwners|nil
---@field base_shortcut_owners ShortcutOwners|nil

local filter = {}

---@param env Env
---@return table<string, string>, table<string, boolean>, ShortCodesState
function filter.load_codes(env)
  local state = short_codes_store.resolve(env)
  return state.short_codes, state.abb_codes, state
end

---@param env ShortCharacterEnv
function filter.init(env)
  local schema = env.engine and env.engine.schema
  local config = schema and schema.config
  if config and config.get_bool and config:get_bool("translator/enable_schema_user_dict") and snow.get_db then
    env.user_dict_name = config:get_string("translator/user_dict_name") or schema.schema_id
    env.user_dict = snow.get_db(env.user_dict_name)
  end
  env.postpone_sbb_in_standard = config and config.get_bool
      and config:get_bool("translator/postpone_sbb_in_standard") or false
  env.short_codes, env.abb_codes, env.short_state = filter.load_codes(env)
  env.profile = profile.enabled("SNOW_SHORT_PROFILE")
  local id = schema and schema.schema_id
  if (id == "snow_liandao" or id == "snow_liudao") or (id == "snow_landao" or id == "snow_zhudao") or (id == "snow_lanpin" or id == "snow_zhupin") then
    env.base_shortcut_owners = shortcut_priority.load(id)
    env.shortcut_owners = env.base_shortcut_owners
  end
end

---@param candidate Candidate
---@param input string
---@param context Context
---@param short_codes table<string, string>
---@param postpone_sbb_in_standard? boolean
---@return boolean
function filter.needs_postponing(candidate, input, context, short_codes, postpone_sbb_in_standard)
  local text = candidate.text
  if (text == "的" or text == "了") and #input <= 2 then
    return true
  end
  local code = short_codes[text]
  if code == nil or code == input then
    return false
  end
  local text_len = utf8.len(text)
  if text_len == 1 then
    return true
  end
  -- 某词升格到更短的 2 码声辅槽（如 di→大幅）后，在 3 码声辅辅槽（dia）自动让位，
  -- 让被释放的 3 码槽自然顶出下一位高频候补词。
  local is_abb_input = input:match("^[bpmfdtnlgkhjqxzcsrywe;/][aviuo][aviuo]$") ~= nil
  if code:len() == 2 and text_len and text_len >= 2 and text_len <= 4 and is_abb_input then
    return true
  end
  local pair = context:get_property("shape_status") == "initial_pair"
      or candidate.type == "initial_pair"
  if pair and input:len() >= 4 then
    return true
  end
  local sbb_standard = postpone_sbb_in_standard
      or (context.get_option and context:get_option("postpone_sbb_in_standard"))
  if sbb_standard and code:len() >= 2 and code:len() <= 3 and text_len and text_len >= 2 and text_len <= 4
      and candidate.type ~= "sbb_word"
      and not is_abb_input then
    return true
  end
  return false
end

---@param segment Segment
---@param env ShortCharacterEnv
function filter.tags_match(segment, env)
  return segment:has_tag("abc")
end

---@param candidate Candidate
---@param input string
---@param context Context
---@param env ShortCharacterEnv
---@return boolean
local function shortcut_owner_postponed(candidate, input, context, env)
  if not env.shortcut_owners then return false end
  local state = env.short_state
  if state and state.removed_default_sbb and state.removed_default_sbb[candidate.text] then
    return false
  end
  return shortcut_priority.needs_postponing(candidate, input, context, env.shortcut_owners)
end

---@param translation Translation
---@param env ShortCharacterEnv
function filter.func(translation, env)
  local state = short_codes_store.resolve(env)
  env.short_state = state
  if env.base_shortcut_owners then env.shortcut_owners = shortcut_priority.resolve(env, state.pair_overrides) end
  env.short_codes = state.short_codes
  env.abb_codes = state.abb_codes
  local context = env.engine.context
  local input = (snow.current(context) or "") .. (context:get_property("shape_input") or "")
  local is_abb = input:match("^[bpmfdtnlgkhjqxzcsrywe;/][aviuo][aviuo]$") ~= nil
  local started = env.profile and profile.start() or nil
  local examined, accepted = 0, 0
  order.stream(translation, function(candidate)
    return filter.needs_postponing(candidate, input, context, env.short_codes, env.postpone_sbb_in_standard)
        or shortcut_owner_postponed(candidate, input, context, env)
  end, function(candidate)
    if env.profile then examined = examined + 1 end
    local pinned = (candidate.comment or ""):find("📌", 1, true)
        or (candidate.comment or ""):find("📍", 1, true)
    -- 莲道三键内的非标准简词只保留唯一归属；长码仍只让位，标准四码原样保留；
    -- SBB 声辅辅槽自由候选不受跨槽回收，方便用户翻页挑选并固顶。
    local owner = nil
    if not is_abb and env.shortcut_owners then
      if state and state.sbb_by_word and state.sbb_by_word[candidate.text] then
        owner = state.sbb_by_word[candidate.text]
      elseif not (state and state.removed_default_sbb and state.removed_default_sbb[candidate.text]) then
        owner = env.shortcut_owners.words[candidate.text]
      end
    end
    if owner and owner ~= input and input:len() <= 3 and not pinned
        and (context:get_property("shape_status") == "initial_pair" or candidate.type == "initial_pair"
          or utf8.len(candidate.text) > 2) then
      return false
    end
    -- 同码长迁移：揉搓的三键简词归 rov；二键、标准四码与补辅不删候选。
    local relocated_code = env.short_codes[candidate.text]
    if candidate.text == "揉搓" and relocated_code == "rov" and input:len() == 3 and input ~= relocated_code
        and (context:get_property("shape_status") == "initial_pair" or candidate.type == "initial_pair") then
      return false
    end
    -- 声辅辅的词长限制独立于让位；预建 SBB 候选与手动固顶放行，单字仍过滤。
    local wlen = utf8.len(candidate.text)
    local allow = not is_abb or pinned ~= nil
        or candidate.type == "sbb_word"
        or env.abb_codes[input] == true and wlen ~= nil and wlen >= 2 and wlen <= 4
    if env.profile and allow then accepted = accepted + 1 end
    return allow
  end)
  if env.profile then
    profile.finish(started, "short_character profile examined=%d accepted=%d cpu_ms=", examined, accepted)
  end
end

---@param env ShortCharacterEnv
function filter.fini(env)
  if env.user_dict then
    env.user_dict = nil
    if snow.release_db then snow.release_db(env.user_dict_name) end
  end
end

return filter
