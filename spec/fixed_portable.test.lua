-- 便携增量固顶镜像、用户目录统一交换路径、方案选项触发导出／导入（并集／覆盖开关＋强制增量备份）回归测试。
package.path = "./lua/?.lua;" .. package.path

local sep = package.config:sub(1, 1)
local tmp_root = (os.getenv("TEMP") or os.getenv("TMP") or "/tmp")
  .. sep .. "snow_fixed_portable_test_" .. tostring(os.time()) .. "_" .. tostring(math.random(100000, 999999))
local user_dir = tmp_root .. sep .. "user"
local custom_export_dir = tmp_root .. sep .. "custom_export"

local function mkdir_p(dir)
  if sep == "\\" then
    os.execute(string.format('powershell -NoProfile -Command "New-Item -ItemType Directory -Force -Path \'%s\' | Out-Null"', dir))
  else
    os.execute(string.format('mkdir -p "%s"', dir))
  end
end

local function rmdir_rf(dir)
  if sep == "\\" then
    os.execute(string.format('powershell -NoProfile -Command "Remove-Item -Recurse -Force -ErrorAction SilentlyContinue -Path \'%s\'"', dir))
  else
    os.execute(string.format('rm -rf "%s"', dir))
  end
end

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

mkdir_p(user_dir)
mkdir_p(custom_export_dir)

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
  local exported = assert(read_all(exchange_path), "方案选项导出后应写入用户目录交换文件")
  assert(exported == mirror, "方案选项导出内容应与当前 LevelDB 净增量一致")

  -- 3. 严格校验拒绝非法交换文件（不改现有固顶，且选项仍自动复位）
  write_all(exchange_path, "# snow-user-fixed v1\n# schema: snow_landao\ndia\t待遇\n")
  context:set_option("fixed_import", true)
  assert(opts.fixed_import == false, "校验失败后 fixed_import 也应复位为 false")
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

  hint.fini(hint_env)
end)

rmdir_rf(tmp_root)
if not ok_all then error(err_all) end
print("fixed_portable.test.lua: unified user_dir exchange, option triggers, strict validation, merge/replace & mandatory backup passed")
