-- 二字及多字简词首选分工
-- 普通简词只在非标准路径分工；易记高频白名单可让标准路径让位，不修改权重。

local snow = require "snow.snow"
local order = require "snow.shortcut_order"
local short_codes = require "snow.short_codes"
local filter = {}

---@class ShortcutOwners
---@field words table<string, string>
---@field codes table<string, string>
---@field costs table<string, number>
---@field single_codes table<string, string>|nil
---@field easy_words table<string, string>|nil
---@field unpinned_codes table<string, boolean>|nil
---@field connector_firsts table<string, string>|nil
---@field connector_words table<string, boolean>|nil

---@class ShortcutPriorityEnv: Env
---@field shortcut_owners ShortcutOwners|nil
---@field base_shortcut_owners ShortcutOwners|nil
---@field is_21x26 boolean|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string|nil
---@field resolved_version integer|nil
---@field postpone_sbb_in_standard boolean|nil

---@type table<string, ShortcutOwners>
local cache = setmetatable({}, { __mode = "v" })
local easy_schemas = { snow_landao = true, snow_lanpin = true, snow_liandao = true,
  snow_hedao = true, snow_hepin = true, snow_chandao = true, snow_huandao = true }

---@generic K, V
---@param src table<K, V>|nil
---@return table<K, V>|nil
local function shallow_copy(src)
  if not src then return nil end
  local dst = {}
  for k, v in pairs(src) do dst[k] = v end
  return dst
end

---@param schema string
---@return ShortcutOwners|nil
function filter.load(schema)
  if cache[schema] then return cache[schema] end
  local file = io.open(rime_api.get_user_data_dir() .. "/lua/snow/shortcut_owners/" .. schema .. ".txt", "r")
  if not file then return nil end
  local data = { words = {}, codes = {}, costs = {} }
  for line in file:lines() do
    local code, word, cost = line:match("^([^\t]+)\t([^\t]+)\t(%d+)$")
    if code and word and cost then
      data.words[word], data.codes[code], data.costs[word] = code, word, tonumber(cost)
    end
  end
  file:close()
  local connections = io.open(rime_api.get_user_data_dir() .. "/lua/snow/connector_firsts/" .. schema .. ".txt", "r")
  if connections then
    data.connector_firsts = {}
    data.connector_words = {}
    for line in connections:lines() do
      local code, word = line:match("^([^\t]+)\t([^\t]+)$")
      if code and word then
        data.connector_firsts[code] = word
        -- 两码核心加大写已经四键，只保留自然首选记录，不占用短码词。
        if code:match("^[a-z;/][A-Z:?]$") or code:match("^[a-z;/][a-z;,./]?%[$") then
          data.connector_words[word] = true
        end
      end
    end
    connections:close()
  end
  -- 经典键道／三拼保留既有×是和动态后置，不接入当前六套的跨标准码名单。
  local easy = easy_schemas[schema] and io.open(rime_api.get_user_data_dir() .. "/lua/snow/easy_shortcuts/" .. schema .. ".txt", "r")
  if easy then
    data.easy_words = {}
    for line in easy:lines() do
      local code, word = line:match("^([^#\t]+)\t([^\t]+)\t")
      if code and word then data.easy_words[word] = code end
    end
    easy:close()
  end
  cache[schema] = data
  return data
end

