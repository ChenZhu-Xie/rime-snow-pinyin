-- 21×21 声辅辅（SBB）自由候选翻译器
-- 读取离线预建的 525 桶二／三／四字词索引（每槽按 2→3→4 字词分层及词频排序并截断），
-- 不加白名单过滤，按需懒加载、O(1) 查表，方便用户翻页挑选并手动固顶替代默认声辅辅词。

local snow = require "snow.snow"

local translator = {}

local INITIAL_PATTERN = "^[bpmfdtnlgkhjqxzcsrywe;/]$"
local AUX2_PATTERN = "^[aviuo][aviuo]$"
local TONE_SBB_PATTERN = "^[bpmfdtnlgkhjqxzcsrywe;/][aviuo][aviuo]$"

---@class SbbCandidatesEnv: Env
---@field schema_id string
---@field is_tone boolean
---@field sbb_path string
---@field sbb_buckets table<string, string>|nil

---@param env SbbCandidatesEnv
function translator.init(env)
  local id = env.engine.schema.schema_id
  env.schema_id = id
  env.is_tone = (id == "snow_lanpin" or id == "snow_zhupin") or id == "snow_sanpin"
  env.sbb_path = rime_api.get_user_data_dir() .. "/lua/snow/sbb_candidates/" .. id .. ".txt"
  env.sbb_buckets = nil
end

---@param env SbbCandidatesEnv
---@return table<string, string>|nil
local function load_buckets(env)
  if env.sbb_buckets ~= nil then
    return env.sbb_buckets
  end
  env.sbb_buckets = snow.acquire_tsv and snow.acquire_tsv(env.sbb_path) or snow.table_from_tsv(env.sbb_path)
  return env.sbb_buckets
end

---@param input string
---@param segment Segment
---@param env SbbCandidatesEnv
function translator.func(input, segment, env)
  if not segment:has_tag("abc") then return end
  local context = env.engine.context
  if not context:get_option("popping") then return end

  ---@type string|nil
  local code = nil
  if env.is_tone then
    if #input ~= 3 then return end
    local shape = context:get_property("shape_input") or ""
    if shape ~= "" or not input:match(TONE_SBB_PATTERN) then return end
    code = input
  else
    if #input ~= 1 then return end
    local shape = context:get_property("shape_input") or ""
    if #shape ~= 2 or not input:match(INITIAL_PATTERN) or not shape:match(AUX2_PATTERN) then return end
    code = input .. shape
  end

  local buckets = load_buckets(env)
  local line = buckets and buckets[code]
  if not line or line == "" then return end

  local rank = 0
  for word in line:gmatch("[^%s]+") do
    rank = rank + 1
    local candidate = Candidate("sbb_word", segment.start, segment._end, word, "")
    candidate.preedit = input
    -- 高于 script_translator 的对数概率分（<= 0），确保 SBB 自由候选按预建词长与词频顺序输出。
    candidate.quality = 1000 - rank * 0.01
    yield(candidate)
  end
end

---@param env SbbCandidatesEnv
function translator.fini(env)
  if env.sbb_buckets ~= nil and snow.release_tsv then
    snow.release_tsv(env.sbb_path)
  end
  env.sbb_buckets = nil
end

return translator
