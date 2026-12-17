-- 用户词典处理器
-- 本处理器可帮助用户便捷地更改方案码用户词典
-- 在编写过程中主要参考了露台和魔然的相关实现

local snow = require "snow.snow"
local short_codes = require "snow.short_codes"
local fixed_portable = require "snow.fixed_portable"

local processor = {}

---@class UserDictEnv: Env
---@field dict table<string, string|string[]>
---@field dict_path string|nil
---@field user_dict LevelDb|nil
---@field user_dict_name string
---@field is_21x21 boolean
---@field is_21x26 boolean
---@field add_word string
---@field add_input string
---@field add_index integer
---@field connection Connection
---@field unhandled_connection Connection
---@field property_connection Connection
---@field option_connection Connection|nil
---@field running_portable_action boolean
---@field fix_key KeyEvent
---@field add_key KeyEvent
---@field up_key KeyEvent
---@field down_key KeyEvent
---@field reset_key KeyEvent
---@field export_fixed_key KeyEvent|nil
---@field import_fixed_key KeyEvent|nil

---@param env UserDictEnv
function processor.init(env)
  local config = env.engine.schema.config
  env.dict_path = snow.get_dictionary_path(env)
  env.dict = snow.acquire_tsv and snow.acquire_tsv(env.dict_path) or snow.read_dictionary(env.dict_path)
  local layout = config:get_string("word_length/layout")
  env.is_21x21 = layout == "21x21"
  env.is_21x26 = layout == "21x26"
  if config:get_bool("translator/enable_schema_user_dict") then
    -- 记下方案名，fini 时 engine.schema 已是新方案，见 snow.get_db 的注释
    env.user_dict_name = config:get_string("translator/user_dict_name") or env.engine.schema.schema_id
    env.user_dict = snow.get_db(env.user_dict_name)
  end
  env.add_word = ""
  env.add_input = ""
  env.add_index = 0
  env.fix_key = KeyEvent("Control+slash")
  env.add_key = KeyEvent("Control+period")
  env.up_key = KeyEvent("Control+bracketleft")
  env.down_key = KeyEvent("Control+bracketright")
  env.reset_key = KeyEvent("Control+backslash")
  -- 导出／导入默认由方案选项（fixed_export / fixed_import）触发；仅当用户在 custom.yaml 显式配置时才绑定快捷键。
  env.export_fixed_key = nil
  env.import_fixed_key = nil
  env.running_portable_action = false
  for _, field in ipairs({
    "fix_key",
    "add_key",
    "up_key",
    "down_key",
    "reset_key",
    "export_fixed_key",
    "import_fixed_key",
  }) do
    local repr = config:get_string("translator/" .. field)
    if repr and repr ~= "" then
      ---@diagnostic disable-next-line: no-unknown
      env[field] = KeyEvent(repr)
    end
  end
  if env.engine.context.option_update_notifier then
    env.option_connection = env.engine.context.option_update_notifier:connect(function(ctx, name)
      if env.running_portable_action or not env.user_dict then return end
      if name == "fixed_export" and ctx:get_option("fixed_export") then
        env.running_portable_action = true
        local _, msg = fixed_portable.export_file(env)
        snow.errorf("%s", msg)
        if ctx.set_property then ctx:set_property("snow_fixed_portable_status", msg) end
        ctx:set_option("fixed_export", false)
        env.running_portable_action = false
      elseif name == "fixed_import" and ctx:get_option("fixed_import") then
        env.running_portable_action = true
        local merge_mode = ctx:get_option("fixed_import_merge") == true
        local ok, msg = fixed_portable.import_file(env, merge_mode)
        snow.errorf("%s", msg)
        if ctx.set_property then ctx:set_property("snow_fixed_portable_status", msg) end
        ctx:set_option("fixed_import", false)
        if ok and ctx.input and ctx.input ~= "" then
          ctx:refresh_non_confirmed_composition()
        end
        env.running_portable_action = false
      end
    end)
  end
  env.connection = env.engine.context.commit_notifier:connect(function(ctx)
    if env.add_input:len() > 0 then
      local text = ctx:get_commit_text()
      if text and text ~= "" then
        env.add_word = env.add_word .. text
        snow.errorf("正在添加新词：%s", env.add_word)
      end
    end
  end)
  -- 直接上屏不经过 commit_notifier；按实际发出的文字和顺序收集，略码的统计合并量不适用于加词
  env.property_connection = env.engine.context.property_update_notifier:connect(function(ctx, name)
    if name == "direct_commit_text" and env.add_input:len() > 0 then
      env.add_word = env.add_word .. ctx:get_property(name)
    end
  end)
  -- 西文模式下的字母、无编码时的数字等按键不经 Rime 上屏，而是放行给应用自己插入，
  -- commit_notifier 收不到；engine 对所有放行的按键都会触发 unhandled_key_notifier，在这里补记
  env.unhandled_connection = env.engine.context.unhandled_key_notifier:connect(function(_, key_event)
    if env.add_input:len() == 0 then
      return
    end
    if key_event:release() or key_event:ctrl() or key_event:alt() or key_event:super() then
      return
    end
    local keycode = key_event.keycode
    if keycode >= 0x20 and keycode < 0x7f then
      env.add_word = env.add_word .. string.char(keycode)
    elseif keycode == snow.kEscape then
      -- 西文模式下 Escape 被 ascii_composer 直接放行，到不了 func，只能在这里取消
      processor.cancel_add(env)
      return
    elseif keycode == snow.kBackSpace then
      -- 应用删掉了一个字符，这里也删掉最后一个字符
      local offset = utf8.offset(env.add_word, -1)
      if offset then
        env.add_word = env.add_word:sub(1, offset - 1)
      end
    else
      return
    end
    snow.errorf("正在添加新词：%s", env.add_word)
  end)
