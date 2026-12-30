-- 可筛选方案选单
-- 以方案名和描述语的拼音声母筛选发布方案。
-- 方案选项按两侧状态名及操作名称的声母筛选。

local snow = require "snow.snow"
local fixed_portable = require "snow.fixed_portable"

---@class SchemaMenuEntry
---@field schema_id string
---@field name string
---@field comment string
---@field aliases string[]

---@class SchemaMenuProcessorEnv: Env
---@field prefix string
---@field sentinel string
---@field open_input string
---@field toggle_keys KeyEvent[]
---@field escape_key KeyEvent
---@field backspace_key KeyEvent
---@field confirm_keys KeyEvent[]
---@field swallowed_keys table<integer, boolean>

---@class SchemaMenuTranslatorEnv: Env
---@field prefix string
---@field sentinel string
---@field tag string
---@field selected_schema_id string|nil
---@field selected_action fun()|nil
---@field actions table<string, fun()>
---@field available_schemas table<string, boolean>
---@field enabled_schemas table<string, boolean>
---@field prepare_connection Connection
---@field select_connection Connection

local processor = {}
local mode_guard = {}
local translator = {}
local menu = { processor = processor, mode_guard = mode_guard, translator = translator }

---@type table<string, string>
local portable_actions = { fixed_export = "导出", fixed_import = "导入" }

-- 与各方案 switches 的显示名称对应，不依赖当前声韵布局或词典反查。
local option_initials = {
  ["中文"] = "zw", ["西文"] = "xw",
  ["半角"] = "bj", ["全角"] = "qj",
  ["汉字"] = "hz", ["漢字"] = "hz",
  ["整句"] = "zj", ["顶功"] = "dg", ["四顶"] = "sd", ["飞码"] = "fm",
  ["默认"] = "mr", ["拆分"] = "cf", ["隐藏"] = "yc", ["注解"] = "zj",
  ["结束"] = "js", ["缓冲"] = "hc", ["加词中"] = "jcz",
  ["全息"] = "qx", ["前缀"] = "qz", ["字词"] = "zc", ["单字"] = "dz",
  ["大写略码"] = "dxlm", ["大写连接"] = "dxlj",
  ["覆盖导入"] = "fgdr", ["并集导入"] = "bjdr", ["导入方式"] = "drfs",
  ["导出固顶"] = "dcgd", ["导入固顶"] = "drgd",
  ["固顶文件位置"] = "gdwjwz", ["用户目录"] = "yhml", ["外部目录"] = "wbml",
  ["。，"] = "zwbd", ["．，"] = "xwbd",
}

