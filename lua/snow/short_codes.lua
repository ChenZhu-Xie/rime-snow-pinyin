-- 21×21 动态简码状态缓存
-- 合并静态 fixed.txt 与 LevelDB user_dict 覆盖，按版本号 O(1) 复用，
-- 让声辅单字（2 码）与声辅辅简词（3 码）在手动固顶／取消固顶／替换后即时联动让位与恢复。

local snow = require "snow.snow"

local M = {}

local EXCLUSIVE_SLOT_PATTERN = "^[bpmfdtnlgkhjqxzcsrywe;/][aviuo][aviuo]?$"
local PAIR_PATTERN = "^[bpmfdtnlgkhjqxzcsrywe;/][bpmfdtnlgkhjqxzcsrywe;/][aviuo]?$"
local SHORT_CODE_PATTERN = "^[bpmfdtnlgkhjqxzcsrywe;/][aviuo]?[aviuo]?$"

---@class ShortCodesState
---@field pair_by_code table<string, string>
---@field pair_overrides table<string, ShenyunOverrideEntry>
---@field version integer
---@field has_user_dict boolean
---@field short_codes table<string, string>
---@field abb_codes table<string, boolean>
---@field sbb_by_code table<string, string>
---@field sbb_by_word table<string, string>
---@field hint_by_code table<string, string>
---@field number_aliases table<string, boolean>
---@field reverse_630 table<string, string>
---@field removed_default_sbb table<string, boolean>

---@type table<string, integer>
local versions = {}
---@type table<string, ShortCodesState>
local cache = {}

---@param code string|nil
---@return boolean
function M.is_exclusive_slot(code)
  return type(code) == "string" and code:match(EXCLUSIVE_SLOT_PATTERN) ~= nil
end

---@param user_dict_name string|nil
---@return integer
function M.version(user_dict_name)
  return versions[user_dict_name or ""] or 0
end

---@param user_dict_name string|nil
function M.invalidate(user_dict_name)
  local key = user_dict_name or ""
  versions[key] = (versions[key] or 0) + 1
end

