-- 原生词语查询复用
-- 声辅声及普通词路在代理码不变时复用惰性候选流，缓存按翻译器分别持有。

local query = {}
local row_limit = 8192
local profile_remaining = os.getenv("SNOW_APPEND_PROFILE") == "1" and 24 or 0

---@class SbsQueryEntry
---@field translation Translation|nil
---@field iterator fun(translation: Translation): Candidate?
---@field rows SbsQueryRow[]
---@field exhausted boolean
---@field reusable boolean
---@field views table<string, SbsQueryView>
---@field view_keys string[]
---@field scanned integer

---@class SbsQueryRow
---@field candidate Candidate
---@field comment? string
---@field preedit? string
---@field memo table

---@class SbsQueryView
---@field hints table<integer, string>
---@field rows SbsQueryRow[]
---@field scanned integer
---@field exhausted boolean
---@field reusable boolean

---@class SbsQueryCache
---@field entries table<string, SbsQueryEntry>
---@field keys string[]
---@field maximum_entries integer

---@param maximum_entries? integer
---@return SbsQueryCache
function query.new(maximum_entries)
  return { entries = {}, keys = {}, maximum_entries = maximum_entries or 2 }
end

---@param cache SbsQueryCache
function query.clear(cache)
  cache.entries = {}
  cache.keys = {}
end

---@param cache SbsQueryCache
---@param native Translator
---@param proxy string
---@param segment Segment
---@param prefix? string
---@param matches? fun(candidate: Candidate, memo: table): boolean, string?
---@return Translation?, (fun(translation: Translation): Candidate?, string?)?, (fun(candidate: Candidate): Candidate)?, (fun(): table)?
function query.open(cache, native, proxy, segment, prefix, matches)
  local key = tostring(segment.start) .. "\t" .. proxy
  local entry = cache.entries[key]
  local previous_view = entry and prefix and matches and entry.views[prefix]
  -- 原桶超过留存上限后，仍可重放完整保留的稀疏视图；新前缀则重新查询。
  local replay_view = previous_view and previous_view.reusable
  if not entry or not entry.reusable and not replay_view then
    if profile_remaining > 0 then
      io.stderr:write(string.format("word_query profile reopen proxy=%s prefix=%s retained=%d reusable=%s\n",
        proxy, prefix or "", entry and #entry.rows or 0, tostring(entry and entry.reusable)))
      profile_remaining = profile_remaining - 1
    end
    local translation = native:query(proxy, segment)
    if not translation then return nil end
    entry = { translation = translation, iterator = translation:iter(), rows = {},
      exhausted = false, reusable = true, views = {}, view_keys = {}, scanned = 0 }
    cache.entries[key] = entry
  end
  for index, value in ipairs(cache.keys) do
    if value == key then table.remove(cache.keys, index); break end
  end
  cache.keys[#cache.keys + 1] = key
  -- SBS 默认保留两个骨架，只读评测可调整；普通词最多同时命中 AUAU、AAAU 和 AAAA 三条代理。
  while #cache.keys > cache.maximum_entries do cache.entries[table.remove(cache.keys, 1)] = nil end
  local current = entry
  local view
  if prefix and matches then
    view = current.views[prefix]
    if not view then
      view = { rows = {}, hints = {}, scanned = 0, exhausted = false, reusable = true }
      current.views[prefix] = view
    end
    for position, value in ipairs(current.view_keys) do
      if value == prefix then table.remove(current.view_keys, position); break end
    end
    current.view_keys[#current.view_keys + 1] = prefix
    while #current.view_keys > 16 do current.views[table.remove(current.view_keys, 1)] = nil end
  end
  local index = 0
  ---@type SbsQueryRow|nil
  local pending
  local function read_row(position)
    local row = current.rows[position]
    if not row then
      -- 中间短前缀可先重放原始留存区。继续翻页进入缺口时，重开并走到实际游标，
      -- 不能从另一个前缀已经走远的原生迭代器取下一项，造成候选跳失。
      if position <= current.scanned then
        local translation = native:query(proxy, segment)
        if not translation then return nil end
        current.translation, current.iterator = translation, translation:iter()
        current.scanned, current.exhausted = 0, false
      end
      if current.exhausted or not current.translation then return nil end
      local candidate
      repeat
        candidate = current.iterator(current.translation)
        if not candidate then current.exhausted = true; return nil end
        current.scanned = current.scanned + 1
      until current.scanned == position
      row = { candidate = candidate, memo = {} }
      -- 极大词桶只停止原始留存，不截断候选；稀疏视图按命中数量另行有界保存。
      if position <= row_limit then
        current.rows[position] = row
      else
        current.reusable = false
      end
    end
    return row
  end
  local function next_candidate()
    index = index + 1
    local row, hint
    if view and matches then
      row, hint = view.rows[index], view.hints[index]
      while not row do
        if view.exhausted then return nil end
        view.scanned = view.scanned + 1
        local raw = read_row(view.scanned)
        if not raw then view.exhausted = true; return nil end
        local accepted, auxiliary = matches(raw.candidate, raw.memo)
        if accepted then
          hint = auxiliary
          row = raw
          if #view.rows < row_limit then
            -- 同一原生候选在不同辅码前缀下的下一键提示不同。
            view.rows[index], view.hints[index] = row, hint
          else
            view.reusable = false
          end
        end
      end
    else
      row = read_row(index)
      if not row then return nil end
    end
    pending = row
    return row.candidate, hint
  end
  local function metadata()
    return pending and pending.memo or {}
  end
  local function copy_candidate(candidate)
    -- 只给真正通过辅码筛选的候选创建 Shadow，拒绝项直接跳过。
    -- comment/preedit 的 Lua setter 会落到 genuine，复用前恢复原生展示字段。
    if pending and pending.candidate == candidate then
      -- 首次输出前才读取原生字段，跳过未入选的整桶候选。
      if pending.preedit == nil then
        pending.comment, pending.preedit = candidate.comment, candidate.preedit
      else
        candidate.comment = pending.comment
        candidate.preedit = pending.preedit
      end
    end
    return ShadowCandidate(candidate, candidate.type)
  end
  return current.translation, next_candidate, copy_candidate, metadata
end

return query
