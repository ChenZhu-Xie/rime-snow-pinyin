-- 上屏历史翻译器与处理器 (History Translator & Processor)
-- 1. 记录上屏历史，过滤纯空白与纯标点，避免无意义提交污染历史，并支持超过 5 条（默认 20 条）的查询与多页翻页
-- 2. 在 i 历史列表激活时，支持通过 Ctrl+2/3/8/9/0 快速选定对应非首候选（避免占用 i+数字 的原有符号功能）

local snow = require "snow.extra_snow"

local processor, translator = {}, {}

-- 模块级共享历史记录，跨方案切换时保持连续性
local shared_history = {}

-- 常见 Unicode 标点所在区段。这里按码点判断，避免 Lua 的字节模式把
-- UTF-8 中文标点拆开后误判；未列入的字符（例如 emoji）仍可正常记录。
local punctuation_ranges = {
  { 0x0021, 0x002F }, -- ASCII 标点与符号
  { 0x003A, 0x0040 },
  { 0x005B, 0x0060 },
  { 0x007B, 0x007E },
  { 0x2000, 0x206F }, -- 通用标点
  { 0x2E00, 0x2E7F }, -- 补充标点
  { 0x3000, 0x303F }, -- CJK 符号和标点
  { 0xFE10, 0xFE1F }, -- 竖排标点
  { 0xFE30, 0xFE6F }, -- CJK 兼容形式、小写变体
  { 0xFF01, 0xFF0F }, -- 全角 ASCII 标点
  { 0xFF1A, 0xFF20 },
  { 0xFF3B, 0xFF40 },
  { 0xFF5B, 0xFF65 },
  { 0xFFE0, 0xFFE6 }, -- 全角货币及符号
}

local punctuation_codepoints = {
  [0x00A1] = true, -- ¡
  [0x00A7] = true, -- §
  [0x00AB] = true, -- «
  [0x00B6] = true, -- ¶
  [0x00B7] = true, -- ·
  [0x00BB] = true, -- »
  [0x00BF] = true, -- ¿
  [0x037E] = true, -- Greek question mark
  [0x0387] = true, -- Greek ano teleia
}

local whitespace_codepoints = {
  [0x0020] = true,
  [0x0085] = true,
  [0x00A0] = true,
  [0x1680] = true,
  [0x2028] = true,
  [0x2029] = true,
  [0x202F] = true,
  [0x205F] = true,
  [0x3000] = true,
}

---@param codepoint integer
---@return boolean
local function is_punctuation(codepoint)
  if punctuation_codepoints[codepoint] then
    return true
  end
  for _, range in ipairs(punctuation_ranges) do
    if codepoint >= range[1] and codepoint <= range[2] then
      return true
    end
  end
  return false
end

---@param codepoint integer
---@return boolean
local function is_whitespace(codepoint)
  return (codepoint >= 0x0009 and codepoint <= 0x000D)
      or (codepoint >= 0x2000 and codepoint <= 0x200A)
      or whitespace_codepoints[codepoint] == true
end

---@param text string
---@return boolean
local function has_history_content(text)
  -- 仅由空白、标点构成的提交不进入历史；含文字、数字或 emoji 的提交保留。
  local ok, has_content = pcall(function()
    for _, codepoint in utf8.codes(text) do
      if not is_whitespace(codepoint) and not is_punctuation(codepoint) then
        return true
      end
    end
    return false
  end)

  -- 对异常 UTF-8 保守处理，不因过滤器丢弃用户提交。
  return not ok or has_content
end

---@class HistoryEnv: Env
---@field connection Connection
---@field input_key string
---@field max_records integer
---@field size integer
---@field initial_quality number
---@field tag string

---@param env HistoryEnv
function processor.init(env)
  local config = env.engine.schema.config
  env.input_key = config:get_string("history/input") or "i"
  env.size = math.max(0, config:get_int("history/size") or 20)
end