---@param entry string|string[]|nil
---@return string[]
local function split_words(entry)
  local words = {}
  if type(entry) == "string" then
    for word in entry:gmatch("[^%s]+") do
      words[#words + 1] = word
    end
  elseif type(entry) == "table" then
    for _, word in ipairs(entry) do
      words[#words + 1] = word
    end
  end
  return words
end

-- 两个声母也可能是普通声韵码。仅接管空桶候选或已有简词的槽。
local function phrase(word)
  return word and (utf8.len(word) or 0) >= 2 and not word:match("^[%w%p]+$")
end

function M.is_pair_slot(env, code, candidate)
  if not code:match(PAIR_PATTERN) or not phrase(candidate.text) then return false end
  local first = split_words(env.dict and env.dict[code])[1]
  if first and not phrase(first) then return false end
  return candidate.type == "initial_pair"
      or env.engine.context:get_property("shape_status") == "initial_pair"
      or phrase(first) == true
end

local function tracked(code)
  return code:match(SHORT_CODE_PATTERN) or code:match(PAIR_PATTERN)
end

--- 判断 21×26 编码是否属于声声（SS，2 码）或声声辅（SSB，3 码且末码为 aeuio）独占槽。
--- 排除单字、字母、数字等非空桶二／三码槽，且 SS 与 SSB 各自独立。
---@param env table
---@param code string|nil
---@param candidate Candidate|nil
---@return boolean
function M.is_21x26_ss_ssb_slot(env, code, candidate)
  if type(code) ~= "string" then return false end
  local is_ss = #code == 2 and code:match("^[a-z;/][a-z;/]$") ~= nil
  local is_ssb = #code == 3 and code:match("^[a-z;/][a-z;/][aeuio]$") ~= nil
  if not is_ss and not is_ssb then return false end
  if candidate and candidate.type == "initial_pair" then
    return true
  end
  local entry = env.dict and env.dict[code]
  local first = split_words(entry)[1]
  if first and first ~= snow.placeholder then
    local len = utf8.len(first)
    if len and len >= 2 then return true end
  end
  return false
end

---@param default_words string[]
---@param overrides { word: string, index: integer, epoch: integer }[]|nil
---@return string|nil
local function resolve_first_word(default_words, overrides)
  if not overrides or #overrides == 0 then
    local first = default_words[1]
    if first and first ~= snow.placeholder then return first end
    return nil
  end
  local phrases = {}
  for i, word in ipairs(default_words) do
    phrases[i] = word
  end
  -- 同一槽若历史上有多个写入，按时间升序回放，保证最新操作生效。
  table.sort(overrides, function(a, b)
    if a.epoch ~= b.epoch then return a.epoch < b.epoch end
    return a.word < b.word
  end)
  for _, item in ipairs(overrides) do
    if item.index == 0 then
      for i = 1, #phrases do
        if phrases[i] == item.word then
          phrases[i] = snow.placeholder
          break
        end
      end
    elseif item.index >= 1 then
      phrases[item.index] = item.word
    end
  end
  local first = phrases[1]
  if first and first ~= snow.placeholder then
    return first
  end
  return nil
end

---@param dict_path string
---@return table<string, string|string[]>
local function read_base_dict(dict_path)
  if snow.acquire_tsv then
    -- 仅用于一次性扫描，立即归还引用计数；固定词典本身通常已由 fix/user_dict 持有。
    local raw = snow.acquire_tsv(dict_path)
    local copy = {}
    for code, entry in pairs(raw) do
      if tracked(code) then
        copy[code] = entry
      end
    end
    if snow.release_tsv then snow.release_tsv(dict_path) end
    return copy
  end
  return snow.read_dictionary(dict_path)
end

---@param env table
---@return string
function M.user_dict_name(env)
  if env.user_dict_name and env.user_dict_name ~= "" then
    return env.user_dict_name
  end
  local schema = env.engine and env.engine.schema
  local config = schema and schema.config
  if config and config.get_string then
    local configured = config:get_string("translator/user_dict_name")
    if configured and configured ~= "" then return configured end
  end
  return schema and schema.schema_id or ""
end

---@param env table
---@return ShortCodesState
function M.resolve(env)
  local dict_path = snow.get_dictionary_path(env)
  local name = M.user_dict_name(env)
  local ver = versions[name] or 0
  local has_db = env.user_dict ~= nil
  local cache_key = dict_path .. "|" .. name
  local cached = cache[cache_key]
  if cached and cached.version == ver and cached.has_user_dict == has_db then
    return cached
  end

  local base = read_base_dict(dict_path)
  ---@type table<string, { word: string, index: integer, epoch: integer }[]>
  local overrides = {}
  if env.user_dict and env.user_dict.query then
    local da = env.user_dict:query("")
    if da then
      for k, v in da:iter() do
        local code, word = k:match("^([^\t ]+) \t(.+)$")
        if code and word and tracked(code) then
          local parsed = snow.parse and snow.parse(v)
          if parsed then
            local epoch, index = snow.decode(parsed)
            if index ~= snow.DISABLE_INDEX then
              local list = overrides[code]
              if not list then
                list = {}
                overrides[code] = list
              end
              list[#list + 1] = { word = word, index = index, epoch = epoch }
            end
          end
        end
      end
      ---@diagnostic disable-next-line: cast-local-type
      da = nil
    end
  end

  ---@type table<string, boolean>
  local all_codes = {}
  for code in pairs(base) do
    if tracked(code) then all_codes[code] = true end
  end
  for code in pairs(overrides) do
    all_codes[code] = true
  end

  ---@type table<string, string>
  local short_codes = {}
  ---@type table<string, boolean>
  local abb_codes = {}
  ---@type table<string, string>
  local sbb_by_code = {}
  ---@type table<string, string>
  local sbb_by_word = {}
  ---@type table<string, string>
  local hint_by_code = {}
  ---@type table<string, boolean>
  local number_aliases = {}
  ---@type table<string, string>
  local reverse_630 = {}
  ---@type table<string, string>
  local default_sbb_words = {}
  local pair_by_code, pair_overrides = {}, {}

  -- 第一轮写入未覆盖项，第二轮写入用户覆盖项，确保用户手动固顶优先拥有归属权。
  for pass = 1, 2 do
    for code in pairs(all_codes) do
      local is_overridden = overrides[code] ~= nil
      if (pass == 1 and not is_overridden) or (pass == 2 and is_overridden) then
        local default_words = split_words(base[code])
        local default_first = default_words[1]
        local pair = code:match(PAIR_PATTERN)
        if pass == 2 and (#code == 3 or pair) and default_first and default_first ~= snow.placeholder then
          local dlen = utf8.len(default_first)
          if dlen and dlen >= 2 and dlen <= 4 then
            default_sbb_words[default_first] = code
          end
        end
        local word = resolve_first_word(default_words, overrides[code])
        if pair then
          -- 普通声韵单字及声声简词都不能写入 630 提示、反查或 SBB 自由候选表。
          if (not default_first or phrase(default_first)) and phrase(word) then pair_by_code[code] = word end
          if is_overridden and (phrase(default_first) or pair_by_code[code]) then
            pair_overrides[code] = { default_first = default_first, active = pair_by_code[code] }
          end
        elseif word then
          if #code == 2 and word == default_first and default_words[2] and default_words[2]:match("^%d+$") then
            number_aliases[code] = true
          end
          local wlen = utf8.len(word)
          if #code >= 2 and #code <= 3 then
            hint_by_code[code] = word
            reverse_630[word] = code
          end
          if #code == 1 and wlen == 1 then
            short_codes[word] = code
          elseif #code == 2 and wlen and wlen >= 1 and wlen <= 4 then
            short_codes[word] = code
            if wlen >= 2 then
              sbb_by_word[word] = code
            end
          elseif #code == 3 and wlen and wlen >= 1 and wlen <= 4 then
            short_codes[word] = code
            if wlen >= 2 then
              abb_codes[code] = true
              sbb_by_code[code] = word
              sbb_by_word[word] = code
            end
          end
        end
      end
    end
  end

  for code, info in pairs(pair_overrides) do
    if info.active then short_codes[info.active] = code end
  end
  ---@type table<string, boolean>
  local removed_default_sbb = {}
  for word in pairs(default_sbb_words) do
    if not short_codes[word] then
      removed_default_sbb[word] = true
    end
  end

  ---@type ShortCodesState
  local state = {
    version = ver,
    has_user_dict = has_db,
    pair_by_code = pair_by_code, pair_overrides = pair_overrides,
    short_codes = short_codes,
    abb_codes = abb_codes,
    sbb_by_code = sbb_by_code,
    sbb_by_word = sbb_by_word,
    hint_by_code = hint_by_code,
    number_aliases = number_aliases,
    reverse_630 = reverse_630,
    removed_default_sbb = removed_default_sbb,
  }
  cache[cache_key] = state
  return state
end

---@class ShenyunOverrideEntry
---@field active string|nil
---@field default_first string|nil

---@class ShenyunOverridesState
---@field version integer
---@field has_user_dict boolean
---@field overrides table<string, ShenyunOverrideEntry>

---@type table<string, ShenyunOverridesState>
local shenyun_cache = {}

--- 解析 21×26 方案中用户对一简、声声（SS）及声声辅（SSB）的覆盖，按版本号 O(1) 复用。
---@param env table
---@return ShenyunOverridesState
function M.resolve_21x26_overrides(env)
  local dict_path = snow.get_dictionary_path(env)
  local name = M.user_dict_name(env)
  local ver = versions[name] or 0
  local has_db = env.user_dict ~= nil
  local cache_key = dict_path .. "|" .. name
  local cached = shenyun_cache[cache_key]
  if cached and cached.version == ver and cached.has_user_dict == has_db then
    return cached
  end

  ---@type table<string, { word: string, index: integer, epoch: integer }[]>
  local raw_overrides = {}
  if env.user_dict and env.user_dict.query then
    local da = env.user_dict:query("")
    if da then
      for k, v in da:iter() do
        local code, word = k:match("^([^\t ]+) \t(.+)$")
        if code and word and (code:match("^[a-z;/]$") or code:match("^[a-z;/][a-z;/][aeuio]?$")) then
          local parsed = snow.parse and snow.parse(v)
          if parsed then
            local epoch, index = snow.decode(parsed)
            if index ~= snow.DISABLE_INDEX then
              local list = raw_overrides[code]
              if not list then
                list = {}
                raw_overrides[code] = list
              end
              list[#list + 1] = { word = word, index = index, epoch = epoch }
            end
          end
        end
      end
      ---@diagnostic disable-next-line: cast-local-type
      da = nil
    end
  end

  ---@type table<string, ShenyunOverrideEntry>
  local resolved = {}
  if next(raw_overrides) ~= nil then
    local base = snow.acquire_tsv and snow.acquire_tsv(dict_path) or snow.read_dictionary(dict_path)
    for code, list in pairs(raw_overrides) do
      local default_words = split_words(base and base[code])
      local default_first = default_words[1]
      local active = resolve_first_word(default_words, list)
      resolved[code] = { active = active, default_first = default_first }
    end
    if snow.acquire_tsv and snow.release_tsv then
      snow.release_tsv(dict_path)
    end
  end

  local state = {
    version = ver,
    has_user_dict = has_db,
    overrides = resolved,
  }
  shenyun_cache[cache_key] = state
  return state
end

--- 查找同方案简码独占槽家族内当前仍持有 word 的其他槽位（用于双向自动释放）：
--- - 21×21：声辅、声辅辅、声声、声声辅，绝不动一简或普通音节槽；
--- - 21×26：仅限声声（2 码空桶）↔ 声声辅（3 码空桶），绝不动一简或普通音节槽。
---@param env table
---@param word string
---@param exclude_code string
---@return string[]
function M.find_exclusive_owners(env, word, exclude_code)
  local owners = {}
  if not word or word == "" or word == snow.placeholder then
    return owners
  end
  if env.is_21x21 then
    local state = M.resolve(env)
    for code, active in pairs(state.pair_by_code) do
      if code ~= exclude_code and active == word then owners[#owners + 1] = code end
    end
    for code, active in pairs(state.hint_by_code) do
      if code ~= exclude_code and active == word and M.is_exclusive_slot(code) then
        owners[#owners + 1] = code
      end
    end
  elseif env.is_21x26 then
    local delta = M.resolve_21x26_overrides(env)
    local seen = {}
    -- 先检查用户覆盖过的 SS / SSB 槽
    for code, info in pairs(delta.overrides) do
      seen[code] = true
      if code ~= exclude_code and info.active == word
          and (#code == 2 or (#code == 3 and code:sub(3, 3):match("^[aeuio]$") ~= nil)) then
        local is_ss_ssb = (info.default_first ~= nil and (utf8.len(info.default_first) or 0) >= 2)
            or (utf8.len(word) or 0) >= 2
        if is_ss_ssb then
          owners[#owners + 1] = code
        end
      end
    end
    -- 再检查未被用户覆盖的默认 SS / SSB 槽（21×26 中二／三码多字默认项全部且仅属于 SS/SSB）
    local dict = env.dict or {}
    for code, entry in pairs(dict) do
      if not seen[code] and code ~= exclude_code
          and (#code == 2 or (#code == 3 and code:sub(3, 3):match("^[aeuio]$") ~= nil)) then
        local first = split_words(entry)[1]
        if first == word and (utf8.len(first) or 0) >= 2 then
          owners[#owners + 1] = code
        end
      end
    end
  end
  table.sort(owners)
  return owners
end

--- 供测试清空缓存。
function M.reset_cache()
  versions = {}
  cache = {}
  shenyun_cache = {}
end

return M
