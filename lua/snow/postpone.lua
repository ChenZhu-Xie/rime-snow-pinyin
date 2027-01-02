-- 后置过滤器
-- 本过滤器记录码长较短时已出现在首选的字词，当码长较长时将这些字词后置，以便提高编码的利用效率

local snow = require "snow.snow"
local short_character = require "snow.short_character"
local short_codes_store = require "snow.short_codes"
local shortcut_priority = require "snow.shortcut_priority"
local shortcut_order = require "snow.shortcut_order"

local filter = {}

---@class PostponeEnv: Env
---@field known_candidates table<string, number>
---@field disable string
---@field long_word_pattern string|nil
---@field shortcut_owners ShortcutOwners|nil
---@field hard_short_codes table<string, string>|nil
---@field short_state ShortCodesState|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string|nil
---@field is_21x21 boolean|nil
---@field is_21x26 boolean|nil
---@field base_shortcut_owners ShortcutOwners|nil
---@field resolved_version integer|nil
---@field postpone_sbb_in_standard boolean|nil
---@field keep_standard_pairs boolean|nil
---@field known_short_pairs table<string, boolean>|nil
---@field publish_known boolean|nil

---@param env PostponeEnv
function filter.init(env)
  env.known_candidates = {}
  env.disable = env.engine.schema.config:get_string("translator/disable_postpone_pattern") or ""
  local config = env.engine.schema.config
  local id = env.engine.schema.schema_id
  env.publish_known = id ~= "snow_qingyun" and id ~= "snow_yipin"
  if config:get_string("word_length/layout") == "21x21" then
    env.is_21x21 = true
    env.postpone_sbb_in_standard = config.get_bool
        and config:get_bool("translator/postpone_sbb_in_standard") or false
    if config.get_bool and config:get_bool("translator/enable_schema_user_dict") and snow.get_db then
      env.user_dict_name = config:get_string("translator/user_dict_name") or id
      env.user_dict = snow.get_db(env.user_dict_name)
    end
    env.hard_short_codes, _, env.short_state = short_character.load_codes(env)
    if (id == "snow_liandao" or id == "snow_liudao") or (id == "snow_landao" or id == "snow_zhudao") or (id == "snow_lanpin" or id == "snow_zhupin") then
      env.base_shortcut_owners = shortcut_priority.load(id)
      env.shortcut_owners = env.base_shortcut_owners
    end
  end
  if config:get_string("word_length/layout") == "21x26" then
    env.is_21x26 = true
    env.keep_standard_pairs = true
    env.known_short_pairs = {}
    env.postpone_sbb_in_standard = config.get_bool
        and config:get_bool("translator/postpone_sbb_in_standard") or false
    -- 与前后两次简码让位共用完整初始化，包含一简及其用户覆盖。
    shortcut_priority.init(env)
    local initials = config:get_string("speller/initials") or ""
    env.long_word_pattern = "^" .. ("[" .. initials .. "]"):rep(4) .. "[" .. initials:upper() .. "]+$"
  end
end

---@param segment Segment
---@param env PostponeEnv
function filter.tags_match(segment, env)
  local context = env.engine.context
  -- 在回补时不刷新
  if context.caret_pos ~= context.input:len() then
    return false
  end
  return context:get_option("popping") and segment:has_tag("abc")
end

---@param known_candidates table<string, number>
local function format_known_candidates(known_candidates)
  local parts = {}
  for k, v in pairs(known_candidates) do
    table.insert(parts, string.format("%s:%d", k, v))
  end
  return "{" .. table.concat(parts, ", ") .. "}"
end

---@param list Candidate[]
local function format_candidate_list(list)
  local result = {}
  for _, cand in ipairs(list) do
    table.insert(result, cand.text)
  end
  return table.concat(result, ", ")
end

