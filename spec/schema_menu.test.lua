package.path = "./lua/?.lua;" .. package.path
io.popen = function() error("方案选单不得启动或等待子进程") end
os.execute = function() error("方案选单不得启动 shell") end

package.preload["snow.snow"] = function()
  return { kNoop = 2, kAccepted = 1 }
end

function KeyEvent(repr)
  local released = repr:sub(1, 8) == "Release+"
  local name = released and repr:sub(9) or repr
  local keycodes = { space = 0x20, Return = 0xff0d, BackSpace = 0xff08, Escape = 0xff1b,
    Shift_L = 0xffe1, Shift_R = 0xffe2 }
  return {
    keycode = keycodes[name] or (#name == 1 and name:byte() or 0),
    modifier = 0,
    repr = function() return repr end,
    release = function() return released end,
    ctrl = function() return repr:find("Control+", 1, true) ~= nil end,
    alt = function() return repr:find("Alt+", 1, true) ~= nil end,
    super = function() return repr:find("Super+", 1, true) ~= nil end,
    eq = function(_, other) return repr == other:repr() end,
  }
end

local unavailable_schemas = {}
local schema_list = {}
local modes = {}
local default_shift_bindings = { Shift_L = "inline_ascii", Shift_R = "commit_text" }
-- Config 只借用原生 Schema 的数据。弱引用模拟绑定层不会替调用方保活 Schema。
local default_owner = setmetatable({}, { __mode = "v" })
local default_config = {
  get_list_size = function(_, path)
    collectgarbage("collect")
    assert(default_owner[1], "读取方案列表时默认 Schema 已被回收")
    assert(path == "schema_list")
    return #schema_list
  end,
  get_string = function(_, path)
    local key = path:match("^ascii_composer/switch_key/(.+)$")
    if key then return default_shift_bindings[key] end
    local index = tonumber(path:match("^schema_list/@(%d+)/schema$"))
    return index and schema_list[index + 1].schema or nil
  end,
  get_map = function(_, path)
    if path == "ascii_composer/switch_key" then return default_shift_bindings end
  end,
  get_list = function(_, path)
    local index = tonumber(path:match("^schema_list/@(%d+)/case$"))
    local conditions = index and schema_list[index + 1].case
    if not conditions then return nil end
    return {
      size = #conditions,
      get_value_at = function(_, item) return { value = conditions[item + 1] } end,
    }
  end,
  get_bool = function(_, path) return modes[path] end,
}
local schema_reads = 0
function Schema(schema_id)
  if schema_id == ".default" then
    local schema = { config = default_config }
    default_owner[1] = schema
    return schema
  end
  schema_reads = schema_reads + 1
  return {
    schema_id = schema_id,
    config = { get_string = function(_, path)
      if path == "schema/schema_id" and not unavailable_schemas[schema_id] then return schema_id end
      return nil
    end },
  }
end

function Candidate(candidate_type, start, finish, text, comment)
  local candidate = {
    type = candidate_type,
    start = start,
    _end = finish,
    text = text,
    comment = comment,
  }
  candidate.get_genuine = function() return candidate end
  return candidate
end

local yielded = {}
function yield(candidate)
  table.insert(yielded, candidate)
end

local menu = require "snow.schema_menu"
for _, entry in ipairs(menu.entries) do
  table.insert(schema_list, { schema = entry.schema_id })
end

local function names(entries)
  local result = {}
  for index, entry in ipairs(entries) do
    result[index] = entry.name
  end
  return table.concat(result, "|")
end

local expected = {
  { "snow_jiandao", "冰雪键道", "21²5⁴ 经典键道 二字词低重" },
  { "snow_sanpin", "冰雪三拼", "21²5ⁿ 经典三拼 调笔五辅顶功" },
  { "snow_landao", "冰雪兰道", "21²5⁴ 零飞键道 三四字词低重" },
  { "snow_lanpin", "冰雪兰拼", "21²5ⁿ 零飞三拼 人体工学" },
  { "snow_hedao", "冰雪鹤道", "21¹26¹5⁴ 无重兰道 没有 630" },
  { "snow_hepin", "冰雪鹤拼", "21¹26¹5ⁿ 无重兰拼 顶功版廿六" },
  { "snow_sipin", "冰雪四拼", "21¹5ⁿ 动态调频 多音节词王" },
  { "snow_yipin", "冰雪一拼", "1200ⁿ95ᵐ 顶功并击 带调音节/击" },
  { "snow_qingyun", "冰雪清韵", "21ᵐ9¹ 四码前缀 多字根字王" },
  { "snow_chandao", "冰雪蝉道", "23¹30¹5⁴ 30键鹮道 五辅二拼" },
  { "snow_huandao", "冰雪鹮道", "21¹26¹5⁴ 带调鹤道 26键二拼" },
  { "snow_liandao", "冰雪莲道", "21²5⁴ 带调兰道 字词均衡" },
  { "snow_zhudao", "冰雪竹道", "23²5⁴ 23键兰道 无调柳道" },
  { "snow_zhupin", "冰雪竹拼", "23²5⁴ 23键兰拼 低重鹤拼" },
  { "snow_liudao", "冰雪柳道", "23²5⁴ 带调竹道 23键莲道" },
}

assert(#menu.entries == #expected, "方案数必须为 15")
for index, item in ipairs(expected) do
  local entry = menu.entries[index]
  assert(entry.schema_id == item[1], "schema_id 顺序错误：" .. index)
  assert(entry.name == item[2], "方案名顺序错误：" .. index)
  assert(entry.comment == item[3], "方案说明错误：" .. index)
  assert(#entry.aliases >= 3, "每项必须同时覆盖方案名与描述声母：" .. entry.name)
end

assert(names(menu.filter_entries("")) == names(menu.entries), "空查询必须返回全部方案")
assert(names(menu.filter_entries("cd")) == "冰雪蝉道")
assert(names(menu.filter_entries("dthd")) == "冰雪鹮道", "dthd 必须定位冰雪鹮道")
assert(names(menu.filter_entries("ddhd")) == "冰雪鹮道", "带调读作 dai diao 时也能定位鹮道")
assert(names(menu.filter_entries("jd")) == "冰雪键道", "jd 必须定位冰雪键道")
assert(names(menu.filter_entries("bxjd")) == "冰雪键道", "全称声母必须定位冰雪键道")
assert(names(menu.filter_entries("dtld")) == "冰雪莲道", "dtld 必须定位带调莲道")
assert(names(menu.filter_entries("ddld")) == "冰雪莲道", "带调读作 dai diao 时也能定位莲道")
assert(names(menu.filter_entries("dtjd")) == "冰雪莲道", "dtjd 必须定位带调莲道")
assert(names(menu.filter_entries("ddjd")) == "冰雪莲道", "带调读作 dai diao 时也能定位莲道")
assert(names(menu.filter_entries("ld")) == "冰雪兰道|冰雪莲道|冰雪柳道", "ld 必须同时显示兰道和莲道")
assert(names(menu.filter_entries("lp")) == "冰雪兰拼", "lp 必须定位冰雪兰拼")
assert(names(menu.filter_entries("hd")) == "冰雪鹤道|冰雪鹮道", "hd 必须同时显示鹤道和鹮道")
assert(names(menu.filter_entries("hp")) == "冰雪鹤拼", "hp 必须定位冰雪鹤拼")
assert(names(menu.filter_entries("bxld")) == "冰雪兰道|冰雪莲道|冰雪柳道", "全称声母必须同时显示兰道和莲道")
assert(names(menu.filter_entries("bxlp")) == "冰雪兰拼", "全称声母必须定位冰雪兰拼")
assert(names(menu.filter_entries("bxhd")) == "冰雪鹤道|冰雪鹮道", "全称声母必须同时显示鹤道和鹮道")
assert(names(menu.filter_entries("bxhp")) == "冰雪鹤拼", "全称声母必须定位冰雪鹤拼")
assert(names(menu.filter_entries("jdjd")) == "冰雪键道", "jdjd 必须定位经典键道")
assert(names(menu.filter_entries("lfjd")) == "冰雪兰道", "lfjd 必须定位零飞键道")
assert(names(menu.filter_entries("wzld")) == "冰雪鹤道", "wzld 必须定位无重兰道")
assert(names(menu.filter_entries("wzjd")) == "冰雪鹤道", "旧别名 wzjd 仍兼容定位冰雪鹤道")
assert(names(menu.filter_entries("wzlp")) == "冰雪鹤拼", "wzlp 必须定位无重兰拼")
assert(names(menu.filter_entries("yp")) == "冰雪一拼", "yp 必须定位冰雪一拼")
assert(names(menu.filter_entries("dgbj")) == "冰雪一拼", "描述声母必须定位顶功并击")
assert(names(menu.filter_entries("dtyjj")) == "冰雪一拼", "描述声母必须定位带调音节每击")
assert(names(menu.filter_entries("bxqy")) == "冰雪清韵", "连续声母必须定位冰雪清韵")
assert(names(menu.filter_entries("jdedc")) == "冰雪键道", "有序子序列必须能够筛选描述")
assert(menu.filter_entries("qqqq")[1] == nil, "无匹配必须返回空列表")

local function notifier()
  local callbacks = {}
  return {
    callbacks = callbacks,
    connect = function(_, callback)
      table.insert(callbacks, callback)
      return { disconnect = function()
        for index, connected in ipairs(callbacks) do
          if connected == callback then table.remove(callbacks, index) break end
        end
      end }
    end,
  }
end

local selected_candidate = nil
local selected_schema = nil
local confirmed = 0
local properties = {}
local switch_values = {}
local portable_handler = nil
local context = {
  input = "",
  select_notifier = notifier(),
  update_notifier = notifier(),
  clear = function(self)
    self.input = ""
    for _, callback in ipairs(self.update_notifier.callbacks) do callback(self) end
  end,
  push_input = function(self, text) self.input = self.input .. text return true end,
  pop_input = function(self, length) self.input = self.input:sub(1, -length - 1) return true end,
  confirm_current_selection = function() confirmed = confirmed + 1 return true end,
  get_selected_candidate = function() return selected_candidate end,
  set_option = function(_, key, value)
    switch_values[key] = value
    if portable_handler then portable_handler(key, value) end
  end,
  get_option = function(_, key) return switch_values[key] == true end,
  set_property = function(_, key, value) properties[key] = value end,
  get_property = function(_, key) return properties[key] or "" end,
}
local menu_switch_name = "character"
local menu_switch_states = { "字词", "单字" }
local menu_switches = nil
local schema_shift_bindings = nil
local function switch_at(path)
  local index = tonumber(path:match("^switches/@(%d+)/"))
  if not index then return nil end
  if menu_switches then return menu_switches[index + 1] end
  if index == 0 then return { name = menu_switch_name, states = menu_switch_states } end
end
local config = {
  get_map = function(_, path)
    if path == "ascii_composer/switch_key" then return schema_shift_bindings end
  end,
  get_list_size = function(_, path) return path == "switches" and (menu_switches and #menu_switches or 1) or 0 end,
  get_list = function(_, path)
    local switch = switch_at(path)
    local values = switch and switch[path:match("/([^/]+)$")]
    if type(values) == "table" then
      return { size = #values, get_value_at = function(_, index) return { value = values[index + 1] } end }
    end
  end,
  get_string = function(_, path)
    local key = path:match("^ascii_composer/switch_key/(.+)$")
    if key then return schema_shift_bindings and schema_shift_bindings[key] end
    local switch = switch_at(path)
    if switch and path:match("/name$") then return switch.name end
    if path == "schema_menu/prefix" then return "~~" end
    if path == "schema_menu/sentinel" then return "'" end
    if path == "schema_menu/tag" then return "schema_menu" end
    return nil
  end,
}
local engine = {
  context = context,
  schema = { schema_id = "snow_landao", config = config },
  apply_schema = function(_, schema) selected_schema = schema.schema_id end,
}
local processor_env = { engine = engine }
menu.processor.init(processor_env)

assert(menu.processor.func(KeyEvent("Control+Shift+grave"), processor_env) == 2,
  "Ctrl+Shift+grave 必须交给原生选单")
assert(menu.processor.func(KeyEvent("Control+Shift+asciitilde"), processor_env) == 2,
  "小狼毫将 Shift+grave 转成 asciitilde，必须同样交给原生选单")
assert(menu.processor.func(KeyEvent("F4"), processor_env) == 1 and context.input == "~~'",
  "F4 必须打开 Lua 选单")
assert(menu.processor.func(KeyEvent("Control+grave"), processor_env) == 1 and context.input == "",
  "选单内再次按入口必须关闭")
context.input = "ordinary"
assert(menu.processor.func(KeyEvent("Control+grave"), processor_env) == 1 and context.input == "~~'",
  "Ctrl+grave 必须清空未上屏输入并打开选单")
assert(menu.processor.func(KeyEvent("j"), processor_env) == 1 and context.input == "~~'j",
  "菜单激活时必须在 chord_composer 之前直接接收字母")
assert(menu.processor.func(KeyEvent("Release+j"), processor_env) == 1,
  "菜单接收的字母释放事件不得落入 chord_composer")
assert(menu.processor.func(KeyEvent("BackSpace"), processor_env) == 1 and context.input == "~~'",
  "菜单退格必须删除一个查询字母")
assert(menu.processor.func(KeyEvent("space"), processor_env) == 1 and confirmed == 1,
  "菜单空格必须确认当前方案候选")
context.input = "~~'"
assert(menu.processor.func(KeyEvent("Escape"), processor_env) == 1 and context.input == "",
  "Escape 必须关闭 Lua 选单")

-- 原生 ascii_composer 先于菜单主处理器，必须在它处理单击 Shift 前清理内部输入。
local guard_env = { engine = engine }
menu.mode_guard.init(guard_env)
for _, key in ipairs({ "Shift_L", "Shift_R" }) do
  for _, page in ipairs({ "", "1", "fixed_result" }) do
    for _, input in ipairs({ "~~'", "~~'hd", "~~'qqqq" }) do
      properties.snow_menu_options = page
      context.input = input
      assert(menu.mode_guard.func(KeyEvent(key), guard_env) == 2 and context.input == input,
        "Shift 按下时保留菜单，等待区分单击和组合键")
      assert(menu.mode_guard.func(KeyEvent("Release+" .. key), guard_env) == 2,
        "Shift 松开仍须交给原生切换器")
      assert(context.input == "" and properties.snow_menu_options == "",
        "单击 Shift 在原生切换前关闭菜单，不确认当前候选或泄漏内部码")
      assert(confirmed == 1 and not switch_values.ascii_mode, "守卫本身不确认候选，也不代替原生切换模式")
    end
  end
end
context.input = "~~'hd"
menu.mode_guard.func(KeyEvent("Shift_L"), guard_env)
menu.mode_guard.func(KeyEvent("Shift+Tab"), guard_env)
menu.mode_guard.func(KeyEvent("Release+Shift_L"), guard_env)
assert(context.input == "~~'hd", "Shift 组合键不得关闭菜单")
context.input = "ordinary"
menu.mode_guard.func(KeyEvent("Shift_R"), guard_env)
menu.mode_guard.func(KeyEvent("Release+Shift_R"), guard_env)
assert(context.input == "ordinary", "普通输入仍由原生 Shift 策略处理")
schema_shift_bindings = { Shift_L = "noop", Shift_R = "commit_code" }
menu.mode_guard.init(guard_env)
context.input = "~~'"
menu.mode_guard.func(KeyEvent("Shift_L"), guard_env)
menu.mode_guard.func(KeyEvent("Release+Shift_L"), guard_env)
assert(context.input == "~~'", "显式禁用 Shift 时保留菜单，不回退到默认绑定")
menu.mode_guard.func(KeyEvent("Shift_R"), guard_env)
menu.mode_guard.func(KeyEvent("Release+Shift_R"), guard_env)
assert(context.input == "", "commit_code 也必须先清掉内部码")
schema_shift_bindings = {}
menu.mode_guard.init(guard_env)
context.input = "~~'"
menu.mode_guard.func(KeyEvent("Shift_R"), guard_env)
menu.mode_guard.func(KeyEvent("Release+Shift_R"), guard_env)
assert(context.input == "~~'", "方案自己的空绑定表不得继承默认 Shift 行为")
schema_shift_bindings = nil
context:clear()
properties.snow_menu_options = ""

local translator_env = { engine = engine }
menu.translator.init(translator_env)
assert(schema_reads == 0, "初始化选单不应打开各套方案")
collectgarbage("collect")
assert(not default_owner[1], "读取结束后不应常驻默认 Schema")

-- 西文模式下 F4 与 Ctrl+` 必须放行给前台应用，不得打开选单或篡改 ascii_mode。
for _, open_key in ipairs({ "F4", "Control+grave" }) do
  switch_values.ascii_mode = true
  context:clear()
  assert(menu.processor.func(KeyEvent(open_key), processor_env) == 2,
    "西文模式不得呼出选单：" .. open_key)
  assert(context.input == "" and context:get_option("ascii_mode"),
    "西文模式按选单热键不得修改输入或中英状态：" .. open_key)
end
switch_values.ascii_mode = false

local segment = {
  start = 0,
  _end = 3,
  has_tag = function(_, tag) return tag == "schema_menu" end,
}
yielded = {}
menu.translator.func("hd", segment, translator_env)
assert(schema_reads == 2, "只检查筛选结果中的两套方案")
yielded = {}
menu.translator.func("hd", segment, translator_env)
assert(schema_reads == 2, "同一选单重复筛选不应再次打开方案")
assert(#yielded == 2 and yielded[1].text == "冰雪鹤道" and yielded[2].text == "冰雪鹮道",
  "翻译器必须按新名称声母筛选方案")
assert(yielded[1].preedit == "hd", "候选预编辑只能显示筛选字母")
yielded = {}
menu.translator.func("qqqq", segment, translator_env)
assert(#yielded == 0, "无匹配时不得回落普通候选")

yielded = {}
menu.processor.func(KeyEvent("Control+grave"), processor_env)
menu.translator.func("'", segment, translator_env)
assert(#yielded == #menu.entries + 1 and yielded[1].text == "方案选项", "空查询首项必须是方案选项，随后显示全部方案")
assert(yielded[2].preedit == "", "空查询不得显示内部菜单前缀")
selected_candidate = yielded[1]
context.select_notifier.callbacks[1](context)
assert(switch_values._auto_commit == false, "选项入口不能上屏")
context.select_notifier.callbacks[2](context)
assert(properties.snow_menu_options == "1" and context.input == "~~'", "首项进入当前方案选项")
yielded = {}
menu.translator.func("'", segment, translator_env)
assert(#yielded == 1 and yielded[1].text == "字词 → 单字", "子菜单必须读取实际方案开关")
selected_candidate = yielded[1]
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(switch_values.character and context.input == "" and properties.snow_menu_options == "", "选择单字应切换选项且不输出文字")

menu_switch_name = "ascii_mode"
menu_switch_states = { "中文", "西文" }
menu.processor.func(KeyEvent("Control+grave"), processor_env)
properties.snow_menu_options = "1"
yielded = {}
menu.translator.func("'", segment, translator_env)
assert(yielded[1].text == "中文 → 西文", "中英选项必须显示当前状态")
selected_candidate = yielded[1]
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(context:get_option("ascii_mode"), "通过方案选项切到西文必须生效")
switch_values.ascii_mode = false
-- 导出／导入是可重复的操作按钮；成功、失败与再次执行都不得上屏提示文字。
local function render_options()
  yielded = {}
  menu.translator.func("'", segment, translator_env)
  if properties.snow_menu_options == "1" then
    for _, candidate in ipairs(yielded) do assert(candidate.comment == "", "方案选项页暂不显示任何注释") end
  end
end
local function choose(index)
  selected_candidate = yielded[index]
  context.select_notifier.callbacks[1](context)
  assert(switch_values._auto_commit == false, "操作及结果候选必须禁止自动上屏")
  context.select_notifier.callbacks[2](context)
end

-- 两侧状态、一次性操作和多选开关共用声母筛选；精确匹配优先于子序列。
menu_switches = {
  { name = "character", states = { "字词", "单字" } },
  { name = "fixed_export", states = { "导出固顶", "导出固顶" } },
  { name = "fixed_import", states = { "导入固顶", "导入固顶" } },
  { name = "fixed_import_merge", states = { "覆盖导入", "并集导入" } },
  { name = "fixed_external", states = { "用户目录", "外部目录" } },
  { options = { "fluid", "popping", "test_mode" }, states = { "整句", "四顶", "顶功" } },
}
properties.snow_menu_options = "1"
translator_env.portable_platform = "linux"
translator_env.portable_desktop_dir = "/测试目录"
local function search_options(query)
  yielded = {}
  menu.translator.func("~~'" .. query, segment, translator_env)
end
search_options("qqqq")
assert(#yielded == 0 and next(translator_env.actions) == nil, "无匹配时不得显示或保留其他选项动作")
for _, case in ipairs({
  { "dz", "单字 → 字词" }, { "zc", "单字 → 字词" },
  { "dcgd", "导出固顶" }, { "DCGD", "导出固顶" },
  { "drgd", "导入固顶" }, { "drfs", "导入方式：覆盖导入 → 并集导入" },
  { "bjdr", "导入方式：覆盖导入 → 并集导入" },
  { "gdwjwz", "固顶文件位置：用户目录 → /测试目录" },
  { "wbml", "固顶文件位置：用户目录 → /测试目录" },
  { "zj", "整句 → 四顶" }, { "sd", "整句 → 四顶" }, { "dg", "整句 → 四顶" },
}) do
  search_options(case[1])
  assert(#yielded == 1 and yielded[1].text == case[2], "声母必须定位选项：" .. case[1])
  assert(yielded[1].preedit == case[1] and yielded[1].comment == "", "选项预编辑显示查询，注释保持为空")
end
search_options("dr")
assert(#yielded == 2 and yielded[1].text == "导入固顶" and yielded[2].text:find("导入方式", 1, true),
  "无精确匹配时按原顺序显示全部声母子序列匹配")
search_options("dg")
choose(1)
assert(switch_values.popping and not switch_values.fluid and not switch_values.test_mode and context.input == "",
  "筛选后选择多选开关仍按原规则切到下一状态且不上屏")
properties.snow_menu_options = "1"
search_options("dz")
choose(1)
assert(not switch_values.character and context.input == "" and properties.snow_menu_options == "",
  "筛选后选择二态开关必须切换且关闭选项页")
properties.snow_menu_options = "1"
context.input = "~~'"
for char in ("dcgd"):gmatch(".") do menu.processor.func(KeyEvent(char), processor_env) end
yielded = {}
menu.translator.func(context.input, segment, translator_env)
assert(#yielded == 1 and yielded[1].text == "导出固顶", "选项页按键输入必须实际驱动过滤")
for _ = 1, 4 do menu.processor.func(KeyEvent("BackSpace"), processor_env) end
yielded = {}
menu.translator.func(context.input, segment, translator_env)
assert(#yielded == 6 and properties.snow_menu_options == "1", "删空查询恢复完整选项，仍留在选项页")
menu_switches = nil
switch_values.popping = nil
translator_env.portable_desktop_dir = nil
translator_env.portable_platform = nil

for _, action in ipairs({ "fixed_export", "fixed_import" }) do
  local verb = action == "fixed_export" and "导出" or "导入"
  menu_switch_name = action
  menu_switch_states = { verb .. "固顶", verb .. "固顶" }
  properties.snow_menu_options = "1"
  local attempts = 0
  portable_handler = function(key, value)
    if key ~= action or not value then return end
    attempts = attempts + 1
    switch_values[key] = false
    properties.snow_fixed_portable_result = attempts == 1 and "success" or "failure"
    properties.snow_fixed_portable_status = attempts == 1 and "文件位置：测试.tsv" or "无法写入文件"
  end
  search_options(action == "fixed_export" and "dcgd" or "drgd")
  assert(#yielded == 1 and yielded[1].text == verb .. "固顶", "操作入口不能显示状态转换或假成功")
  choose(1)
  render_options()
  assert(context.input == "~~'" and properties.snow_menu_options == "fixed_result")
  assert(yielded[1].text == "固顶" .. verb .. "成功" and yielded[1].comment == "文件位置：测试.tsv")
  assert(yielded[1].preedit == "" and yielded[2].text == "再次" .. verb .. "固顶")
  choose(2)
  render_options()
  assert(attempts == 2 and yielded[1].text == "固顶" .. verb .. "失败" and yielded[1].comment == "无法写入文件")
  choose(3)
  render_options()
  assert(properties.snow_menu_options == "1" and yielded[1].text == verb .. "固顶", "返回后仍是可执行入口")
  portable_handler = nil
  choose(1)
  render_options()
  assert(yielded[1].text == "固顶" .. verb .. "失败" and yielded[1].comment:find("不可用", 1, true),
    "没有操作处理器时不能沿用旧成功结果")
  choose(3)
end
portable_handler = nil
menu_switch_name = "fixed_import_merge"
menu_switch_states = { "覆盖导入", "并集导入" }
switch_values.fixed_import_merge = true
properties.snow_menu_options = "1"
render_options()
assert(yielded[1].text == "导入方式：并集导入 → 覆盖导入")
choose(1)
assert(not switch_values.fixed_import_merge, "导入方式必须保留真实的开关语义")
menu_switch_name = "fixed_external"
menu_switch_states = { "用户目录", "外部目录" }
properties.snow_menu_options = "1"
translator_env.portable_user_dir = "/用户目录"
translator_env.portable_platform = "linux"
translator_env.portable_desktop_dir = "/桌面路径"
render_options()
assert(yielded[1].text == "固顶文件位置：用户目录 → /桌面路径")
choose(1)
render_options()
assert(switch_values.fixed_external and properties.snow_menu_options == "1", "切换目录后留在方案选项，不执行导入导出")
assert(yielded[1].text == "固顶文件位置：/桌面路径 → 用户目录")
translator_env.fixed_export_dir = "/自定义路径"
render_options()
assert(#yielded == 1 and yielded[1].text == "固顶文件位置：/自定义路径 → 用户目录")
choose(1)
render_options()
assert(yielded[1].text == "固顶文件位置：用户目录 → /自定义路径", "路径直接写入选项，仍只有两档")
translator_env.portable_user_dir = nil
translator_env.portable_desktop_dir = nil
translator_env.fixed_export_dir = "../无效路径"
render_options()
assert(yielded[1].text:find("目录无效", 1, true))
translator_env.portable_platform = nil
translator_env.fixed_export_dir = nil
menu.processor.func(KeyEvent("Escape"), processor_env)

menu_switch_name = "character"
menu_switch_states = { "字词", "单字" }

menu.processor.func(KeyEvent("Control+grave"), processor_env)
selected_candidate = Candidate("schema_menu", 0, 3, "冰雪清韵", "")
context.input = "~~'bxqy"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == "snow_qingyun" and context.input == "",
  "选择候选必须清空菜单并切换方案")

yielded = {}
menu.translator.func("dtld", segment, translator_env)
assert(#yielded == 1 and yielded[1].text == "冰雪莲道", "带调莲道必须可被筛选")
assert(yielded[1].comment == "21²5⁴ 带调兰道 字词均衡", "已部署莲道必须显示方案说明")
selected_schema = nil
selected_candidate = yielded[1]
context.input = "~~'dtld"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == "snow_liandao" and context.input == "",
  "选择冰雪莲道必须切换到实际带调方案")

selected_schema = nil
selected_candidate = Candidate("schema_menu", 0, 3, "冰雪兰道", "")
context.input = "~~'lfjd"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == nil and context.input == "", "选择当前方案只能关闭选单")
menu.translator.fini(translator_env)
assert(#context.update_notifier.callbacks == 0, "销毁翻译器必须断开模式恢复回调")

-- 源方案在菜单中可见但尚未部署：保留提示，不得切换空 Schema 或上屏方案名。
unavailable_schemas.snow_huandao = true
local missing_env = { engine = engine }
menu.translator.init(missing_env)
yielded = {}
menu.translator.func("dthd", segment, missing_env)
assert(#yielded == 1 and yielded[1].text == "冰雪鹮道")
assert(yielded[1].comment == "未部署：请加入方案列表后重新部署")
selected_schema = nil
selected_candidate = yielded[1]
context.input = "~~'dthd"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == nil and context.input == "", "未部署方案不得替换当前有效引擎")
menu.translator.fini(missing_env)

-- 显示时存在的部署产物若随后失效，选择时仍不能切到空方案。
unavailable_schemas.snow_huandao = nil
local stale_env = { engine = engine }
menu.translator.init(stale_env)
yielded = {}
menu.translator.func("dthd", segment, stale_env)
assert(stale_env.available_schemas.snow_huandao)
unavailable_schemas.snow_huandao = true
selected_schema = nil
selected_candidate = Candidate("schema_menu", 0, 3, "冰雪鹮道", "")
context.input = "~~'dthd"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == nil and context.input == "", "切换前必须再次检查已编译方案")
menu.translator.fini(stale_env)

-- 用户只启用四拼：其他方案即使有历史编译产物，也必须禁用。
unavailable_schemas.snow_huandao = nil
schema_list = { { schema = "snow_sipin" } }
local single_env = { engine = engine }
menu.translator.init(single_env)
yielded = {}
menu.translator.func("dthd", segment, single_env)
assert(#yielded == 1 and yielded[1].comment == "未启用：请加入方案列表后重新部署")
selected_schema = nil
selected_candidate = yielded[1]
context.input = "~~'dthd"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == nil and context.input == "", "旧编译产物不得绕过当前方案列表")
yielded = {}
menu.translator.func("dyjcw", segment, single_env)
assert(#yielded == 1 and yielded[1].text == "冰雪四拼" and yielded[1].comment == expected[7][3])
selected_candidate = yielded[1]
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == "snow_sipin", "当前启用的四拼仍可正常选择")
menu.translator.fini(single_env)

-- 菜单打开后移出列表，必须在确认时再次拦截。
schema_list = { { schema = "snow_huandao" } }
local removed_env = { engine = engine }
menu.translator.init(removed_env)
yielded = {}
menu.translator.func("dthd", segment, removed_env)
assert(removed_env.available_schemas.snow_huandao)
schema_list = { { schema = "snow_sipin" } }
selected_schema = nil
selected_candidate = Candidate("schema_menu", 0, 3, "冰雪鹮道", "")
context.input = "~~'dthd"
context.select_notifier.callbacks[1](context)
context.select_notifier.callbacks[2](context)
assert(selected_schema == nil and context.input == "", "确认时不得选择已移出列表的方案")
menu.translator.fini(removed_env)

-- 和原生 switcher 一样尊重 schema_list 的 case 条件。
schema_list = { { schema = "snow_huandao", case = { "mode/experimental" } } }
local conditional_env = { engine = engine }
menu.translator.init(conditional_env)
yielded = {}
menu.translator.func("dthd", segment, conditional_env)
assert(not conditional_env.available_schemas.snow_huandao, "未满足 case 条件的方案不能启用")
menu.translator.fini(conditional_env)
modes["mode/experimental"] = true
menu.translator.init(conditional_env)
yielded = {}
menu.translator.func("dthd", segment, conditional_env)
assert(conditional_env.available_schemas.snow_huandao, "满足 case 条件的方案必须可选")
menu.translator.fini(conditional_env)

schema_list = {}
local empty_env = { engine = engine }
menu.translator.init(empty_env)
yielded = {}
menu.translator.func("dthd", segment, empty_env)
assert(next(empty_env.available_schemas) == nil, "空列表不能回退到全部旧编译方案")
menu.translator.fini(empty_env)

print("schema_menu.test.lua: ok")
