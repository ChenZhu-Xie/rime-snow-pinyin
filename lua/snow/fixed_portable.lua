-- 便携增量固顶镜像与安全导入导出
-- 用户目录始终保留实时镜像和导入前备份；交换目录可选用户目录或桌面／自定义目录。
-- 手机默认用户目录，已识别的桌面前端默认桌面；translator/fixed_export_dir 替换第二档。

local snow = require "snow.snow"
local short_codes = require "snow.short_codes"

local M = {}

M.FORMAT_HEADER = "# snow-user-fixed v1"

---@param entry string|string[]|nil
---@return string[]
local function split_words(entry)
  local words = {}
  if type(entry) == "string" then
    for word in entry:gmatch("[^%s]+") do
      words[#words + 1] = word
    end
  elseif type(entry) == "table" then
    for _, word in ipairs(entry) do
      words[#words + 1] = word
    end
  end
  return words
end

---@param a string[]
---@param b string[]
---@return boolean
local function same_list(a, b)
  if #a ~= #b then return false end
  for i = 1, #a do
    if a[i] ~= b[i] then return false end
  end
  return true
end

---@param path string
---@param content string
---@return boolean, string|nil
local function write_text(path, content)
  local file, err = io.open(path, "wb")
  if not file then
    return false, err or ("无法写入 " .. path)
  end
  local ok, write_err = file:write(content)
  local closed, close_err = file:close()
  if not ok then
    return false, write_err or ("写入失败 " .. path)
  end
  if not closed then return false, close_err or ("关闭文件失败 " .. path) end
  return true, nil
end

---@param path string
---@return string|nil, string|nil
local function read_text(path)
  local file, err = io.open(path, "rb")
  if not file then
    return nil, err or ("无法读取 " .. path)
  end
  local content = file:read("*a")
  file:close()
  return content, nil
end

---@param path string
---@return boolean
local function file_exists(path)
  local file = io.open(path, "rb")
  if file then
    file:close()
    return true
  end
  return false
end

---@param dir string
---@param name string
---@return string
local function join_path(dir, name)
  local sep = package.config:sub(1, 1)
  if dir:sub(-1) == "/" or dir:sub(-1) == "\\" then
    return dir .. name
  end
  return dir .. sep .. name
end

---@param env table
---@return string
function M.schema_id(env)
  return env.engine and env.engine.schema and env.engine.schema.schema_id or "snow"
end

---@param env table
---@return string
function M.filename(env)
  return M.schema_id(env) .. ".user_fixed.tsv"
end

---@param env table
---@return string|nil
function M.user_dir(env)
  if env.portable_user_dir and env.portable_user_dir ~= "" then
    return env.portable_user_dir
  end
  if rime_api and rime_api.get_user_data_dir then
    return rime_api.get_user_data_dir()
  end
  return nil
end

---@param env table
---@return string|nil
function M.custom_dir(env)
  if env.fixed_export_dir and env.fixed_export_dir ~= "" then return env.fixed_export_dir end
  local schema = env.engine and env.engine.schema
  local config = schema and schema.config
  local configured = config and config.get_string and config:get_string("translator/fixed_export_dir")
  return configured and configured ~= "" and configured or nil
end

local function getenv(name)
  if not (os and os.getenv) then return nil end
  local ok, value = pcall(os.getenv, name)
  if ok and value ~= "" then return value end
end

---@param env table
---@return string
function M.platform(env)
  if env.portable_platform then return env.portable_platform end
  local code = rime_api and rime_api.get_distribution_code_name and rime_api.get_distribution_code_name() or ""
  local name = rime_api and rime_api.get_distribution_name and rime_api.get_distribution_name() or ""
  local identity = (code .. " " .. name):lower()
  local user_dir = (M.user_dir(env) or ""):lower()
  -- fcitx5-android 也含 fcitx；iOS 元书与桌面鼠须管都运行在 Darwin，先识别移动端。
  for _, marker in ipairs({ "android", "trime", "hamster", "元书", "仓", "chaoyue", "超越", "harmony", "ohos" }) do
    if identity:find(marker, 1, true) then return "mobile" end
  end
  if getenv("ANDROID_ROOT") or user_dir:find("/var/mobile/", 1, true)
      or user_dir:find("/containers/data/application/", 1, true) or user_dir:find("/data/user/", 1, true) then
    return "mobile"
  end
  if identity:find("weasel", 1, true) or package.config:sub(1, 1) == "\\" then return "windows" end
  if identity:find("squirrel", 1, true) then return "macos" end
  if identity:find("fcitx", 1, true) or identity:find("ibus", 1, true) then return "linux" end
  return "mobile"
end

---@param env table
---@return string|nil
function M.desktop_dir(env)
  if env.portable_desktop_dir then return env.portable_desktop_dir end
  local context = env.engine and env.engine.context
  local cached = context and context:get_property("snow_fixed_desktop_dir")
  if cached and cached ~= "" then return cached end
  if env.portable_desktop_checked then return env.portable_desktop_path end
  env.portable_desktop_checked = true
  local platform = M.platform(env)
  local home = getenv(platform == "windows" and "USERPROFILE" or "HOME")
  local desktop
  if platform == "windows" then
    -- 原生 DLL 只查系统元数据并写本地小文件，不启动或等待命令行进程。
    local user_dir = M.user_dir(env)
    local temporary = getenv("TEMP") or getenv("TMPDIR") or getenv("TMP")
    if user_dir and temporary then
      local directory = user_dir .. "/lua/snow/bin/"
      local loaded, lookup = pcall(package.loadlib, directory .. "snow_path_provider.dll", "snow_desktop_path")
      if loaded and lookup and pcall(lookup) then
        desktop = read_text(temporary .. "/snow-pinyin-desktop-path.txt")
      end
    end
  elseif platform == "linux" and home then
    local config_home = getenv("XDG_CONFIG_HOME")
    if not config_home or config_home == "" then config_home = home .. "/.config" end
    local content = read_text(config_home .. "/user-dirs.dirs") or ""
    for line in content:gmatch("[^\r\n]+") do
      local value = line:match('^%s*XDG_DESKTOP_DIR%s*=%s*"(.-)"%s*$')
      if value then
        -- 只读取路径，绝不把 user-dirs.dirs 当作 shell 脚本执行。
        desktop = value:gsub("^%${HOME}", function() return home end):gsub("^%$HOME", function() return home end)
        desktop = desktop:gsub('\\([\\"$`])', "%1")
        break
      end
    end
  end
  if (not desktop or desktop == "") and home and platform ~= "mobile" then desktop = home .. "/Desktop" end
  env.portable_desktop_path = desktop
  if desktop and context then context:set_property("snow_fixed_desktop_dir", desktop) end
  return desktop
end

--- 每个 context 首次使用按平台选默认值；不重置用户在当前会话中已作出的选择。
---@param env table
function M.init_directory(env)
  local context = env.engine.context
  if M.platform(env) ~= "mobile" and not M.custom_dir(env) then M.desktop_dir(env) end
  if context:get_property("snow_fixed_directory_initialized") ~= "1" then
    context:set_option("fixed_external", M.platform(env) ~= "mobile")
    context:set_property("snow_fixed_directory_initialized", "1")
  end
end

local function valid_directory(dir, windows)
  if dir:find("%c") then return false end
  if windows then
    dir = dir:gsub("\\", "/")
    if not dir:match("^%a:/") or dir:sub(3):find('[:*?"<>|]') then return false end
    for part in dir:gmatch("[^/]+") do
      if part:match("[. ]$") then return false end
    end
  elseif dir:sub(1, 1) ~= "/" or dir:sub(1, 2) == "//" or dir:find("\\", 1, true) then
    return false
  end
  return not (dir .. "/"):find("/%.%./")
end

---@param env table
---@return string|nil, string|nil
function M.external_dir(env)
  local dir = M.custom_dir(env)
  if not dir then
    dir = M.desktop_dir(env)
    if not dir then return nil end
  end
  local windows = env.portable_platform == "windows" or (not env.portable_platform and package.config:sub(1, 1) == "\\")
  if not valid_directory(dir, windows) then
    return nil, "固顶外部目录无效，请检查 translator/fixed_export_dir"
  end
  return dir
end

---@param env table
---@return string|nil, string|nil
function M.export_dir(env)
  local context = env.engine and env.engine.context
  if context and context:get_option("fixed_external") then
    return M.external_dir(env)
  end
  return M.user_dir(env)
end

---@param env table
---@return string|nil
function M.mirror_path(env)
  local dir = M.user_dir(env)
  if not dir or dir == "" then return nil end
  return join_path(dir, M.filename(env))
end

---@param env table
---@return string|nil, string|nil
function M.exchange_path(env)
  local dir, err = M.export_dir(env)
  if not dir or dir == "" then return nil, err end
  return join_path(dir, M.filename(env))
end

M.desktop_path = M.exchange_path

---@param default_words string[]
---@param overrides { word: string, index: integer, epoch: integer }[]
---@return string[]
local function compute_effective_list(default_words, overrides)
  local phrases = {}
  for i, word in ipairs(default_words) do
    phrases[i] = word
  end
  table.sort(overrides, function(a, b)
    if a.epoch ~= b.epoch then return a.epoch < b.epoch end
    return a.word < b.word
  end)
  local max_index = #phrases
  for _, item in ipairs(overrides) do
    if item.index == 0 then
      for i = 1, #phrases do
        if phrases[i] == item.word then
          phrases[i] = snow.placeholder
          break
        end
      end
    elseif item.index >= 1 then
      phrases[item.index] = item.word
      if item.index > max_index then max_index = item.index end
    end
  end
  for i = 1, max_index do
    if not phrases[i] then phrases[i] = snow.placeholder end
  end
  -- 去掉末尾多余占位符；若整槽被清空屏蔽，保留单个 ∅ 表达显式取消默认固顶。
  while #phrases > 1 and phrases[#phrases] == snow.placeholder do
    phrases[#phrases] = nil
  end
  local has_real = false
  for i = 1, #phrases do
    if phrases[i] ~= snow.placeholder then
      has_real = true
      break
    end
  end
  if not has_real then
    if #default_words > 0 then
      return { snow.placeholder }
    end
    return {}
  end
  return phrases
end

--- 将当前 LevelDB 相对官方默认 fixed.txt 的净增量序列化为便携 TSV。
---@param env table
---@return string, integer
function M.serialize(env)
  local id = M.schema_id(env)
  local lines = {
    M.FORMAT_HEADER,
    "# schema: " .. id,
    "# note: portable incremental overrides; import mode follows schema switch fixed_import_merge",
  }
  if not env.user_dict or not env.user_dict.query then
    return table.concat(lines, "\n") .. "\n", 0
  end

  ---@type table<string, { word: string, index: integer, epoch: integer }[]>
  local grouped = {}
  local da = env.user_dict:query("")
  if da then
    for k, v in da:iter() do
      local code, word = k:match("^([^\t ]+) \t(.+)$")
      if code and word then
        local parsed = snow.parse and snow.parse(v)
        if parsed then
          local epoch, index = snow.decode(parsed)
          if index ~= snow.DISABLE_INDEX then
            local list = grouped[code]
            if not list then
              list = {}
              grouped[code] = list
            end
            list[#list + 1] = { word = word, index = index, epoch = epoch }
          end
        end
      end
    end
    ---@diagnostic disable-next-line: cast-local-type
    da = nil
  end

  local codes = {}
  for code in pairs(grouped) do
    codes[#codes + 1] = code
  end
  table.sort(codes)

  local count = 0
  for _, code in ipairs(codes) do
    local default_words = split_words(env.dict and env.dict[code])
    local effective = compute_effective_list(default_words, grouped[code])
    if #effective > 0 and not same_list(effective, default_words) then
      lines[#lines + 1] = code .. "\t" .. table.concat(effective, " ")
      count = count + 1
    end
  end
  return table.concat(lines, "\n") .. "\n", count
end

--- 严格校验便携增量文件头、方案归属与逐行语法。
---@param content string
---@param expected_schema string
---@return { code: string, words: string[] }[]|nil, string|nil
function M.parse(content, expected_schema)
  if type(content) ~= "string" then
    return nil, "文件内容无效"
  end
  -- 兼容 UTF-8 BOM 与 CRLF
  if content:sub(1, 3) == "\239\187\191" then
    content = content:sub(4)
  end
  content = content:gsub("\r\n", "\n"):gsub("\r", "\n")

  local header_ok = false
  local schema_found = nil
  local seen_codes = {}
  ---@type { code: string, words: string[] }[]
  local entries = {}
  local line_no = 0
  for raw in (content .. "\n"):gmatch("([^\n]*)\n") do
    line_no = line_no + 1
    local trimmed = raw:match("^%s*(.-)%s*$")
    if trimmed == "" then
      goto continue
    end
    if not header_ok then
      if trimmed ~= M.FORMAT_HEADER then
        return nil, "缺少合法文件头（须为 " .. M.FORMAT_HEADER .. "）"
      end
      header_ok = true
      goto continue
    end
    if trimmed:sub(1, 1) == "#" then
      local declared = trimmed:match("^#%s*schema:%s*(%S+)%s*$")
      if declared then
        schema_found = declared
      end
      goto continue
    end
    local code, rhs = raw:match("^([^\t]+)\t(.+)$")
    if not code or not rhs then
      return nil, string.format("第 %d 行格式错误（须为 编码<Tab>字词）", line_no)
    end
    if code:find("[%s%c]") or #code == 0 or #code > 32 then
      return nil, string.format("第 %d 行编码非法：%s", line_no, code)
    end
    if seen_codes[code] then
      return nil, string.format("第 %d 行存在重复编码：%s", line_no, code)
    end
    seen_codes[code] = true
    local words = {}
    for token in rhs:gmatch("[^%s]+") do
      words[#words + 1] = token
    end
    if #words == 0 or #words > snow.MAX_INDEX then
      return nil, string.format("第 %d 行候选数量非法（需 1..%d）", line_no, snow.MAX_INDEX)
    end
    entries[#entries + 1] = { code = code, words = words }
    ::continue::
  end

  if not header_ok then
    return nil, "文件为空或缺少文件头"
  end
  if not schema_found then
    return nil, "缺少 # schema: 声明"
  end
  if schema_found ~= expected_schema then
    return nil, string.format("方案不匹配：文件为 %s，当前为 %s", schema_found, expected_schema)
  end
  return entries, nil
end

--- 同步更新用户目录下的实时增量镜像。
---@param env table
---@return boolean, integer, string|nil
function M.sync_mirror(env)
  local path = M.mirror_path(env)
  if not path then return false, 0, nil end
  local text, count = M.serialize(env)
  local ok, err = write_text(path, text)
  return ok, count, ok and path or err
end

--- 强制生成当前固顶增量的历史备份（时间戳文件 + .prev.tsv）。
---@param env table
---@return boolean, string|nil, string|nil
function M.backup_current(env)
  local dir = M.user_dir(env)
  if not dir or dir == "" then
    return false, nil, "无法定位用户目录"
  end
  local id = M.schema_id(env)
  local text = M.serialize(env)
  local stamp = os.date("%Y%m%d-%H%M%S")
  local base = string.format("%s.user_fixed.bak.%s", id, stamp)
  local bak_path = join_path(dir, base .. ".tsv")
  local suffix = 1
  while file_exists(bak_path) do
    bak_path = join_path(dir, string.format("%s-%d.tsv", base, suffix))
    suffix = suffix + 1
  end
  local ok1, err1 = write_text(bak_path, text)
  if not ok1 then
    return false, nil, err1
  end
  local prev_path = join_path(dir, id .. ".user_fixed.prev.tsv")
  local ok2, err2 = write_text(prev_path, text)
  if not ok2 then
    return false, nil, err2
  end
  return true, bak_path, nil
end

--- 导出当前实时增量镜像至所选交换目录；用户目录镜像始终独立更新。
---@param env table
---@return boolean, string, integer, string|nil
function M.export_file(env)
  local target, dir_err = M.exchange_path(env)
  if not target then
    return false, dir_err or "无法定位导出目录", 0, nil
  end
  local text, count = M.serialize(env)
  local mirror = M.mirror_path(env)
  if mirror and mirror ~= target then
    write_text(mirror, text)
  end
  local ok, err = write_text(target, text)
  if not ok then
    return false, "导出固顶失败：" .. tostring(err), count, nil
  end
  return true, string.format("已导出 %d 条固顶增量至 %s", count, target), count, target
end

M.export_to_desktop = M.export_file

---@param code string
---@param words string[]
---@param env table
---@param epoch number
local function apply_code_entry(code, words, env, epoch)
  local default_words = split_words(env.dict and env.dict[code])
  local default_set = {}
  for _, dw in ipairs(default_words) do
    default_set[dw] = true
  end

  ---@type { key: string, word: string }[]
  local existing = {}
  local da = env.user_dict:query(code .. snow.separator)
  if da then
    for k in da:iter() do
      local w = k:match("\t(.+)$")
      if w then existing[#existing + 1] = { key = k, word = w } end
    end
    ---@diagnostic disable-next-line: cast-local-type
    da = nil
  end

  local disable_val = snow.format(snow.encode(epoch, snow.DISABLE_INDEX))
  local mask_val = snow.format(snow.encode(epoch, 0))

  -- 显式屏蔽整槽默认固顶（如 hav\t∅）
  if #words == 1 and words[1] == snow.placeholder then
    for _, item in ipairs(existing) do
      if not default_set[item.word] then
        env.user_dict:update(item.key, disable_val)
      end
    end
    for _, dw in ipairs(default_words) do
      env.user_dict:update(snow.key(code, dw), mask_val)
    end
    return
  end

  -- 与当前新版官方默认完全一致时清空该槽覆盖，保持幂等。
  if same_list(words, default_words) then
    for _, item in ipairs(existing) do
      env.user_dict:update(item.key, disable_val)
    end
    return
  end

  local target_pos = {}
  for i, w in ipairs(words) do
    if w ~= snow.placeholder then
      target_pos[w] = i
    end
  end

  for _, dw in ipairs(default_words) do
    if not target_pos[dw] then
      env.user_dict:update(snow.key(code, dw), mask_val)
    end
  end
  for _, item in ipairs(existing) do
    if not target_pos[item.word] and not default_set[item.word] then
      env.user_dict:update(item.key, disable_val)
    end
  end
  for i, w in ipairs(words) do
    if w ~= snow.placeholder then
      env.user_dict:update(snow.key(code, w), snow.format(snow.encode(epoch, i)))
    end
  end
end

--- 从交换路径校验并导入增量固顶（无论并集还是覆盖，导入前都强制先直接从当前 LevelDB 增量备份旧固顶）。
---@param env table
---@param merge_mode boolean true=并集导入(merge,默认), false=覆盖导入(replace)
---@return boolean, string, integer, string|nil
function M.import_file(env, merge_mode)
  if not env.user_dict then
    return false, "当前方案未启用固顶用户词典", 0, nil
  end
  local source, dir_err = M.exchange_path(env)
  if not source then
    return false, dir_err or "无法定位导入目录", 0, nil
  end
  local content = read_text(source)
  if not content then
    return false, "未找到固顶文件：" .. source, 0, nil
  end
  local entries, parse_err = M.parse(content, M.schema_id(env))
  if not entries then
    return false, "固顶文件校验失败：" .. tostring(parse_err), 0, nil
  end

  -- 无论 merge 还是 replace，写入前必须先从当前 LevelDB 增量备份旧固顶；备份失败则中止导入。
  local bak_ok, bak_path, bak_err = M.backup_current(env)
  if not bak_ok then
    return false, "旧固顶增量备份失败，已中止导入：" .. tostring(bak_err), 0, nil
  end

  local epoch = snow.epoch()
  if not merge_mode then
    local disable_val = snow.format(snow.encode(epoch, snow.DISABLE_INDEX))
    local all_keys = {}
    local da = env.user_dict:query("")
    if da then
      for k, v in da:iter() do
        local parsed = snow.parse and snow.parse(v)
        local _, idx = parsed and snow.decode(parsed) or 0, snow.DISABLE_INDEX
        if parsed then _, idx = snow.decode(parsed) end
        if idx ~= snow.DISABLE_INDEX then
          all_keys[#all_keys + 1] = k
        end
      end
      ---@diagnostic disable-next-line: cast-local-type
      da = nil
    end
    for _, k in ipairs(all_keys) do
      env.user_dict:update(k, disable_val)
    end
  end

  for _, item in ipairs(entries) do
    apply_code_entry(item.code, item.words, env, epoch)
  end

  short_codes.invalidate(env.user_dict_name)
  M.sync_mirror(env)
  local mode_label = merge_mode and "并集导入" or "覆盖导入"
  return true,
    string.format("已备份旧镜像（%s）并%s %d 条固顶", bak_path or "", mode_label, #entries),
    #entries,
    bak_path
end

M.import_from_desktop = M.import_file

return M
