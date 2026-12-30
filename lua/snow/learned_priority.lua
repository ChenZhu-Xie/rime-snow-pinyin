-- 原生用户词优先过滤器
-- script_translator 会先按文本去重；缩写查询中若系统词先出现，Lua 只能看到普通 phrase。
-- 这里用候选的规范音节码反查用户词典，恢复被去重掩盖的已学习身份。
-- 必须位于首选后置之前，让后置记录实际首选，并在继续补码时让出首位。

local snow = require "snow.snow"
local lifecycle = require "snow.component_lifecycle"
local profile = require "snow.runtime_profile"
local candidate_priority = require "snow.candidate_priority"

local filter = {}

local function valid_input(env, input)
  if env.engine.schema and env.engine.schema.schema_id == "snow_chandao" then
    return rime_api.regex_match(input, "^[a-z;,./]+$")
  end
  return rime_api.regex_match(input, "^[a-z]+$")
end

---@param candidate Candidate
---@return boolean
local function is_fixed(candidate)
  local comment = candidate.comment or ""
  return candidate.type == "fixed"
      or comment:match("📌") ~= nil
      or comment:match("📍") ~= nil
end

---@class LearnedPriorityEnv: Env
---@field profile_remaining integer|nil
---@field memory Memory
---@field read_only_benchmark boolean
---@field cache table<string, UserPhraseWeight>
---@field connection Connection
---@field maximum_candidates integer
---@field minimum_input_length integer
---@field short_input_pattern string|nil

---@param candidates Candidate[]
---@param memory Memory
---@param cache table<string, UserPhraseWeight>
---@param expected_length integer
---@return Candidate[]
function filter.prioritize(candidates, memory, cache, expected_length)
  ---@type { candidate: Candidate, weight: number|nil }[]
  local learned = {}
  ---@type Candidate[]
  local ordinary = {}
  for _, candidate in ipairs(candidates) do
    if not is_fixed(candidate) then
      local weight = candidate_priority.user_phrase_weight(candidate, memory, cache)
      local is_learned = candidate_priority.consumes_input(candidate, expected_length)
          and (candidate_priority.is_user_phrase(candidate) or weight ~= nil)
      if is_learned then
        local position = #learned + 1
        if weight then
          for index, existing in ipairs(learned) do
            if existing.weight and weight > existing.weight then
              position = index
              break
            end
          end
        end
        table.insert(learned, position, { candidate = candidate, weight = weight })
      else
        table.insert(ordinary, candidate)
      end
    end
  end
  ---@type Candidate[]
  local ranked = {}
  for _, entry in ipairs(learned) do
    table.insert(ranked, entry.candidate)
  end
  for _, candidate in ipairs(ordinary) do
    table.insert(ranked, candidate)
  end
  ---@type Candidate[]
  local result = {}
  local ranked_index = 1
  for index, candidate in ipairs(candidates) do
    if is_fixed(candidate) then
      result[index] = candidate
    else
      result[index] = ranked[ranked_index]
      ranked_index = ranked_index + 1
    end
  end
  return result
end

---@param env LearnedPriorityEnv
local function initialize(env)
  env.profile_remaining = profile.enabled("SNOW_APPEND_PROFILE") and 12 or 0
  local config = env.engine.schema.config
  local name_space = config:get_string("learned_priority/memory_namespace") or "translator"
  env.memory = Memory(env.engine, env.engine.schema, name_space)
  env.read_only_benchmark = name_space == "shenyun"
      and config:get_bool("shenyun_sbs/benchmark_read_only") == true
      and config:get_bool("shenyun/enable_user_dict") == false
      and config:get_bool("shenyun/enable_schema_user_dict") == false
  env.cache = {}
  env.maximum_candidates = config:get_int("learned_priority/maximum_candidates") or 120
  env.minimum_input_length = config:get_int("learned_priority/minimum_input_length") or 4
  env.short_input_pattern = config:get_string("learned_priority/short_input_pattern")
  env.connection = env.engine.context.commit_notifier:connect(function(ctx)
    local input = snow.current(ctx)
    local segment = ctx.composition:toSegmentation():back()
    local candidate = ctx:get_selected_candidate()
    if env.memory.user_dict and not ctx:get_option("buffered")
        and input and (input:len() >= env.minimum_input_length
          or env.short_input_pattern and rime_api.regex_match(input, env.short_input_pattern)
          or candidate and candidate.type == "initial_pair")
        and valid_input(env, input)
        and segment and segment:has_tag("abc") and candidate
        and candidate_priority.consumes_input(candidate, input:len())
        and not candidate_priority.is_user_phrase(candidate) then
      -- Component.Translator 被 Lua 包装后，普通 phrase 不一定能触发子翻译器的
      -- Memory::OnCommit；显式补写 genuine Phrase，语义与原生 script_translator 一致。
      env.memory:start_session()
      env.memory:update_candidate(candidate, 1)
      env.memory:finish_session()
    end
    -- 本次提交可能刚写入一个新用户词；下一次查询必须重新判断。
    env.cache = {}
  end)
end

function filter.init(env)
  lifecycle.initialize(env, initialize, filter.fini)
end

---@param segment Segment
---@param env LearnedPriorityEnv
function filter.tags_match(segment, env)
  local context = env.engine.context
  -- 空白禁学习评测没有用户词可提升，省去整批预读。独立复查仍走原路径。
  if env.read_only_benchmark and not env.memory.user_dict
      and context:get_option("_snow_bench_sbs") then return false end
  local input = snow.current(context)
  return not context:get_option("buffered")
      and segment:has_tag("abc") and input ~= nil and (input:len() >= env.minimum_input_length
        or env.short_input_pattern ~= nil and rime_api.regex_match(input, env.short_input_pattern))
      and valid_input(env, input)
end

---@param translation Translation
---@param env LearnedPriorityEnv
function filter.func(translation, env)
  local profiling = (env.profile_remaining or 0) > 0
  if profiling then env.profile_remaining = env.profile_remaining - 1 end
  local input = snow.current(env.engine.context) or ""
  local iterator = translation:iter() --[[@as fun(translation: Translation): Candidate?]]
  while true do
    local profile_start = profiling and profile.start() or nil
    local buffered = {}
    while #buffered < env.maximum_candidates do
      local candidate = iterator(translation)
      if not candidate then break end
      table.insert(buffered, candidate)
    end
    if profiling then
      profile.finish(profile_start, "append_shi profile learned_priority count=%d upstream_cpu_ms=", #buffered)
    end
    if #buffered == 0 then break end
    for _, candidate in ipairs(filter.prioritize(buffered, env.memory, env.cache, input:len())) do
      yield(candidate)
    end
    if #buffered < env.maximum_candidates then break end
  end
end

---@param env LearnedPriorityEnv
function filter.fini(env)
  lifecycle.disconnect(env, "connection")
  lifecycle.disconnect(env, "memory")
  env.cache = nil
  collectgarbage()
end

return filter
