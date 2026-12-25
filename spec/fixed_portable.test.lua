-- 便携增量固顶镜像、用户目录统一交换路径、方案选项触发导出／导入（并集／覆盖开关＋强制增量备份）回归测试。
package.path = "./lua/?.lua;" .. package.path

local sep = package.config:sub(1, 1)
local fixture = os.getenv("SNOW_FIXED_TEST_DIR")
local tmp_root = fixture or ("/tmp/snow_fixed_portable_test_" .. tostring(os.time()) .. "_" .. tostring(math.random(100000, 999999)))
local user_dir = tmp_root .. sep .. "user"
local custom_export_dir = tmp_root .. sep .. "custom_export"

local function read_all(path)
  local f = io.open(path, "rb")
  if not f then return nil end
  local c = f:read("*a")
  f:close()
  return c
end

local function write_all(path, content)
  local f = assert(io.open(path, "wb"))
  f:write(content)
  f:close()
end

if not fixture then
  assert(sep == "/", "Set SNOW_FIXED_TEST_DIR to a fresh directory containing user and custom_export")
  assert(os.execute("mkdir " .. tmp_root .. " && mkdir " .. user_dir .. " " .. custom_export_dir))
end

local ok_all, err_all = pcall(function()
  rime_api = {
    get_user_data_dir = function() return "." end,
    regex_match = function() return false end,
  }

  Candidate = function(kind, start, finish, text, comment)
    return {
      type = kind,
      _start = start,
      _end = finish,
      text = text,
      comment = comment or "",
      preedit = "",
      quality = 0,
      get_genuine = function(self) return self end,
    }
  end

  KeyEvent = function(repr)
    return {
      repr = repr,
      eq = function(self, other) return other and self.repr == other.repr end,
      release = function() return false end,
      ctrl = function() return false end,
      alt = function() return false end,
      super = function() return false end,
      keycode = 0,
    }
  end

  local mem_db = {
    store = {},
    loaded = function() return true end,
    open = function() return true end,
    close = function() end,
    update = function(self, k, v) self.store[k] = v end,
    query = function(self, prefix)
      local keys = {}
      for k in pairs(self.store) do
        if k:sub(1, #prefix) == prefix then keys[#keys + 1] = k end
      end
      table.sort(keys)
      local i = 0
      return {
        iter = function()
          return function()
            i = i + 1
            local k = keys[i]
            if k then return k, self.store[k] end
          end
        end,
      }
    end,
  }
  LevelDb = function() return mem_db end

  local snow = require "snow.snow"
  snow.errorf = function() end
  local short_codes = require "snow.short_codes"
  local fixed_portable = require "snow.fixed_portable"
  local user_dict = require "snow.user_dict"
  local hint = require "snow.hint"

  local opts = { popping = true, fixed_import_merge = true }
  local props = { shape_input = "", shape_status = "" }
  local option_listeners = {}
  local selected = nil
  local segment = {
    start = 0,
    _end = 0,
    selected_index = 0,
    has_tag = function(_, tag) return tag == "abc" end,
    get_candidate_at = function() return selected end,
  }
  local context
  context = {
    input = "",
    caret_pos = 0,
    composition = {
      toSegmentation = function() return { back = function() return segment end } end,
    },
    get_option = function(_, name) return opts[name] == true end,
    set_option = function(_, name, val)
      opts[name] = val
      for _, cb in ipairs(option_listeners) do
        cb(context, name)
      end
    end,
    get_property = function(_, name) return props[name] or "" end,
    set_property = function(_, name, val) props[name] = val end,
    get_selected_candidate = function() return selected end,
    refresh_non_confirmed_composition = function() end,
    clear = function() end,
    commit_notifier = { connect = function() return { disconnect = function() end } end },
    property_update_notifier = { connect = function() return { disconnect = function() end } end },
    unhandled_key_notifier = { connect = function() return { disconnect = function() end } end },
    option_update_notifier = {
      connect = function(_, cb)
        option_listeners[#option_listeners + 1] = cb
        local idx = #option_listeners
        return {
          disconnect = function()
            option_listeners[idx] = function() end
          end,
        }
      end,
    },
  }
  local cfg_values = {
    ["word_length/layout"] = "21x21",
    ["translator/enable_schema_user_dict"] = true,
    ["translator/user_dict_name"] = "snow_liandao_portable_test",
    ["menu/page_size"] = 5,
  }
  local config = {
    get_string = function(_, key)
      local v = cfg_values[key]
      return type(v) == "string" and v or nil
    end,
    get_bool = function(_, key) return cfg_values[key] == true end,
    get_int = function(_, key)
      local v = cfg_values[key]
      return type(v) == "number" and v or nil
    end,
  }
  local engine = {
    context = context,
    schema = { schema_id = "snow_liandao", config = config },
  }

  short_codes.reset_cache()
  local ud_env = { engine = engine, portable_user_dir = user_dir }
  local hint_env = { engine = engine }
  user_dict.init(ud_env)
  hint.init(hint_env)

  -- 默认交换路径应统一落在 Rime 用户目录（不再指向桌面）
  local exchange_path = user_dir .. sep .. "snow_liandao.user_fixed.tsv"
  assert(fixed_portable.exchange_path(ud_env) == exchange_path, "默认交换路径应为用户目录 <schema>.user_fixed.tsv")
  assert(ud_env.export_fixed_key == nil and ud_env.import_fixed_key == nil, "默认不应占用导出／导入快捷键")

  -- 1. 做出三项自定义修改：di -> 电, dia -> 地图, hav 取消固顶
  context.input = "d"; segment._end = 1; props.shape_input = "i"
  selected = Candidate("phrase", 0, 1, "电", ""); segment.selected_index = 19
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  context.input = "d"; segment._end = 1; props.shape_input = "ia"
  selected = Candidate("sbb_word", 0, 1, "地图", ""); segment.selected_index = 4
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  context.input = "h"; segment._end = 1; props.shape_input = "av"
  selected = Candidate("sbb_word", 0, 1, "合法", "📌"); segment.selected_index = 0
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  -- 验证用户目录实时增量镜像自动生成
  local mirror = assert(read_all(exchange_path), "应自动生成实时增量镜像")
  assert(mirror:find("# snow-user-fixed v1", 1, true))
  assert(mirror:find("# schema: snow_liandao", 1, true))
  assert(mirror:find("di\t电", 1, true))
  assert(mirror:find("dia\t地图", 1, true))
  assert(mirror:find("hav\t∅", 1, true))

  -- 默认不响应旧桌面快捷键 Ctrl+Alt+. / Ctrl+Alt+,
  context.input = ""; segment._end = 0; props.shape_input = ""; selected = nil
  assert(user_dict.func(KeyEvent("Control+Alt+period"), ud_env) == snow.kNoop)
  assert(user_dict.func(KeyEvent("Control+Alt+comma"), ud_env) == snow.kNoop)

  -- 2. 通过方案选项 fixed_export 触发导出并自动复位
  write_all(exchange_path, "placeholder")
  context:set_option("fixed_export", true)
  assert(opts.fixed_export == false, "fixed_export 执行后必须自动复位为 false")
  assert(props.snow_fixed_portable_result == "success", "成功结果不能由开关状态代替")
  local exported = assert(read_all(exchange_path), "方案选项导出后应写入用户目录交换文件")
  assert(exported == mirror, "方案选项导出内容应与当前 LevelDB 净增量一致")
  write_all(exchange_path, "stale")
  context:set_option("fixed_export", true)
  assert(opts.fixed_export == false and read_all(exchange_path) == exported, "再次导出必须重新写出文件并复位")

  -- 失败及 Lua 异常也必须清除上次成功结果、释放执行锁，允许修复后重试。
  local saved_db = ud_env.user_dict
  ud_env.user_dict = nil
  context:set_option("fixed_export", true)
  assert(opts.fixed_export == false and props.snow_fixed_portable_result == "failure")
  assert(props.snow_fixed_portable_status:find("不可用", 1, true))
  ud_env.user_dict = saved_db
  local saved_export = fixed_portable.export_file
  fixed_portable.export_file = function() error("模拟导出异常") end
  context:set_option("fixed_export", true)
  assert(opts.fixed_export == false and not ud_env.running_portable_action)
  assert(props.snow_fixed_portable_result == "failure" and props.snow_fixed_portable_status:find("模拟导出异常", 1, true))
  fixed_portable.export_file = saved_export
  context:set_option("fixed_export", true)
  assert(props.snow_fixed_portable_result == "success" and opts.fixed_export == false, "异常后应可再次导出")

  -- 3. 严格校验拒绝非法交换文件（不改现有固顶，且选项仍自动复位）
  write_all(exchange_path, "# snow-user-fixed v1\n# schema: snow_landao\ndia\t待遇\n")
  context:set_option("fixed_import", true)
  assert(opts.fixed_import == false, "校验失败后 fixed_import 也应复位为 false")
  assert(props.snow_fixed_portable_result == "failure" and props.snow_fixed_portable_action == "fixed_import")
  assert(props.snow_fixed_portable_status:find("方案不匹配", 1, true))
  assert(short_codes.resolve(ud_env).sbb_by_code.dia == "地图", "校验失败不得修改现有固顶")

  write_all(exchange_path, "dia\t待遇\n")
  context:set_option("fixed_import", true)
  assert(props.snow_fixed_portable_status:find("缺少合法文件头", 1, true))
  assert(short_codes.resolve(ud_env).sbb_by_code.dia == "地图")

  -- 4. 覆盖导入模式（fixed_import_merge = false）：即使用户已直接覆写 <user_dir>/<schema>.user_fixed.tsv，
  --    导入前仍必须从实时 LevelDB 增量备份旧固顶，再整套替换
  write_all(exchange_path, "# snow-user-fixed v1\n# schema: snow_liandao\ndia\t待遇\nbva\t表达\n")
  opts.fixed_import_merge = false
  context:set_option("fixed_import", true)
  assert(opts.fixed_import == false)
  assert(props.snow_fixed_portable_status:find("覆盖导入", 1, true))

  -- 验证导入前强制从 LevelDB 备份了旧固顶（含 di/dia/hav，而非被覆写后的交换文件内容）
  local prev1 = assert(read_all(user_dir .. sep .. "snow_liandao.user_fixed.prev.tsv"), "覆盖导入前必须先备份旧镜像")
  assert(prev1 == mirror, "旧镜像备份应完整保留导入前 LevelDB 中的增量（di/dia/hav）")

  -- 验证覆盖结果与热刷新联动
  local st1 = short_codes.resolve(ud_env)
  assert(st1.sbb_by_code.dia == "待遇", "覆盖导入后 dia 应变为「待遇」")
  assert(st1.sbb_by_code.bva == "表达", "覆盖导入后 bva 应变为「表达」")
  assert(st1.short_codes["但"] == "di" and st1.short_codes["电"] == nil, "覆盖导入应清空未列出的本地 di 覆盖")
  assert(st1.sbb_by_code.hav == "合法", "覆盖导入应恢复未列出的 hav 默认固顶")
  assert(st1.reverse_630["待遇"] == "dia" and st1.reverse_630["地图"] == nil, "630 注释反向表应同步刷新")

  -- 5. 默认并集导入（fixed_import_merge = true）：同样先从 LevelDB 增量备份，再按码取并集，并回写合并后的镜像
  write_all(exchange_path, "# snow-user-fixed v1\n# schema: snow_liandao\ndi\t电\ndia\t地图\n")
  opts.fixed_import_merge = true
  context:set_option("fixed_import", true)
  assert(opts.fixed_import == false)
  assert(props.snow_fixed_portable_status:find("并集导入", 1, true))

  local prev2 = assert(read_all(user_dir .. sep .. "snow_liandao.user_fixed.prev.tsv"))
  assert(prev2:find("bva\t表达", 1, true) and prev2:find("dia\t待遇", 1, true), "并集导入前同样必须先增量备份当前固顶")

  local st2 = short_codes.resolve(ud_env)
  assert(st2.sbb_by_code.bva == "表达", "并集导入必须保留本地未冲突的 bva=表达")
  assert(st2.short_codes["电"] == "di" and st2.short_codes["但"] == nil, "并集导入应合入 di=电")
  assert(st2.sbb_by_code.dia == "地图", "并集导入同码冲突以导入文件 dia=地图 为准")
  local merged_mirror = assert(read_all(exchange_path))
  assert(merged_mirror:find("bva\t表达", 1, true) and merged_mirror:find("di\t电", 1, true) and merged_mirror:find("dia\t地图", 1, true),
    "并集导入后用户目录镜像应同步为合并后的完整净增量")

  -- 6. 跨官方版本升级兼容 + 从旧镜像（prev1）覆盖回滚的幂等性
  ud_env.dict = setmetatable({ dia = "当中" }, { __index = ud_env.dict })
  write_all(exchange_path, prev1)
  opts.fixed_import_merge = false
  context:set_option("fixed_import", true)
  local st3 = short_codes.resolve(ud_env)
  assert(st3.sbb_by_code.dia == "地图", "即使官方默认 dia 已变，导入增量仍稳定固顶「地图」")
  assert(st3.short_codes["电"] == "di", "回滚后应恢复 di=电")
  assert(st3.sbb_by_code.hav == nil, "回滚后应恢复 hav 屏蔽状态")
  assert(st3.sbb_by_code.bva == "比较", "覆盖回滚后 bva 应回到官方默认「比较」")

  -- 7. 验证 custom.yaml 显式配置 fixed_export_dir + 自定义快捷键仍可正常工作
  user_dict.fini(ud_env)
  cfg_values["translator/fixed_export_dir"] = custom_export_dir
  cfg_values["translator/export_fixed_key"] = "Control+Alt+period"
  cfg_values["translator/import_fixed_key"] = "Control+Alt+comma"
  local custom_env = { engine = engine, portable_user_dir = user_dir }
  user_dict.init(custom_env)
  assert(user_dict.func(KeyEvent("Control+Alt+period"), custom_env) == snow.kAccepted)
  local custom_path = custom_export_dir .. sep .. "snow_liandao.user_fixed.tsv"
  local custom_exported = assert(read_all(custom_path), "显式配置 fixed_export_dir 时应导出到自定义目录")
  assert(custom_exported:find("dia\t地图", 1, true))
  write_all(custom_path, "# snow-user-fixed v1\n# schema: snow_liandao\nbva\t表达\n")
  opts.fixed_import_merge = true
  assert(user_dict.func(KeyEvent("Control+Alt+comma"), custom_env) == snow.kAccepted)
  assert(short_codes.resolve(custom_env).sbb_by_code.bva == "表达", "显式配置快捷键应支持并集导入")
  local external_data = read_all(custom_path)
  context:set_option(fixed_portable.user_dir_option, true)
  assert(fixed_portable.exchange_path(custom_env) == exchange_path)
  assert(user_dict.func(KeyEvent("Control+Alt+period"), custom_env) == snow.kAccepted)
  assert(read_all(custom_path) == external_data and read_all(exchange_path):find("bva\t表达", 1, true))
  write_all(exchange_path, "# snow-user-fixed v1\n# schema: snow_liandao\nbva\t比较\n")
  assert(user_dict.func(KeyEvent("Control+Alt+comma"), custom_env) == snow.kAccepted)
  assert(short_codes.resolve(custom_env).sbb_by_code.bva == "比较" and read_all(custom_path) == external_data)
  context:set_option(fixed_portable.user_dir_option, false)
  assert(fixed_portable.exchange_path(custom_env) == custom_path)
  assert(fixed_portable.mirror_path(custom_env) == exchange_path)
  local mirror_before = read_all(exchange_path)
  for _, invalid in ipairs({ "../escape", "C:relative", "\\\\server\\share", "//host/share",
      custom_export_dir .. "/../user", custom_export_dir .. "\n", custom_export_dir .. "\0suffix" }) do
    cfg_values["translator/fixed_export_dir"] = invalid
    local ok, err = fixed_portable.export_file(custom_env)
    assert(not ok and err:find("目录无效", 1, true))
    ok, err = fixed_portable.import_file(custom_env, false)
    assert(not ok and err:find("目录无效", 1, true))
    assert(read_all(exchange_path) == mirror_before and read_all(custom_path) == external_data)
  end
  user_dict.fini(custom_env)

  -- 8. 验证非 21×21 方案（如冰雪四拼）同样共享默认用户目录交换路径与并集导入
  cfg_values["translator/fixed_export_dir"] = nil
  local sp_db = {
    store = {},
    loaded = function() return true end,
    open = function() return true end,
    close = function() end,
    update = function(self, k, v) self.store[k] = v end,
    query = function(self, prefix)
      local keys = {}
      for k in pairs(self.store) do
        if k:sub(1, #prefix) == prefix then keys[#keys + 1] = k end
      end
      table.sort(keys)
      local i = 0
      return {
        iter = function()
          return function()
            i = i + 1
            local k = keys[i]
            if k then return k, self.store[k] end
          end
        end,
      }
    end,
  }
  local sp_env = {
    engine = {
      context = context,
      schema = { schema_id = "snow_sipin", config = config },
    },
    dict = { b = "不", w = "我" },
    user_dict = sp_db,
    user_dict_name = "snow_sipin_portable_test",
    portable_user_dir = user_dir,
  }
  local sp_epoch = snow.epoch()
  sp_db:update(snow.key("b", "把"), snow.format(snow.encode(sp_epoch, 1)))
  local ok_sp, _, count_sp = fixed_portable.export_file(sp_env)
  assert(ok_sp and count_sp == 1, "四拼应正常导出 1 条增量")
  write_all(user_dir .. sep .. "snow_sipin.user_fixed.tsv", "# snow-user-fixed v1\n# schema: snow_sipin\nw\t为\n")
  local ok_imp = fixed_portable.import_file(sp_env, true)
  assert(ok_imp, "四拼并集导入应成功")
  local sp_ser, sp_cnt = fixed_portable.serialize(sp_env)
  assert(sp_cnt == 2 and sp_ser:find("b\t把", 1, true) and sp_ser:find("w\t为", 1, true), "四拼并集导入应同时保留 b=把 与合入 w=为")

  -- 9. 验证严格解析边界（UTF-8 BOM + CRLF 兼容、空文件、缺 schema、重复编码、非法编码、超上限候选、缺文件）
  local parsed_bom, err_bom = fixed_portable.parse("\239\187\191# snow-user-fixed v1\r\n# schema: snow_liandao\r\ndia\t待遇\r\n", "snow_liandao")
  assert(parsed_bom and #parsed_bom == 1 and parsed_bom[1].code == "dia" and parsed_bom[1].words[1] == "待遇",
    "应兼容 Windows 记事本保存的 UTF-8 BOM + CRLF：" .. tostring(err_bom))

  local bad_cases = {
    { "", "文件为空" },
    { "# snow-user-fixed v1\ndia\t待遇\n", "缺少 # schema:" },
    { "# snow-user-fixed v1\n# schema: snow_liandao\ndia\t地图\ndia\t待遇\n", "重复编码" },
    { "# snow-user-fixed v1\n# schema: snow_liandao\n" .. string.rep("a", 33) .. "\t待遇\n", "编码非法" },
    { "# snow-user-fixed v1\n# schema: snow_liandao\ndia\t" .. string.rep("词 ", snow.MAX_INDEX + 1) .. "\n", "候选数量非法" },
  }
  for _, bc in ipairs(bad_cases) do
    local parsed_bad, err_bad = fixed_portable.parse(bc[1], "snow_liandao")
    assert(parsed_bad == nil and err_bad and err_bad:find(bc[2], 1, true),
      "应拒绝非法内容（期望命中「" .. bc[2] .. "」，实际 " .. tostring(err_bad) .. "）")
  end

  local missing_env = {
    engine = {
      context = context,
      schema = { schema_id = "snow_missing_case", config = config },
    },
    dict = {},
    user_dict = sp_db,
    user_dict_name = "snow_missing_case_test",
    portable_user_dir = user_dir,
  }
  local ok_miss, msg_miss = fixed_portable.import_file(missing_env, true)
  assert(not ok_miss and msg_miss:find("未找到固顶文件", 1, true), "缺失交换文件时应明确提示并拒绝导入")

  -- 10. 备份失败必须中止导入，绝不修改 LevelDB
  local bad_bak_dir = tmp_root .. sep .. "no_such_dir" .. sep .. "nested"
  local abort_db = {
    store = { [snow.key("b", "把")] = snow.format(snow.encode(sp_epoch, 1)) },
    loaded = function() return true end,
    open = function() return true end,
    close = function() end,
    update = function(self, k, v) self.store[k] = v end,
    query = sp_db.query,
  }
  write_all(custom_export_dir .. sep .. "snow_sipin.user_fixed.tsv", "# snow-user-fixed v1\n# schema: snow_sipin\nw\t为\n")
  local abort_env = {
    engine = {
      context = context,
      schema = { schema_id = "snow_sipin", config = config },
    },
    dict = { b = "不", w = "我" },
    user_dict = abort_db,
    user_dict_name = "snow_sipin_abort_test",
    portable_user_dir = bad_bak_dir,
    fixed_export_dir = custom_export_dir,
  }
  local ok_abort, msg_abort = fixed_portable.import_file(abort_env, false)
  assert(not ok_abort and msg_abort:find("旧固顶增量备份失败，已中止导入", 1, true),
    "备份失败时必须中止导入：" .. tostring(msg_abort))
  local original_open = io.open
  io.open = function(path, mode)
    if mode == "wb" and path:find(".user_fixed.bak.", 1, true) then
      return { write = function() return true end, close = function() return nil, "disk full" end }
    end
    return original_open(path, mode)
  end
  for _, merge in ipairs({ true, false }) do
    local imported, message = fixed_portable.import_file(abort_env, merge)
    assert(not imported and message:find("disk full", 1, true), "关闭备份文件失败也必须中止导入")
  end
  io.open = original_open
  local after_abort_ser, after_abort_cnt = fixed_portable.serialize(abort_env)
  assert(after_abort_cnt == 1 and after_abort_ser:find("b\t把", 1, true) and not after_abort_ser:find("w\t为", 1, true),
    "备份失败中止后 LevelDB 不得发生任何修改")

  -- 11. 同秒连续两次导入应自动生成不覆写的备份后缀（.bak.<ts>-1.tsv）
  local ok_b1, _, _, bak1 = fixed_portable.import_file(sp_env, true)
  local ok_b2, _, _, bak2 = fixed_portable.import_file(sp_env, true)
  assert(ok_b1 and ok_b2 and bak1 and bak2 and bak1 ~= bak2,
    "连续两次导入必须生成各自独立的历史备份文件：" .. tostring(bak1) .. " vs " .. tostring(bak2))

  -- 12. 21×26（冰雪鹤拼）便携导出／并集导入后，shortcut_priority 与单键 shenyun_hint 必须同步热刷新
  local shortcut_priority = require "snow.shortcut_priority"
  local shenyun_hint = require "snow.shenyun_hint"
  local hp_db = {
    store = {},
    loaded = function() return true end,
    open = function() return true end,
    close = function() end,
    update = function(self, k, v) self.store[k] = v end,
    query = sp_db.query,
  }
  local prev_leveldb = LevelDb
  LevelDb = function() return hp_db end
  short_codes.reset_cache()
  local hp_cfg_values = {
    ["word_length/layout"] = "21x26",
    ["translator/enable_schema_user_dict"] = true,
    ["translator/user_dict_name"] = "snow_hepin_portable_test",
    ["translator/shenyun_initial_keys"] = "bpmfdtnlgkhjqwvxrzcsy",
    ["speller/initials"] = "bpmfdtnlgkhjqwvxrzcsy",
    ["menu/page_size"] = 6,
  }
  local hp_config = {
    get_string = function(_, key)
      local v = hp_cfg_values[key]
      return type(v) == "string" and v or nil
    end,
    get_bool = function(_, key) return hp_cfg_values[key] == true end,
    get_int = function(_, key)
      local v = hp_cfg_values[key]
      return type(v) == "number" and v or nil
    end,
  }
  local hp_engine = {
    context = context,
    schema = { schema_id = "snow_hepin", config = hp_config },
  }
  local hp_ud_env = { engine = hp_engine, portable_user_dir = user_dir }
  local hp_sp_env = { engine = hp_engine }
  local hp_sh_env = { engine = hp_engine }
  user_dict.init(hp_ud_env)
  shortcut_priority.init(hp_sp_env)
  shenyun_hint.init(hp_sh_env)

  -- 导入 SS（df -> 豆腐）与 SSB（dfa -> 地区）覆盖
  write_all(user_dir .. sep .. "snow_hepin.user_fixed.tsv",
    "# snow-user-fixed v1\n# schema: snow_hepin\ndf\t豆腐\ndfa\t地区\n")
  opts.fixed_import_merge = true
  context:set_option("fixed_import", true)
  assert(opts.fixed_import == false)

  -- 验证 shortcut_priority 动态归属已热刷新（df -> 豆腐，dfa -> 地区）
  local hp_resolved = shortcut_priority.resolve(hp_sp_env)
  assert(hp_resolved.words["豆腐"] == "df" and hp_resolved.words["地方"] == nil, "鹤拼导入后 shortcut_priority 应同步将「豆腐」归属到 df")
  assert(hp_resolved.words["地区"] == "dfa" and hp_resolved.words["对方"] == nil, "鹤拼导入后 shortcut_priority 应同步将「地区」归属到 dfa")

  -- 验证单键 d 的 shenyun_hint 预览同步热刷新为「豆腐」
  context.input = "d"; segment.start = 0; segment._end = 1
  local hp_hints = {}
  local hp_emitted = false
  yield = function(c) hp_hints[#hp_hints + 1] = c end
  shenyun_hint.func({
    iter = function()
      return function()
        if hp_emitted then return nil end
        hp_emitted = true
        return Candidate("phrase", 0, 1, "的", "")
      end
    end,
  }, hp_sh_env)
  local saw_doufu = false
  for _, c in ipairs(hp_hints) do
    if c.comment == "声声 Df" and c.text == "豆腐" then saw_doufu = true end
  end
  assert(saw_doufu, "鹤拼导入后单键声声提示 Df 应同步热刷新为「豆腐」")

  -- 13. 验证 reset_key 同样自动同步实时镜像
  context.input = "df"; segment.start = 0; segment._end = 2
  selected = Candidate("initial_pair", 0, 2, "豆腐", "📌"); segment.selected_index = 0
  assert(user_dict.func(KeyEvent("Control+backslash"), hp_ud_env) == snow.kAccepted)
  local hp_after_reset = assert(read_all(user_dir .. sep .. "snow_hepin.user_fixed.tsv"))
  assert(not hp_after_reset:find("df\t豆腐", 1, true) and hp_after_reset:find("dfa\t地区", 1, true),
    "重置 df 后实时镜像应同步移除 df 覆盖并保留 dfa 覆盖")

  user_dict.fini(hp_ud_env)
  shortcut_priority.fini(hp_sp_env)
  shenyun_hint.fini(hp_sh_env)
  LevelDb = prev_leveldb

  hint.fini(hint_env)
end)

if not fixture then
  assert(tmp_root:match("^/tmp/snow_fixed_portable_test_%d+_%d+$"))
  os.execute("rm -rf " .. tmp_root)
end
if not ok_all then error(err_all) end
print("fixed_portable.test.lua: unified user_dir exchange, option triggers, strict validation, BOM/CRLF, backup abort, 21x26 hot sync & mirror sync passed")