---@type SchemaMenuEntry[]
menu.entries = {
  {
    schema_id = "snow_jiandao",
    name = "冰雪键道",
    comment = "21²5⁴ 经典键道 二字词低重",
    aliases = { "bxjd", "jd", "jdjd", "ezcdc", "bxjdjdjdezcdc" },
  },
  {
    schema_id = "snow_sanpin",
    name = "冰雪三拼",
    comment = "21²5ⁿ 经典三拼 调笔五辅顶功",
    aliases = { "bxsp", "sp", "jdsp", "tbwfdg", "dbwfdg", "bxspjdsptbwfdg" },
  },
  {
    schema_id = "snow_landao",
    name = "冰雪兰道",
    comment = "21²5⁴ 零飞键道 三四字词低重",
    aliases = { "bxld", "ld", "lfjd", "sszcdc", "bxldlfjdsszcdc" },
  },
  {
    schema_id = "snow_lanpin",
    name = "冰雪兰拼",
    comment = "21²5ⁿ 零飞三拼 人体工学",
    aliases = { "bxlp", "lp", "lfsp", "rtgx", "bxlplfsprtgx" },
  },
  {
    schema_id = "snow_hedao",
    name = "冰雪鹤道",
    comment = "21¹26¹5⁴ 无重兰道 没有 630",
    aliases = { "bxhd", "hd", "wzld", "wzjd", "myl", "bxhdwzldmyl" },
  },
  {
    schema_id = "snow_hepin",
    name = "冰雪鹤拼",
    comment = "21¹26¹5ⁿ 无重兰拼 顶功版廿六",
    aliases = { "bxhp", "hp", "wzlp", "wzsp", "dgbenl", "bxhpwzlpdgbenl" },
  },
  {
    schema_id = "snow_sipin",
    name = "冰雪四拼",
    comment = "21¹5ⁿ 动态调频 多音节词王",
    aliases = { "bxsp", "sp", "dtdp", "dyjcw", "bxspdtdpdyjcw" },
  },
  {
    schema_id = "snow_yipin",
    name = "冰雪一拼",
    comment = "1200ⁿ95ᵐ 顶功并击 带调音节/击",
    aliases = { "bxyp", "yp", "dgbj", "dtyjj", "bxypdgbjdtyjj" },
  },
  {
    schema_id = "snow_qingyun",
    name = "冰雪清韵",
    comment = "21ᵐ9¹ 四码前缀 多字根字王",
    aliases = { "bxqy", "qy", "smqz", "dzgzw", "bxqysmqzdzgzw" },
  },
  {
    schema_id = "snow_chandao",
    name = "冰雪蝉道",
    comment = "23¹30¹5⁴ 30键鹮道 五辅二拼",
    aliases = { "bxcd", "cd", "chandao", "2330", "dtcd", "jhd", "wfep", "bxcdjhdwfep" },
  },
  {
    schema_id = "snow_huandao",
    name = "冰雪鹮道",
    comment = "21¹26¹5⁴ 带调鹤道 26键二拼",
    aliases = { "bxhd", "hd", "dthd", "ddhd", "dtdp", "jdxf", "bxhddtdpjdxf", "jep", "bxhddthdjep" },
  },
  {
    schema_id = "snow_liandao",
    name = "冰雪莲道",
    comment = "21²5⁴ 带调兰道 字词均衡",
    aliases = { "bxld", "ld", "dtld", "ddld", "dtjd", "ddjd", "zmhd", "bxlddtjdzmhd", "zcjh", "bxlddtldzcjh" },
  },
  {
    schema_id = "snow_zhudao",
    name = "冰雪竹道",
    comment = "23²5⁴ 23键兰道 无调柳道",
    aliases = { "bxzd", "zd", "zhudao", "2323", "jld", "wtld", "wdld", "bxzdjldwtld" },
  },
  {
    schema_id = "snow_zhupin",
    name = "冰雪竹拼",
    comment = "23²5⁴ 23键兰拼 低重鹤拼",
    aliases = { "bxzp", "zp", "zhupin", "2323", "jlp", "dchp", "bxzpjlpdchp" },
  },
  {
    schema_id = "snow_liudao",
    name = "冰雪柳道",
    comment = "23²5⁴ 带调竹道 23键莲道",
    aliases = { "bxld", "ld", "liudao", "2323", "kysy", "bxlid", "dtzd", "ddzd", "jld", "bxlddtzdjld" },
  },
}

---@param query string
---@param alias string
---@return boolean
local function is_subsequence(query, alias)
  local query_index = 1
  for alias_index = 1, #alias do
    if alias:sub(alias_index, alias_index) == query:sub(query_index, query_index) then
      query_index = query_index + 1
      if query_index > #query then return true end
    end
  end
  return query == ""
end

local function filter_entries(query, entries)
  query = query:lower()
  local exact = {}
  for _, entry in ipairs(entries) do
    for _, alias in ipairs(entry.aliases) do
      if query == alias then
        table.insert(exact, entry)
        break
      end
    end
  end
  if #exact > 0 then return exact end
  local result = {}
  for _, entry in ipairs(entries) do
    for _, alias in ipairs(entry.aliases) do
      if is_subsequence(query, alias) then
        table.insert(result, entry)
        break
      end
    end
  end
  return result
end

---@param query string
---@return SchemaMenuEntry[]
function menu.filter_entries(query)
  return filter_entries(query, menu.entries)
end

---@param name string
---@return string|nil
local function schema_id_for_name(name)
  for _, entry in ipairs(menu.entries) do
    if entry.name == name then return entry.schema_id end
  end
  return nil
end