-- 供单音节快捷上屏读取当前后置状态，不触发菜单重建。
local function publish(env)
  if env.publish_known == false then return end
  local context = env.engine.context
  if not context.set_property then return end
  local values = {}
  for word, length in pairs(env.known_candidates) do
    values[#values + 1] = tostring(length) .. "\t" .. word
  end
  table.sort(values)
  local value = table.concat(values, "\n")
  if context:get_property("snow_postpone_known") ~= value then
    context:set_property("snow_postpone_known", value)
  end
end

---@param candidate Candidate
---@param input string
---@param env PostponeEnv
local function record(candidate, input, env)
  if rime_api.regex_match(input, env.disable) then return end
  env.known_candidates[candidate.text] = #input
  if env.known_short_pairs then
    env.known_short_pairs[candidate.text] = candidate.type == "short_pair" or nil
  end
end

---@param postponed_candidates Candidate[]
---@param regular_candidates Candidate[]
---@param final_table Candidate[]
---@param input string
---@param env PostponeEnv
function filter.finalize(postponed_candidates, regular_candidates, final_table, input, env)
  -- 历史首选的重排也不能把声笔字或声辅辅简词重新推回禁用路径的首位；
  -- 先确定实际展示首选，再记录码长，避免下一次补辅沿用错误的首选历史。
  if env.is_21x21 then
    local state = short_codes_store.resolve(env)
    env.short_state = state
    if env.base_shortcut_owners then env.shortcut_owners = shortcut_priority.resolve(env, state.pair_overrides) end
    env.hard_short_codes = state.short_codes
  elseif env.is_21x26 and shortcut_priority.resolve then
    env.shortcut_owners = shortcut_priority.resolve(env)
  end
  ---@param candidate Candidate
  ---@return boolean
  local function needs_postponing(candidate)
    if env.hard_short_codes ~= nil and short_character.needs_postponing(
        candidate, input, env.engine.context, env.hard_short_codes, env.postpone_sbb_in_standard) then
      return true
    end
    if env.short_state and env.short_state.removed_default_sbb
        and env.short_state.removed_default_sbb[candidate.text] then
      return false
    end
    return shortcut_priority.needs_postponing(
      candidate, input, env.engine.context, env.shortcut_owners, env.postpone_sbb_in_standard)
  end
  -- 先从新候选中选出无需简码让位的首选，避免合并后又把旧首选抬回首位。
  if final_table[1].text == snow.placeholder then
    shortcut_order.protect(regular_candidates, needs_postponing, nil)
  end
  ---@type Candidate[]
  local merged_candidates = { regular_candidates[1] }
  table.sort(postponed_candidates, function(a, b)
    return env.known_candidates[a.text] > env.known_candidates[b.text]
  end)
  for i = 1, #postponed_candidates do
    table.insert(merged_candidates, postponed_candidates[i])
  end
  for i = 2, #regular_candidates do
    table.insert(merged_candidates, regular_candidates[i])
  end
  local merged_index = 1
  for i = 1, #final_table do
    if final_table[i].text == snow.placeholder and merged_index <= #merged_candidates then
      final_table[i] = merged_candidates[merged_index]
      merged_index = merged_index + 1
    end
  end
  shortcut_order.protect(final_table, needs_postponing, snow.placeholder)
  local first = final_table[1]
  record(first, input, env)
  publish(env)
  for _, candidate in ipairs(final_table) do
    if candidate.text ~= snow.placeholder then
      yield(candidate)
    end
  end
end

---@param translation Translation
---@param env PostponeEnv
function filter.func(translation, env)
  local context = env.engine.context
  -- 自适应「×是」试查继承当前后置记录，但不能让试查路线相互污染。
  if context:get_property("snow_append_query") == "1" then
    local known = {}
    for word, length in pairs(env.known_candidates) do known[word] = length end
    local short_pairs
    if env.known_short_pairs then
      short_pairs = {}
      for word, value in pairs(env.known_short_pairs) do short_pairs[word] = value end
    end
    env = setmetatable({ known_candidates = known, known_short_pairs = short_pairs }, { __index = env })
  end
  local segment = context.composition:toSegmentation():back()
  -- 取出输入中当前正在翻译的一部分
  local input = snow.current(context)
  if not input or not segment then
    for candidate in translation:iter() do
      yield(candidate)
    end
    return
  end
  local full_input = input
  local shape_input = context:get_property("shape_input")
  if shape_input then
    full_input = input .. shape_input
  end
  -- 删除与当前编码长度相等或者更长的已知候选，这些对当前输入无帮助
  for k, v in pairs(env.known_candidates) do
    if v >= full_input:len() then
      env.known_candidates[k] = nil
      if env.known_short_pairs then env.known_short_pairs[k] = nil end
    end
  end

  -- 显式长词的后续声母细化同一个词，不把四码补全后置；仍记录当前首选供后续补辅后置。
  if env.long_word_pattern ~= nil and full_input:match(env.long_word_pattern) ~= nil then
    local first = true
    local should_record = not rime_api.regex_match(full_input, env.disable)
    for candidate in translation:iter() do
      if first then
        if should_record then
          env.known_candidates[candidate.text] = full_input:len()
          if env.known_short_pairs then
            env.known_short_pairs[candidate.text] = candidate.type == "short_pair" or nil
          end
        end
        publish(env)
        first = false
      end
      yield(candidate)
    end
    return
  end

  -- 新一段输入的第一码还没有需要后置的旧首选，候选顺序不可能改变。
  -- 直接流式输出并记录首选，避免为了首屏无意义地预取 10 项。
  if next(env.known_candidates) == nil then
    local first = true
    local should_record = not rime_api.regex_match(full_input, env.disable)
    for candidate in translation:iter() do
      if first then
        if should_record then
          env.known_candidates[candidate.text] = full_input:len()
          if env.known_short_pairs then
            env.known_short_pairs[candidate.text] = candidate.type == "short_pair" or nil
          end
        end
        publish(env)
        first = false
      end
      yield(candidate)
    end
    return
  end

  -- 设当前编码长度为 n，则：
  -- 过滤开始前，known_candidates 包含 n-1 项，分别是 1 ~ n-1 长度时对应的首选
  -- 过滤结束后，known_candidates 包含 n 项，分别是 1 ~ n 长度时对应的首选

  -- 用于存放需要后置的候选
  ---@type Candidate[]
  local postponed_candidates = {}
  ---@type Candidate[]
  local regular_candidates = {}

  -- 过滤分为两个阶段：
  -- 1. 检视前 10 个候选，并将其分为两类：一是在之前的首选中出现的候选，二是没有出现过的候选。将其重排为以下的顺序：（1）没出现过的候选中的第一个；（2）出现过的候选按码长降序排列（例如，有几个候选分别在 2, 3, 5 码出现过，那么按照 5, 3, 2 的顺序输出）；（3）没出现过的候选中的剩余候选。
  -- 2. 第 10 个以后的候选原样输出
  -- 这个过滤器会位于固定过滤器之后，因此对于已经固定的候选则不会调整位置
  local seen_candidates = 0
  local max_candidates = 10
  local finalized = false
  ---@type Candidate[]
  local final_table = {}
  for i = 1, max_candidates do
    table.insert(final_table, Candidate("", segment.start, segment._end, snow.placeholder, ""))
  end
  for candidate in translation:iter() do
    local text = candidate.text
    if finalized then
      yield(candidate)
    elseif seen_candidates == max_candidates or (candidate._end - candidate._start) < input:len() then
      filter.finalize(postponed_candidates, regular_candidates, final_table, full_input, env)
      finalized = true
      yield(candidate)
    elseif candidate.comment:match("📌") or candidate.comment:match("📍") then -- 固定候选不调整位置
      final_table[seen_candidates + 1] = candidate
    elseif (env.known_candidates[text] or math.huge) < full_input:len()
        and not (env.keep_standard_pairs and env.known_short_pairs and env.known_short_pairs[text]
          and utf8.len(text) == 2 and candidate.type ~= "short_pair" and candidate.type ~= "initial_pair") then
      -- ABA 转入标准声韵二字词码时重新开始后置历史；标准码继续补辅仍自然后置。
      table.insert(postponed_candidates, candidate)
    else -- 否则暂存
      table.insert(regular_candidates, candidate)
    end
    seen_candidates = seen_candidates + 1
  end
  if not finalized then
    filter.finalize(postponed_candidates, regular_candidates, final_table, full_input, env)
  end
end

---@param env PostponeEnv
function filter.fini(env)
  if env.user_dict then
    env.user_dict = nil
    if snow.release_db then snow.release_db(env.user_dict_name) end
  end
end

return filter