-- 只有翻译器持有连接。仅挂载翻译器的简拼方案也能独立记录历史。
---@param env HistoryEnv
function translator.init(env)
  processor.init(env)
  local config = env.engine.schema.config
  env.tag = config:get_string("history/tag") or "history"
  -- 内存最大保留记录数，默认 100 条
  env.max_records = math.max(0, config:get_int("history/max_records") or 100)
  env.initial_quality = config:get_double("history/initial_quality") or 1000

  -- 监听上屏提交事件
  if not env.connection then
    env.connection = env.engine.context.commit_notifier:connect(function(ctx)
      local commit_text = ctx:get_commit_text()
      if not commit_text or commit_text == "" then
        return
      end

      -- 过滤查询引导键，以及仅由空白或标点构成的提交。
      if commit_text == env.input_key or not has_history_content(commit_text) then
        return
      end

      -- 如果已存在相同历史项，先移除旧位置（MRU: 最近使用的项置顶）
      for i, item in ipairs(shared_history) do
        if item == commit_text then
          table.remove(shared_history, i)
          break
        end
      end

      -- 插入最新记录到队列最前端
      table.insert(shared_history, 1, commit_text)

      -- 切到容量更小的方案后也要收回超额记录
      while #shared_history > env.max_records do
        table.remove(shared_history)
      end
    end)
  end
end

--- 作为翻译器：当匹配引导键或 tag 时生成历史候选词
---@param input string
---@param segment Segment
---@param env HistoryEnv
function translator.func(input, segment, env)
  -- 匹配 tag 或对应的引导键
  if env.size == 0 or (not segment:has_tag(env.tag) and input ~= env.input_key) then
    return
  end

  local count = 0
  for _, text in ipairs(shared_history) do
    count = count + 1
    local cand = Candidate(env.tag, segment.start, segment._end, text, "")
    -- 递减微小 quality 确保候选顺序严格按照时间倒序
    cand.quality = env.initial_quality - (count * 0.001)
    yield(cand)
    if count >= env.size then
      break
    end
  end
end

-- 候选下标从 0 开始，首选仍由空格选定。
local slots = { ["2"] = 1, ["3"] = 2, ["8"] = 3, ["9"] = 4, ["0"] = 5 }

--- 作为处理器：在历史面板激活时拦截 Ctrl+数字快捷键进行选词
---@param key KeyEvent
---@param env HistoryEnv
function processor.func(key, env)
  if key:release() or not key:ctrl() then return snow.kNoop end
  local context = env.engine.context
  -- 当且仅当有候选菜单且输入缓冲区为历史引导键时生效
  if context.input ~= env.input_key or not context:has_menu() then
    return snow.kNoop
  end

  -- 只匹配数字与小键盘数字，不能把 Ctrl+F2 等功能键当成 Ctrl+2。
  local char
  if key.keycode >= 0x30 and key.keycode <= 0x39 then
    char = string.char(key.keycode)
  else
    char = key:repr():match("^Control%+KP_([0-9])$")
  end

  local target_slot = slots[char]
  if target_slot then
    local segment = context.composition:toSegmentation():back()
    local size = env.engine.schema.config:get_int("menu/page_size") or 6
    if not segment or size <= target_slot then return snow.kNoop end
    target_slot = (segment.selected_index // size) * size + target_slot
    if env.size and target_slot >= env.size then return snow.kNoop end
    if context:select(target_slot) then
      return snow.kAccepted
    end
    -- 备选回退：通过 Candidate 直接上屏并清空上下文
    local seg = context.composition:back()
    if seg then
      local cand = seg:get_candidate_at(target_slot)
      if cand then
        snow.commit_text(env.engine, cand.text)
        context:clear()
        return snow.kAccepted
      end
    end
  end

  return snow.kNoop
end

---@param env HistoryEnv
function translator.fini(env)
  if env.connection then
    env.connection:disconnect()
    env.connection = nil
  end
end

return { processor = processor, translator = translator }