---@param input string
---@param prefix string
---@return boolean
local function is_active(input, prefix)
  return input:sub(1, #prefix) == prefix
end

-- ascii_composer 在 Shift 松开时切换模式，可能提交编码或确认候选；须先关闭菜单。
-- 只观察单击 Shift，组合键及实际中西文切换继续交由原生处理。
function mode_guard.init(env)
  local config = env.engine.schema.config
  env.prefix = config:get_string("schema_menu/prefix") or "~~"
  local default_schema = Schema(".default")
  local bindings_config = config:get_map("ascii_composer/switch_key") and config or default_schema.config
  env.shift_keys = {}
  env.shift_pressed = nil
  local styles = { inline_ascii = true, commit_text = true, commit_code = true,
    clear = true, set_ascii_mode = true, unset_ascii_mode = true }
  for _, name in ipairs({ "Shift_L", "Shift_R" }) do
    if styles[bindings_config:get_string("ascii_composer/switch_key/" .. name)] then
      env.shift_keys[KeyEvent(name).keycode] = true
    end
  end
end

function mode_guard.func(key_event, env)
  local keycode = key_event.keycode
  local bare_shift = env.shift_keys[keycode]
      and not (key_event:ctrl() or key_event:alt() or key_event:super())
  if key_event:release() then
    if bare_shift and env.shift_pressed == keycode then
      local context = env.engine.context
      if is_active(context.input, env.prefix) then
        context:clear()
        context:set_property("snow_menu_options", "")
      end
    end
    if env.shift_pressed == keycode then env.shift_pressed = nil end
  else
    env.shift_pressed = bare_shift and keycode or nil
  end
  return snow.kNoop
end

---@return table<string, boolean>
local function enabled_schemas()
  -- 和原生选单读取同一份已编译 default，不能把旧 build 产物当作当前启用列表。
  -- config 借用 Schema 的原生对象，遍历期间必须保留所有者。
  local default_schema = Schema(".default")
  local config = default_schema.config
  ---@type table<string, boolean>
  local enabled = {}
  for index = 0, config:get_list_size("schema_list") - 1 do
    local path = "schema_list/@" .. index
    local schema_id = config:get_string(path .. "/schema")
    local conditions = config:get_list(path .. "/case")
    local active = true
    if conditions then
      for condition_index = 0, conditions.size - 1 do
        local condition = conditions:get_value_at(condition_index)
        if condition and condition.value and config:get_bool(condition.value) ~= true then
          active = false
          break
        end
      end
    end
    if schema_id and active then enabled[schema_id] = true end
  end
  return enabled
end

---@param env SchemaMenuProcessorEnv
function processor.init(env)
  local config = env.engine.schema.config
  env.prefix = config:get_string("schema_menu/prefix") or "~~"
  env.sentinel = config:get_string("schema_menu/sentinel") or "'"
  env.open_input = env.prefix .. env.sentinel
  env.toggle_keys = { KeyEvent("F4"), KeyEvent("Control+grave") }
  env.escape_key = KeyEvent("Escape")
  env.backspace_key = KeyEvent("BackSpace")
  env.confirm_keys = { KeyEvent("space"), KeyEvent("Return") }
  env.swallowed_keys = {}
end

---@param key_event KeyEvent
---@param env SchemaMenuProcessorEnv
function processor.func(key_event, env)
  if key_event:release() then
    if env.swallowed_keys[key_event.keycode] then
      env.swallowed_keys[key_event.keycode] = nil
      return snow.kAccepted
    end
    return snow.kNoop
  end
  local context = env.engine.context
  local active = is_active(context.input, env.prefix)
  for _, toggle_key in ipairs(env.toggle_keys) do
    if key_event:eq(toggle_key) then
      if not active and context:get_option("ascii_mode") then
        return snow.kNoop
      end
      context:clear()
      context:set_property("snow_menu_options", "")
      if not active then
        context:push_input(env.open_input)
      end
      return snow.kAccepted
    end
  end
  if active and key_event:eq(env.escape_key) then
    context:clear()
    return snow.kAccepted
  end
  if not active then return snow.kNoop end
  if key_event.modifier == 0 and key_event.keycode >= 0x61 and key_event.keycode <= 0x7a then
    env.swallowed_keys[key_event.keycode] = true
    context:push_input(string.char(key_event.keycode))
    return snow.kAccepted
  end
  if key_event:eq(env.backspace_key) then
    if #context.input > #env.open_input then
      context:pop_input(1)
    else
      context:clear()
    end
    return snow.kAccepted
  end
  for _, confirm_key in ipairs(env.confirm_keys) do
    if key_event:eq(confirm_key) then
      env.swallowed_keys[key_event.keycode] = true
      context:confirm_current_selection()
      return snow.kAccepted
    end
  end
  return snow.kNoop
end

---@param env SchemaMenuTranslatorEnv
function translator.init(env)
  local config = env.engine.schema.config
  env.prefix = config:get_string("schema_menu/prefix") or "~~"
  env.sentinel = config:get_string("schema_menu/sentinel") or "'"
  env.tag = config:get_string("schema_menu/tag") or "schema_menu"
  env.selected_schema_id = nil
  env.selected_action = nil
  env.actions = {}
  env.available_schemas = {}
  env.enabled_schemas = enabled_schemas()
  local context = env.engine.context
  env.prepare_connection = context.select_notifier:connect(function(ctx)
    env.selected_schema_id = nil
    env.selected_action = nil
    local candidate = ctx:get_selected_candidate()
    if not candidate then return end
    local genuine = candidate:get_genuine()
    if genuine.type ~= env.tag then return end
    env.selected_action = env.actions[genuine.text]
    env.selected_schema_id = schema_id_for_name(genuine.text)
    if env.selected_schema_id or env.selected_action then ctx:set_option("_auto_commit", false) end
  end, 0)
  env.select_connection = context.select_notifier:connect(function(ctx)
    local action = env.selected_action
    if action then
      ctx:clear()
      action()
      env.selected_action = nil
      return
    end
    local schema_id = env.selected_schema_id
    if not schema_id then return end
    env.selected_schema_id = nil
    ctx:clear()
    if not env.available_schemas[schema_id] then return end
    if schema_id ~= env.engine.schema.schema_id then
      -- 列表或部署产物可能在菜单打开后变化，切换前再次核对。
      if not enabled_schemas()[schema_id] then return end
      local schema = Schema(schema_id)
      if schema.config:get_string("schema/schema_id") == schema_id then
        env.engine:apply_schema(schema)
      end
    end
  end)
end

---@param env SchemaMenuTranslatorEnv
local function open_options(env)
  local context = env.engine.context
  context:set_property("snow_menu_options", "1")
  context:push_input(env.prefix .. env.sentinel)
end

---@param env SchemaMenuTranslatorEnv
---@param name string
local function run_fixed_action(env, name)
  local context = env.engine.context
  -- 清掉上次结果，避免处理器不可用时误报为上一次的成功。
  context:set_property("snow_fixed_portable_action", name)
  context:set_property("snow_fixed_portable_result", "failure")
  context:set_property("snow_fixed_portable_status", "固顶操作不可用，请重新部署当前方案")
  context:set_option(name, true)
  context:set_option(name, false)
  context:set_property("snow_menu_options", "fixed_result")
  context:push_input(env.prefix .. env.sentinel)
end

---@param env SchemaMenuTranslatorEnv
---@param segment Segment
---@param text string
---@param comment string
---@param action fun()
---@param query? string
local function action_candidate(env, segment, text, comment, action, query)
  env.actions[text] = action
  local candidate = Candidate(env.tag, segment.start, segment._end, text, comment)
  candidate.preedit = query or ""
  yield(candidate)
end

---@param input string
---@param segment Segment
---@param env SchemaMenuTranslatorEnv
function translator.func(input, segment, env)
  if not segment:has_tag(env.tag) then return end
  local query = input
  if is_active(query, env.prefix) then query = query:sub(#env.prefix + 1) end
  if query:sub(1, #env.sentinel) == env.sentinel then query = query:sub(#env.sentinel + 1) end
  env.actions = {}
  local context = env.engine.context
  if context:get_property("snow_menu_options") == "fixed_result" then
    local name = context:get_property("snow_fixed_portable_action")
    local verb = portable_actions[name]
    if verb then
      local success = context:get_property("snow_fixed_portable_result") == "success"
      local title = "固顶" .. verb .. (success and "成功" or "失败")
      action_candidate(env, segment, title, context:get_property("snow_fixed_portable_status"), function()
        open_options(env)
      end)
      action_candidate(env, segment, "再次" .. verb .. "固顶", "重新执行；Esc 关闭", function()
        run_fixed_action(env, name)
      end)
      action_candidate(env, segment, "返回方案选项", "", function() open_options(env) end)
    end
    return
  end
  if context:get_property("snow_menu_options") == "1" then
    local config = env.engine.schema.config
    local entries = {}
    local function add_option(text, labels, action)
      local aliases = {}
      for _, label in ipairs(labels) do
        table.insert(aliases, option_initials[label] or label:lower())
      end
      table.insert(aliases, table.concat(aliases))
      table.insert(entries, { text = text, aliases = aliases, action = action })
    end
    for index = 0, config:get_list_size("switches") - 1 do
      local path = "switches/@" .. index
      local states = config:get_list(path .. "/states")
      local name = config:get_string(path .. "/name")
      local options = config:get_list(path .. "/options")
      if name == "fixed_external" then
        local external = context:get_option(name)
        local dir, dir_err = fixed_portable.external_dir(env)
        local external_label = dir or dir_err or "外部目录不可用"
        local before = external and external_label or "用户目录"
        local after = external and "用户目录" or external_label
        local text = "固顶文件位置：" .. before .. " → " .. after
        add_option(text, { "固顶文件位置", "用户目录", "外部目录" }, function()
          context:set_option("fixed_external", not external)
          open_options(env)
        end)
      elseif name and portable_actions[name] then
        local text = portable_actions[name] .. "固顶"
        add_option(text, { text }, function() run_fixed_action(env, name) end)
      elseif states and states.size >= 2 then
        local current = 0
        if name then
          current = context:get_option(name) and 1 or 0
        elseif options then
          for option_index = 0, options.size - 1 do
            local option = options:get_value_at(option_index)
            if option and context:get_option(option.value) then current = option_index end
          end
        end
        local next_index = (current + 1) % states.size
        local before = states:get_value_at(current)
        local after = states:get_value_at(next_index)
        if before and after and (name or options) then
          local text = before.value .. " → " .. after.value
          if name == "fixed_import_merge" then text = "导入方式：" .. text end
          local labels = {}
          if name == "fixed_import_merge" then table.insert(labels, "导入方式") end
          for state_index = 0, states.size - 1 do
            local state = states:get_value_at(state_index)
            if state then table.insert(labels, state.value) end
          end
          add_option(text, labels, function()
            if name then
              context:set_option(name, next_index == 1)
            elseif options then
              for option_index = 0, options.size - 1 do
                local option = options:get_value_at(option_index)
                if option then context:set_option(option.value, option_index == next_index) end
              end
            end
            context:set_property("snow_menu_options", "")
          end)
        end
      end
    end
    for _, entry in ipairs(filter_entries(query, entries)) do
      action_candidate(env, segment, entry.text, "", entry.action, query)
    end
    return
  end
  if query == "" then
    env.actions["方案选项"] = function()
      context:set_property("snow_menu_options", "1")
      context:push_input(env.prefix .. env.sentinel)
    end
    yield(Candidate(env.tag, segment.start, segment._end, "方案选项", ""))
  end
  for _, entry in ipairs(menu.filter_entries(query)) do
    ---@type string
    local comment
    -- 只检查本次实际展示的方案。缓存布尔值，切换前仍重新检查启用和部署状态。
    local id = entry.schema_id
    if env.enabled_schemas[id] and env.available_schemas[id] == nil then
      local schema = Schema(id)
      env.available_schemas[id] = schema.config:get_string("schema/schema_id") == id
    end
    if not env.enabled_schemas[id] then
      comment = "未启用：请加入方案列表后重新部署"
    elseif not env.available_schemas[id] then
      comment = "未部署：请加入方案列表后重新部署"
    else
      comment = entry.comment
    end
    local candidate = Candidate(env.tag, segment.start, segment._end, entry.name, comment)
    candidate.preedit = query
    yield(candidate)
  end
end

---@param env SchemaMenuTranslatorEnv
function translator.fini(env)
  env.prepare_connection:disconnect()
  env.select_connection:disconnect()
end

return menu
