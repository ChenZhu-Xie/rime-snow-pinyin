-- 单字补辅排序过滤器
-- 完整辅码优先于前缀补全，有辅码记录的匹配优先于无记录放行；不删除候选。

local snow = require "snow.snow"
local bihua = require "snow.bihua"
local semantics = require "snow.auxiliary_semantics"

---@class SingleAuxiliaryPriorityEnv: BihuaEnv
---@field layout string
---@field shape_mode boolean
---@field elements ReverseLookup|nil
---@field mapping table<string, string>
---@field schema_id string

local filter = {}

---@param env SingleAuxiliaryPriorityEnv
function filter.init(env)
  local config = env.engine.schema.config
  env.schema_id = env.engine.schema.schema_id
  env.layout = config:get_string("word_length/layout") or ""
  env.shape_mode = env.schema_id == "snow_landao" or env.schema_id == "snow_jiandao"
      or env.schema_id == "snow_liandao" or env.schema_id == "snow_hedao" or env.schema_id == "snow_huandao"
  if env.shape_mode then
    env.elements = ReverseLookup(config:get_string("translator/shape_elements") or "snow_landao_chaifen")
    env.mapping = snow.table_from_tsv(rime_api.get_user_data_dir() .. "/lua/snow/"
      .. (config:get_string("translator/shape_mapping") or "radical_jiandao.txt"))
  else
    bihua.load_strokes(env)
    if env.schema_id == "snow_sipin" or env.schema_id == "snow_lanpin" or env.schema_id == "snow_sanpin" then
      env.elements = ReverseLookup(config:get_string("translator/shape_elements") or "snow_bushou")
      env.mapping = snow.table_from_tsv(rime_api.get_user_data_dir() .. "/lua/snow/"
        .. (config:get_string("translator/shape_mapping") or "radical_sipin.txt"))
    end
  end
end

-- 只比较当前已经通过过滤的单字；固顶、学习词及词语不参与重排。
---@param candidate Candidate
---@param suffix string
---@param env SingleAuxiliaryPriorityEnv
---@param radical_aux? boolean
---@return integer
function filter.rank(candidate, suffix, env, radical_aux)
  if utf8.len(candidate.text) ~= 1 or candidate.type == "user_phrase"
      or (candidate.comment or ""):find("📌", 1, true)
      or (candidate.comment or ""):find("📍", 1, true) then return 0 end
  if env.shape_mode or radical_aux then
    local elements = env.elements:lookup(candidate.text)
    local code = ""
    for _, point in utf8.codes(elements) do code = code .. (env.mapping[utf8.char(point)] or "") end
    if code == "" then return 2 end
    -- 已经通过 shape_filter/shenyun 的真实匹配，不在这里改变形码内部次序。
    return 0
  end
  local strokes, known = bihua.codes(candidate.text, env)
  if not known then return 2 end
  local keys = semantics[env.layout].stroke_keys_by_stroke
  for _, stroke in ipairs(strokes) do
    local code = stroke:gsub("[1-5]", function(digit) return keys:sub(tonumber(digit), tonumber(digit)) end)
    if code == suffix:sub(2) then return 0 end
  end
  return 1
end

---@param segment Segment
---@param env SingleAuxiliaryPriorityEnv
function filter.tags_match(segment, env)
  return (semantics[env.layout] ~= nil or env.schema_id == "snow_sipin") and segment:has_tag("abc")
end

---@param translation Translation
---@param env SingleAuxiliaryPriorityEnv
function filter.func(translation, env)
  local context = env.engine.context
  local shape_input = context:get_property("shape_input") or ""
  local input = (snow.current(context) or "") .. shape_input
  local layout = semantics[env.layout]
  local keys = layout and layout.shape_keys_by_meaning or ""
  local suffix = input:sub(3)
  local radical_aux = shape_input:match("^1.+$") ~= nil and env.elements ~= nil
  local active = radical_aux or layout and input:match("^[a-z][a-z][" .. keys .. "]+$")
      and context:get_property("shape_status") ~= "initial_pair"
      and (env.shape_mode or #suffix > 1)
  if not active then
    for candidate in translation:iter() do yield(candidate) end
    return
  end
  local pending = {}
  local emitted = false
  local max_candidates = env.shape_mode and 100 or 10
  -- 莲道四辅已到单字末码；少量真实匹配可能被一百项未知部件候选挡住。
  -- 只在此处多查至 128 项，短辅及其他方案保持原预算。
  if env.schema_id == "snow_liandao" and #shape_input == 4 then
    max_candidates = 128
  end
  for candidate in translation:iter() do
    if emitted then
      yield(candidate)
    elseif utf8.len(candidate.text) ~= 1 or candidate.type == "user_phrase"
        or (candidate.comment or ""):find("📌", 1, true)
        or (candidate.comment or ""):find("📍", 1, true) then
      -- 不跨过固定槽、学习词或词语移动单字，保持它们的绝对位置。
      for _, row in ipairs(pending) do yield(row.candidate) end
      pending = {}
      yield(candidate)
      emitted = true
    else
      pending[#pending + 1] = { candidate = candidate, rank = filter.rank(candidate, suffix, env, radical_aux), order = #pending + 1 }
      -- 有界预取，避免罕见字触发无限扫描。只改变首个优先候选之前的排序。
      if pending[#pending].rank == 0 or #pending >= max_candidates then
        table.sort(pending, function(a, b) return a.rank < b.rank or a.rank == b.rank and a.order < b.order end)
        for _, row in ipairs(pending) do yield(row.candidate) end
        pending = {}
        emitted = true
      end
    end
  end
  table.sort(pending, function(a, b) return a.rank < b.rank or a.rank == b.rank and a.order < b.order end)
  for _, row in ipairs(pending) do yield(row.candidate) end
end

---@param env SingleAuxiliaryPriorityEnv
function filter.fini(env)
  env.elements = nil
  env.mapping = nil
  bihua.release_strokes(env)
end

return filter
