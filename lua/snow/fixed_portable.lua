-- 便携增量固顶镜像与安全导入导出
-- 覆盖全部启用固顶用户词典的方案，默认统一以 Rime 用户目录的 <schema>.user_fixed.tsv
-- 作为跨平台（桌面／手机）实时镜像与导出／导入交换文件，支持方案选项一键触发与
-- translator/fixed_export_dir 自定义目录；每次导入前强制直接从当前 LevelDB 增量备份旧固顶。

local snow = require "snow.extra_snow"
local short_codes = require "snow.short_codes"

local M = {}

local legacy_header = "# snow-user-fixed v1"
M.FORMAT_HEADER = "# snow-user-fixed v2"

-- 候选之间仍以空格分隔，词内空白和百分号用十六进制转义。
local function escape_word(word)
  return (word:gsub("[%% %c]", function(c) return string.format("%%%02X", c:byte()) end))
end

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
  -- 缓冲写入可能直到关闭文件才报告磁盘错误。
  local closed, close_err = file:close()
  if not ok or not closed then
    return false, write_err or close_err or ("写入失败 " .. path)
  end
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
  if env.fixed_export_dir and env.fixed_export_dir ~= "" then
    return env.fixed_export_dir
  end
  local schema = env.engine and env.engine.schema
  local config = schema and schema.config
  if config and config.get_string then
    local configured = config:get_string("translator/fixed_export_dir")
    if configured and configured ~= "" then
      return configured
    end
  end
  return nil
end

-- 只接受当前系统的绝对路径，不展开变量，也不在配置错误时悄悄改用实时镜像。
local function valid_directory(dir)
  if dir:find("%c") then return false end
  if package.config:sub(1, 1) == "\\" then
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

M.user_dir_option = "_snow_fixed_use_user_dir"

---@param env table
---@return string|nil, string|nil
function M.export_dir(env)
  local dir = M.custom_dir(env)
  local context = env.engine and env.engine.context
  if dir and not (context and context:get_option(M.user_dir_option)) then
    if not valid_directory(dir) then return nil, "固顶外部目录无效，请检查 translator/fixed_export_dir" end
    return dir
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
function M.effective_list(default_words, overrides, trim)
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
    if item.index >= 0 then
      for i = 1, #phrases do
        if phrases[i] == item.word then
          phrases[i] = snow.placeholder
          break
        end
      end
    end
    if item.index >= 1 then
      phrases[item.index] = item.word
      if item.index > max_index then max_index = item.index end
    end
  end
  for i = 1, max_index do
    if not phrases[i] then phrases[i] = snow.placeholder end
  end
  if not trim then return phrases end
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
    local effective = M.effective_list(default_words, grouped[code], true)
    if #effective > 0 and not same_list(effective, default_words) then
      for i, word in ipairs(effective) do effective[i] = escape_word(word) end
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

  local header_ok, legacy = false, false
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
      legacy = trimmed == legacy_header
      if not legacy and trimmed ~= M.FORMAT_HEADER then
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
      local word = token
      if not legacy then
        word = token:gsub("%%(%x%x)", function(hex) return string.char(tonumber(hex, 16)) end)
        if word:find("%c") or escape_word(word) ~= token then
          return nil, string.format("第 %d 行候选转义无效", line_no)
        end
      end
      words[#words + 1] = word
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

--- 导出当前实时增量镜像至交换路径（默认 <user_data_dir>/<schema>.user_fixed.tsv，
--- 可由 translator/fixed_export_dir 重定向）。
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