--- 合并声声／声声辅归属。21×21 系列复用简码缓存，21×26 系列同时处理一简。
--- 热路径仅做 O(1) 版本号比对，无覆盖时直接零拷贝复用 base_shortcut_owners。
---@param env table
---@param pair_overrides? table<string, ShenyunOverrideEntry>
---@return ShortcutOwners|nil
function filter.resolve(env, pair_overrides)
  local base = env.base_shortcut_owners or env.shortcut_owners
  if not base or (not env.is_21x26 and not pair_overrides) or not env.user_dict then
    return base
  end
  local ver = short_codes.version(env.user_dict_name)
  if env.resolved_version == ver and env.shortcut_owners then
    return env.shortcut_owners
  end
  local delta = pair_overrides and { overrides = pair_overrides } or short_codes.resolve_21x26_overrides(env)
  if next(delta.overrides) == nil then
    env.shortcut_owners = base
    env.resolved_version = ver
    return base
  end
  ---@type ShortcutOwners
  local merged = {
    words = shallow_copy(base.words) or {},
    codes = shallow_copy(base.codes) or {},
    costs = shallow_copy(base.costs) or {},
    single_codes = shallow_copy(base.single_codes),
    easy_words = base.easy_words,
    unpinned_codes = {},
    connector_firsts = base.connector_firsts,
    connector_words = base.connector_words,
  }
  -- 第一轮：移除被替换或取消的旧槽位归属，并更新 codes 与 single_codes。
  for code, info in pairs(delta.overrides) do
    if #code == 1 and merged.single_codes then
      if info.default_first and merged.single_codes[info.default_first] == code then
        merged.single_codes[info.default_first] = nil
      end
      if info.active and utf8.len(info.active) == 1 then
        merged.single_codes[info.active] = code
      end
    elseif #code == 2 or #code == 3 then
      local is_ss_ssb = base.codes[code] ~= nil
          or (info.default_first ~= nil and (utf8.len(info.default_first) or 0) >= 2)
          or (info.active ~= nil and (utf8.len(info.active) or 0) >= 2)
      if is_ss_ssb then
        local old_word = base.codes[code] or info.default_first
        if old_word and merged.words[old_word] == code then
          merged.words[old_word] = nil
          merged.costs[old_word] = nil
        end
        if info.active then
          merged.codes[code] = info.active
        else
          merged.codes[code] = nil
          merged.unpinned_codes[code] = true
        end
      end
    end
  end
  -- 第二轮：写入新激活的 SS／SSB 归属（用户覆盖优先生效）。
  for code, info in pairs(delta.overrides) do
    if (#code == 2 or #code == 3) and info.active and merged.codes[code] == info.active then
      merged.words[info.active] = code
      merged.costs[info.active] = 3
    end
  end
  env.shortcut_owners = merged
  env.resolved_version = ver
  return merged
end

---@param candidate Candidate
---@param input string
---@param context Context
---@param data ShortcutOwners|nil
---@param postpone_sbb_in_standard? boolean
---@return boolean
function filter.needs_postponing(candidate, input, context, data, postpone_sbb_in_standard)
  if not data or not candidate then return false end
  local length = utf8.len(candidate.text)
  if length == 1 then
    if (candidate.text == "的" or candidate.text == "了") and #input <= 2 then
      return true
    end
    if data.single_codes then
      local short = data.single_codes[candidate.text]
      return short ~= nil and short ~= input
    end
    return false
  end
  if not length or length < 2 then return false end
  local key = context:get_property("snow_connector") or ""
  if key ~= "" and candidate.type ~= "connector_match" and candidate.type ~= "connector_fallback" then return false end
  if key ~= "" and candidate.type == "connector_match" and data.connector_firsts then
    local selected = data.connector_firsts[input .. key:upper():gsub(";", ":"):gsub("/", "?")]
    if selected then return selected ~= candidate.text end
  end
  if key == "" and data.connector_words and data.connector_words[candidate.text]
      and (candidate.type == "initial_pair" or candidate.type == "short_phrase") then
    return true
  end
  local code, cost = input, math.max(3, #input)
  local easy = data.easy_words and data.easy_words[candidate.text]
  if easy and easy:sub(-1) ~= "[" then
    local current = key ~= "" and input .. key:upper():gsub(";", ":"):gsub("/", "?") or input
    return current ~= easy
  end
  if key ~= "" then
    if candidate.type ~= "connector_match" then return false end
    code = input .. key:upper():gsub(";", ":"):gsub("/", "?")
    cost = #input + (key == "[" and 1 or 2)
  elseif candidate.type == "short_pair" then
    return false -- ABA 不参加额外的固定归属分工，沿用自然词频与动态后置。
  elseif candidate.type == "short_phrase" then
    cost = #input + 1
  elseif candidate.type ~= "initial_pair" then
    local sbb_standard = postpone_sbb_in_standard
        or (context.get_option and context:get_option("postpone_sbb_in_standard"))
    if sbb_standard then
      local owner = data.words[candidate.text]
      if owner ~= nil and owner ~= input and #owner <= 3 and owner:match("^[a-z;/][a-z;/][aeuio]?$") then
        return true
      end
    end
    return false
  end
  local selected = data.codes[code]
  if selected then return selected ~= candidate.text end
  local owner = data.words[candidate.text]
  return owner ~= nil and owner ~= code and data.costs[candidate.text] <= cost
end

---@param env ShortcutPriorityEnv
function filter.init(env)
  local schema = env.engine.schema
  local config = schema and schema.config
  env.shortcut_owners = filter.load(schema.schema_id)
  env.is_21x26 = config and config.get_string and config:get_string("word_length/layout") == "21x26" or false
  env.postpone_sbb_in_standard = config and config.get_bool
      and config:get_bool("translator/postpone_sbb_in_standard") or false
  if env.shortcut_owners and env.is_21x26 then
    -- 复制一份方案独立表，避免写 single_codes 污染共享缓存。
    local base = {
      words = env.shortcut_owners.words,
      codes = env.shortcut_owners.codes,
      costs = env.shortcut_owners.costs,
      easy_words = env.shortcut_owners.easy_words,
      connector_firsts = env.shortcut_owners.connector_firsts,
      connector_words = env.shortcut_owners.connector_words,
    }
    ---@type table<string, string>
    local singles = {}
    for code, words in pairs(snow.read_dictionary(snow.get_dictionary_path(env), true)) do
      if #code == 1 and words[1] and utf8.len(words[1]) == 1 then singles[words[1]] = code end
    end
    base.single_codes = singles
    env.base_shortcut_owners = base
    env.shortcut_owners = base
    if config and config.get_bool and config:get_bool("translator/enable_schema_user_dict") and snow.get_db then
      env.user_dict_name = config:get_string("translator/user_dict_name") or schema.schema_id
      env.user_dict = snow.get_db(env.user_dict_name)
    end
    filter.resolve(env)
  end
end

---@param segment Segment
---@param env ShortcutPriorityEnv
function filter.tags_match(segment, env)
  return (env.base_shortcut_owners ~= nil or env.shortcut_owners ~= nil) and segment:has_tag("abc")
end

---@param translation Translation
---@param env ShortcutPriorityEnv
function filter.func(translation, env)
  local owners = filter.resolve(env)
  local context = env.engine.context
  local input = snow.current(context) or ""
  order.stream(translation, function(candidate)
    return filter.needs_postponing(candidate, input, context, owners, env.postpone_sbb_in_standard)
  end)
end

---@param env ShortcutPriorityEnv
function filter.fini(env)
  if env.user_dict then
    env.user_dict = nil
    if snow.release_db then snow.release_db(env.user_dict_name) end
  end
end

return filter
