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
---@field mapping_path string|nil
---@field schema_id string
---@field page_size integer

local filter = {}

-- 莲道跨读音重复首选。仅让已有同长或更短规范入口的单字在该分支退一档，
-- 仍排在无拆分候选前。五键让位需延续到六码，避免末辅再次抢回首位。
local liandao_alternate = {
  -- 三级补位后，原三级首选在补下一辅时不再自动后置，保留原来的后续首选。
  gnvv = "干", gnvvi = "干", -- gr
  lhiv = "俩", -- ls
  kwuv = "重", -- ps
  tkia = "囤", tkiau = "囤", tkiauv = "囤", -- dpi
  lkuau = "馏", lkuaua = "馏", -- lpua
  fjiivi = "芾", -- fqi
  qxiaia = "岨", -- jxiaia
  lkioao = "令", -- lpio
}

-- 仅审阅过的重复首选让位，保留本字的其他规范入口。
local duplicates = {
  snow_liandao = liandao_alternate,
  snow_landao = { dduu = "得" },
  snow_jiandao = { qhi = "摘" },
  snow_hedao = { dhuu = "得", hre = "还", qnu = "长" },
  -- 杆已有 guee，gmeee 让给耕，补至 gmeeee 时再让出玕。
  snow_huandao = { hue = "还", dme = "地", ddi = "当", hsa = "好", gmeee = "杆" },
}

-- 三套拼系中，这些部件的完整笔画恰与常用字的短前缀相同。
-- 仅在列出的调笔码让位，独立笔画反查、其他读音和用户词不参与。
local stroke_targets = { ["龴"] = "以", ["丶"] = "主", ["乀"] = "福", ["乚"] = "引", ["乁"] = "宜" }
local stroke_symbols = {
  snow_zhupin = { yfuao = "龴", khuo = "丶", fhvo = "乀", ybua = "乚", yfvo = "乁" },
  snow_lanpin = { yfuao = "龴", khuo = "丶", fhvo = "乀", ybua = "乚", yfvo = "乁" },
  snow_sanpin = { ykuao = "龴", qjuo = "丶", fjvo = "乀", ybua = "乚", ykvo = "乁" },
  snow_hepin = { wiuao = "龴", quuo = "丶", fueo = "乀", wfua = "乚", wieo = "乁" },
}

---@param env SingleAuxiliaryPriorityEnv
function filter.init(env)
  local config = env.engine.schema.config
  env.schema_id = env.engine.schema.schema_id
  env.layout = config:get_string("word_length/layout") or ""
  env.page_size = config:get_int("menu/page_size") or 6
  env.shape_mode = (env.schema_id == "snow_landao" or env.schema_id == "snow_zhudao") or env.schema_id == "snow_jiandao"
      or (env.schema_id == "snow_liandao" or env.schema_id == "snow_liudao") or env.schema_id == "snow_hedao" or (env.schema_id == "snow_huandao" or env.schema_id == "snow_chandao")
  if env.shape_mode then
    env.elements = ReverseLookup(config:get_string("translator/shape_elements") or "snow_landao_chaifen")
    env.mapping_path = rime_api.get_user_data_dir() .. "/lua/snow/"
      .. (config:get_string("translator/shape_mapping") or "radical_jiandao.txt")
    env.mapping = snow.acquire_tsv and snow.acquire_tsv(env.mapping_path) or snow.table_from_tsv(env.mapping_path)
  else
    bihua.load_strokes(env)
    if env.schema_id == "snow_sipin" or (env.schema_id == "snow_lanpin" or env.schema_id == "snow_zhupin") or env.schema_id == "snow_sanpin" then
      env.elements = ReverseLookup(config:get_string("translator/shape_elements") or "snow_bushou")
      env.mapping_path = rime_api.get_user_data_dir() .. "/lua/snow/"
        .. (config:get_string("translator/shape_mapping") or "radical_sipin.txt")
      env.mapping = snow.acquire_tsv and snow.acquire_tsv(env.mapping_path) or snow.table_from_tsv(env.mapping_path)
    end
  end
end