end

---@param env UserDictEnv
function processor.cancel_add(env)
  env.add_input = ""
  snow.errorf("取消添加新词")
  env.engine.context:set_option("add", false)
end

---@param candidate Candidate
function processor.is_fixed(candidate)
  local comment = candidate.comment
  if comment:match(snow.fixed_symbol) or comment:match(snow.fixed_notfound_symbol) then
    return true
  end
  return false
end

---@param input string
---@param index integer
---@param new_index integer
---@param env UserDictEnv
function processor.check_move(input, index, new_index, env)
  local segment = env.engine.context.composition:toSegmentation():back()
  if not segment then
    return
  end
  local candidate = segment:get_candidate_at(index - 1)
  if candidate and processor.is_fixed(candidate) then
    local epoch = snow.epoch()
    local word = candidate.text
    local key = snow.key(input, word)
    local value = snow.format(snow.encode(epoch, new_index))
    env.user_dict:update(key, value)
    snow.errorf("时间戳 %d：「%s」在 %s 候选 %d → %d", epoch, word, input, index, new_index)
  end
end

--- 释放一个简码独占槽（取消其固顶，不硬写替补词，让自然候选自动顶出首位）。
---@param code string
---@param env UserDictEnv
---@param epoch number
function processor.release_exclusive_slot(code, env, epoch)
  ---@type table<string, boolean>
  local defaults = {}
  local entries = env.dict and env.dict[code]
  if type(entries) == "string" then
    for entry in entries:gmatch("[^%s]+") do
      defaults[entry] = true
    end
  elseif type(entries) == "table" then
    for _, entry in ipairs(entries) do
      defaults[entry] = true
    end
  end
  ---@type { key: string, word: string }[]
  local existing = {}
  local da = env.user_dict:query(code .. snow.separator)
  if da then
    for k in da:iter() do
      local existing_word = k:match("\t(.+)$")
      if existing_word then
        existing[#existing + 1] = { key = k, word = existing_word }
      end
    end
    ---@diagnostic disable-next-line: cast-local-type
    da = nil
  end
  local disable_value = snow.format(snow.encode(epoch, snow.DISABLE_INDEX))
  local mask_value = snow.format(snow.encode(epoch, 0))
  for default_word in pairs(defaults) do
    env.user_dict:update(snow.key(code, default_word), mask_value)
  end
  for _, item in ipairs(existing) do
    if not defaults[item.word] then
      env.user_dict:update(item.key, disable_value)
    end
  end
  snow.errorf("时间戳 %d：自动释放旧简码槽 %s", epoch, code)
end

---@param input string
---@param word string
---@param env UserDictEnv
---@param epoch number
function processor.replace_exclusive_slot(input, word, env, epoch)
  -- 双向自动释放：若该词当前仍占据同家族另一个简码独占槽（21×21 SB↔SBB 或 21×26 SS↔SSB），
  -- 自动释放旧槽为自然首选，保持全局唯一归属、不猜写替补固顶词。
  local old_slots = short_codes.find_exclusive_owners(env, word, input)
  for _, old_code in ipairs(old_slots) do
    processor.release_exclusive_slot(old_code, env, epoch)
  end

  ---@type table<string, boolean>
  local defaults = {}
  ---@type string|nil
  local default_first = nil
  local entries = env.dict and env.dict[input]
  if type(entries) == "string" then
    for entry in entries:gmatch("[^%s]+") do
      if not default_first then default_first = entry end
      defaults[entry] = true
    end
  elseif type(entries) == "table" then
    for _, entry in ipairs(entries) do
      if not default_first then default_first = entry end
      defaults[entry] = true
    end
  end
  ---@type { key: string, word: string }[]
  local existing = {}
  local da = env.user_dict:query(input .. snow.separator)
  if da then
    for k in da:iter() do
      local existing_word = k:match("\t(.+)$")
      if existing_word then
        existing[#existing + 1] = { key = k, word = existing_word }
      end
    end
    ---@diagnostic disable-next-line: cast-local-type
    da = nil
  end
  local disable_value = snow.format(snow.encode(epoch, snow.DISABLE_INDEX))
  if word == default_first then
    -- 固顶回默认首位时清空该槽用户覆盖，保持完全幂等。
    for _, item in ipairs(existing) do
      env.user_dict:update(item.key, disable_value)
    end
    snow.errorf("时间戳 %d：「%s」恢复 %s 默认首位", epoch, word, input)
    return
  end
  local mask_value = snow.format(snow.encode(epoch, 0))
  for default_word in pairs(defaults) do
    if default_word ~= word then
      env.user_dict:update(snow.key(input, default_word), mask_value)
    end
  end
  for _, item in ipairs(existing) do
    if item.word ~= word and not defaults[item.word] then
      env.user_dict:update(item.key, disable_value)
    end
  end
  env.user_dict:update(snow.key(input, word), snow.format(snow.encode(epoch, 1)))
  snow.errorf("时间戳 %d：「%s」独占替换 %s 首位", epoch, word, input)
end

---@param context Context
---@param index integer
function processor.refresh_recover(context, index)
  context:refresh_non_confirmed_composition()
  local segment = context.composition:toSegmentation():back()
  if segment then
    segment.selected_index = index - 1
  end
end

---@param env UserDictEnv
function processor.get_first_available_index(env)
  local segment = env.engine.context.composition:toSegmentation():back()
  if not segment then
    return nil
  end
  for index = 1, snow.MAX_INDEX do
    local candidate = segment:get_candidate_at(index - 1)
    if not candidate then
      return index
    end
    if not processor.is_fixed(candidate) then
      return index
    end
  end
  return nil
end

---@param key_event KeyEvent
---@param env UserDictEnv
function processor.func(key_event, env)
  local context = env.engine.context
  local config = env.engine.schema.config
  if not config:get_bool("translator/enable_schema_user_dict") then
    return snow.kNoop
  end
  -- 用户词典没能打开，所有读写都无从进行
  if not env.user_dict then
    return snow.kNoop
  end

  if env.add_input:len() > 0 then
    if key_event:eq(env.add_key) then
      -- 去掉首尾空白：上屏后多按的空格会被应用插入，也就被一并记了下来
      local word = env.add_word:match("^%s*(.-)%s*$")
      if word == "" then
        processor.cancel_add(env)
        return snow.kAccepted
      end
      local key = snow.key(env.add_input, word)
      local epoch = snow.epoch()
      local value = snow.format(snow.encode(epoch, env.add_index))
      env.user_dict:update(key, value)
      short_codes.invalidate(env.user_dict_name)
      fixed_portable.sync_mirror(env)
      snow.errorf("时间戳 %d：添加新词「%s」到 %s 候选 %d", epoch, word, env.add_input, env.add_index)
      env.add_input = ""
      context:set_option("add", false)
      return snow.kAccepted
    elseif key_event.keycode == snow.kEscape then
      processor.cancel_add(env)
      return snow.kAccepted
    end
    return snow.kNoop -- 正在添加新词，忽略其他按键
  end

  if not key_event:release() and not context:get_option("ascii_mode") then
    if env.export_fixed_key and key_event:eq(env.export_fixed_key) then
      local _, msg = fixed_portable.export_file(env)
      snow.errorf("%s", msg)
      if context.set_property then
        context:set_property("snow_fixed_portable_status", msg)
      end
      return snow.kAccepted
    elseif env.import_fixed_key and key_event:eq(env.import_fixed_key) then
      local merge_mode = context:get_option("fixed_import_merge") == true
      local ok, msg = fixed_portable.import_file(env, merge_mode)
      snow.errorf("%s", msg)
      if context.set_property then
        context:set_property("snow_fixed_portable_status", msg)
      end
      if ok and context.input and context.input ~= "" then
        context:refresh_non_confirmed_composition()
      end
      return snow.kAccepted
    end
  end
  -- 前摇过长
  local segment = context.composition:toSegmentation():back()
  local input = snow.current(context)
  if not segment or not input then
    return snow.kNoop
  end
  local shape_input = context:get_property("shape_input")
  if shape_input then
    input = input .. shape_input
  end
  local candidate = context:get_selected_candidate()
  local index = segment.selected_index + 1
  if not candidate then
    return snow.kNoop
  end
  local word = candidate.text
  local key = snow.key(input, word)
  local epoch = snow.epoch()

  if key_event:eq(env.fix_key) then -- 固定/取消固定
    local exclusive = (env.is_21x21 and short_codes.is_exclusive_slot(input))
        or (env.is_21x26 and short_codes.is_21x26_ss_ssb_slot(env, input, candidate))
    if exclusive and not processor.is_fixed(candidate) then
      processor.replace_exclusive_slot(input, word, env, epoch)
      short_codes.invalidate(env.user_dict_name)
      fixed_portable.sync_mirror(env)
      processor.refresh_recover(context, 1)
      return snow.kAccepted
    end
    if index > snow.MAX_INDEX then
      snow.errorf("无法固定：%s 候选 %d 超过上限 %d", input, index, snow.MAX_INDEX)
      return snow.kAccepted
    end
    local value = snow.format(snow.encode(epoch, index))
    if processor.is_fixed(candidate) then
      local found = false
      local entries = env.dict and env.dict[input]
      if type(entries) == "string" then
        for entry in entries:gmatch("[^%s]+") do
          if entry == word then
            found = true
            break
          end
        end
      elseif type(entries) == "table" then
        for _, entry in ipairs(entries) do
          if entry == word then
            found = true
            break
          end
        end
      end
      local special_index = found and 0 or snow.DISABLE_INDEX
      value = snow.format(snow.encode(epoch, special_index))
      snow.errorf("时间戳 %d：「%s」取消 %s 候选 %d", epoch, word, input, index)
    else
      snow.errorf("时间戳 %d：「%s」固定 %s 候选 %d", epoch, word, input, index)
    end
    env.user_dict:update(key, value)
    short_codes.invalidate(env.user_dict_name)
    fixed_portable.sync_mirror(env)
    processor.refresh_recover(context, exclusive and 1 or index)
    return snow.kAccepted
  elseif key_event:eq(env.add_key) then -- 添加新词
    local add_index = processor.get_first_available_index(env)
    if not add_index then
      snow.errorf("无法添加新词：%s 候选已满", input)
      return snow.kAccepted
    end
    env.add_word = ""
    env.add_input = input
    env.add_index = add_index
    context:clear()
    context:set_option("add", true)
    snow.errorf("准备添加新词")
    return snow.kAccepted
  elseif key_event:eq(env.up_key) then
    if not processor.is_fixed(candidate) or index <= 1 then
      return snow.kAccepted
    end
    local value = snow.format(snow.encode(epoch, index - 1))
    snow.errorf("时间戳 %d：「%s」在 %s 候选 %d → %d", epoch, word, input, index, index - 1)
    processor.check_move(input, index - 1, index, env)
    env.user_dict:update(key, value)
    short_codes.invalidate(env.user_dict_name)
    fixed_portable.sync_mirror(env)
    processor.refresh_recover(context, index - 1)
    return snow.kAccepted
  elseif key_event:eq(env.down_key) then
    if not processor.is_fixed(candidate) or index >= snow.MAX_INDEX then
      return snow.kAccepted
    end
    local value = snow.format(snow.encode(epoch, index + 1))
    snow.errorf("时间戳 %d：「%s」在 %s 候选 %d → %d", epoch, word, input, index, index + 1)
    processor.check_move(input, index + 1, index, env)
    env.user_dict:update(key, value)
    short_codes.invalidate(env.user_dict_name)
    fixed_portable.sync_mirror(env)
    processor.refresh_recover(context, index + 1)
    return snow.kAccepted
  elseif key_event:eq(env.reset_key) then
    local da = env.user_dict:query(input .. snow.separator)
    for k, v in da:iter() do
      local _, existing_index = snow.decode(snow.parse(v) or 0)
      if existing_index ~= snow.DISABLE_INDEX then
        env.user_dict:update(k, snow.format(snow.encode(epoch, snow.DISABLE_INDEX)))
      end
    end
    ---@diagnostic disable-next-line: cast-local-type
    da = nil
    collectgarbage()
    short_codes.invalidate(env.user_dict_name)
    fixed_portable.sync_mirror(env)
    snow.errorf("时间戳 %d：重置在 %s 的候选", epoch, input)
    processor.refresh_recover(context, index)
    return snow.kAccepted
  end
  return snow.kNoop
end

---@param env UserDictEnv
function processor.fini(env)
  env.dict = nil
  if snow.release_tsv then
    snow.release_tsv(env.dict_path)
  end
  env.dict_path = nil
  if env.user_dict then
    env.user_dict = nil
    snow.release_db(env.user_dict_name)
  end
  if env.connection then
    env.connection:disconnect()
  end
  if env.unhandled_connection then
    env.unhandled_connection:disconnect()
  end
  if env.property_connection then
    env.property_connection:disconnect()
  end
  if env.option_connection then
    env.option_connection:disconnect()
  end
end

return processor