-- 只比较当前已经通过过滤的单字；固顶与词语不参与重排。
-- 无形码/笔画记录的单字即便已进入共享用户词典（user_phrase），补辅时仍须排在有真实记录的匹配字之后。
---@param candidate Candidate
---@param suffix string
---@param env SingleAuxiliaryPriorityEnv
---@param radical_aux? boolean
---@return integer
function filter.rank(candidate, suffix, env, radical_aux)
  if utf8.len(candidate.text) ~= 1
      or (candidate.comment or ""):find("📌", 1, true)
      or (candidate.comment or ""):find("📍", 1, true) then return 0 end
  if env.shape_mode or radical_aux then
    local elements = env.elements:lookup(candidate.text)
    local code = ""
    for _, point in utf8.codes(elements) do code = code .. (env.mapping[utf8.char(point)] or "") end
    if code == "" then return 2 end
    -- 已经通过 shape_filter/shenyun 的真实匹配，不在这里改变形码内部次序（含学习词原有优先）。
    return 0
  end
  local strokes, known = bihua.codes(candidate.text, env)
  if not known then return 2 end
  if candidate.type == "user_phrase" then return 0 end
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

---@param pending table[]
local function flush_pending(pending)
  if #pending == 0 then return end
  table.sort(pending, function(a, b) return a.rank < b.rank or a.rank == b.rank and a.order < b.order end)
  for _, row in ipairs(pending) do yield(row.candidate) end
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
  local active = radical_aux or layout and input:match("^[a-z;/][a-z;,./][" .. keys .. "]+$")
      and context:get_property("shape_status") ~= "initial_pair"
      and (env.shape_mode or #suffix > 1)
  if not active then
    for candidate in translation:iter() do yield(candidate) end
    return
  end
  local liandao = env.schema_id == "snow_liandao" and not radical_aux
  local reviewed = not radical_aux and duplicates[env.schema_id]
  local alternate = reviewed and reviewed[input]
  local symbols = not radical_aux and stroke_symbols[env.schema_id]
  local symbol = symbols and symbols[input]
  -- 飗、鹠同音同形同权，两个内核原始次序相反。五码先飗，六码由首选后置让出鹠。
  local tie = liandao and input == "lkuau"
  local pending = {}
  local emitted = false
  local matched_count = 0
  local page_slots = env.page_size or 6
  local max_candidates = env.shape_mode and 100 or 10
  -- 莲道四辅已到单字末码；少量真实匹配可能被一百项未知部件候选挡住。
  -- 只在此处多查至 128 项，短辅及其他方案保持原预算。
  if (env.schema_id == "snow_liandao" or env.schema_id == "snow_liudao") and #shape_input == 4 then
    max_candidates = 128
  end
  for candidate in translation:iter() do
    local is_pinned = (candidate.comment or ""):find("📌", 1, true) ~= nil
        or (candidate.comment or ""):find("📍", 1, true) ~= nil
    if emitted then
      yield(candidate)
    elseif is_pinned and #pending == 0 then
      -- 固顶槽保持绝对位置，但不中止其后首屏单字的补辅排序。
      yield(candidate)
      page_slots = page_slots - 1
      if page_slots <= 0 then
        emitted = true
      end
    elseif utf8.len(candidate.text) ~= 1 or is_pinned then
      -- 不跨过固顶槽或词语移动单字，保持它们的绝对位置。
      flush_pending(pending)
      pending = {}
      yield(candidate)
      emitted = true
    else
      local rank = filter.rank(candidate, suffix, env, radical_aux)
      if symbol and candidate.type == "phrase" then
        if rank == 0 and symbol == candidate.text then
          rank = 0.5
        elseif rank == 1 and stroke_targets[symbol] == candidate.text then
          rank = 0
        end
      elseif rank == 0 and (alternate or tie) and candidate.type == "phrase" then
        if alternate == candidate.text then
          rank = 1
        elseif tie and candidate.text == "鹠" then
          rank = 0.5
        end
      end
      if rank == 0 and #pending == 0 then
        -- 尚未遇到待降权候选，直接流式输出并扣减首屏余量，避免无谓缓冲与排序。
        yield(candidate)
        page_slots = page_slots - 1
        if page_slots <= 0 then
          emitted = true
        end
      else
        pending[#pending + 1] = { candidate = candidate, rank = rank, order = #pending + 1 }
        if rank == 0 then matched_count = matched_count + 1 end
        -- 凑足首屏真实匹配或达到扫描上限后输出；首屏全为真实匹配时不额外预取后续候选。
        if matched_count >= page_slots or #pending >= max_candidates then
          flush_pending(pending)
          pending = {}
          emitted = true
        end
      end
    end
  end
  flush_pending(pending)
end

---@param env SingleAuxiliaryPriorityEnv
function filter.fini(env)
  env.elements = nil
  env.mapping = nil
  if snow.release_tsv then snow.release_tsv(env.mapping_path) end
  env.mapping_path = nil
  bihua.release_strokes(env)
end

return filter
