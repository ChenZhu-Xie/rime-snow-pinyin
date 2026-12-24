-- 键位图显隐处理器
-- 桌面端以空闲的单字母键切换常驻键位图窗口，切换方案时让已显示的窗口跟随更新；移动端由输入法皮肤提供键位图页。

local snow = require "snow.snow"

---@class KeymapEnv: Env
---@field keycode integer
---@field image_path string
---@field image_name string
---@field command_path string
---@field alive_path string
---@field helper_path string
---@field platform string
---@field available boolean
---@field queued boolean
---@field launch_helper (fun())|nil
---@field shortcuts boolean|nil
---@field shortcut_key KeyEvent

local processor = {}
local HELPER_ALIVE_SECONDS = 15
local HELPER_RETRY_SECONDS = 5

---@param path string
---@param mode string
---@return file*|nil
local function open_file(path, mode)
  if not io or type(io.open) ~= "function" then return nil end
  local ok, file = pcall(io.open, path, mode)
  if ok then return file end
end

---@param path string
---@return boolean
local function exists(path)
  local file = open_file(path, "rb")
  if not file then return false end
  file:close()
  return true
end

---@param value string
---@return string
local function shell_quote(value)
  return "'" .. value:gsub("'", "'\\''") .. "'"
end

---@param env KeymapEnv
---@return boolean
local function helper_alive(env)
  local alive = open_file(env.alive_path, "rb")
  if not alive then return false end
  local timestamp = tonumber(alive:read(32))
  alive:close()
  if not timestamp then return false end
  local now = os.time()
  return timestamp >= now - HELPER_ALIVE_SECONDS and timestamp <= now + HELPER_ALIVE_SECONDS
end

---@param user_dir string
---@return string, string
local function desktop_helper(user_dir)
  local code_name = rime_api.get_distribution_code_name():lower()
  local windows_path = user_dir:match("^%a:[/\\]") or user_dir:sub(1, 2) == "\\\\"
  if windows_path or code_name:find("weasel", 1, true) then
    return "windows", "snow-keymap-windows.exe"
  elseif code_name:find("squirrel", 1, true) then
    return "macos", "snow-keymap-macos"
  elseif code_name:find("fcitx", 1, true) or code_name:find("ibus", 1, true) then
    return "linux", "snow-keymap-linux"
  end
  return "", ""
end

---@param env KeymapEnv
local function launch(env)
  if env.platform == "windows" then
    if not env.launch_helper or not pcall(env.launch_helper) then return false end
  else
    local command = table.concat({
      shell_quote(env.helper_path), "--command-file", shell_quote(env.command_path),
      "</dev/null", ">/dev/null", "2>&1", "&",
    }, " ")
    local ok, result = pcall(os.execute, command)
    if not ok or not result then return false end
  end
  if env.shortcuts then
    snow.shortcuts_helper_launch_time = os.time()
  else
    snow.keymap_helper_launch_time = os.time()
  end
  return true
end

-- 同一 Lua 状态内的不同窗口也需要不同的命令编号。
local serial = 0
local function write_record(file, data)
  local ok, written = pcall(file.write, file, data)
  local closed, result = pcall(file.close, file)
  return ok and written and closed and result or false
end

-- v4 追加完整记录。分隔行使前一次中断留下的无换行残片无法被下一次写入补全。
-- 达到上限前保留最近半个文件，助手按记录去重；冷启动从本次按键开始。
local function append_record(path, record)
  local file = open_file(path, "a+b")
  if not file then return false end
  local ok, size = pcall(file.seek, file, "end")
  if not ok or not size then file:close(); return false end
  if size + #record + 2 <= 8192 then return write_record(file, "#\n" .. record) end
  local read, tail = pcall(function()
    if file:seek("end", -4096) then return file:read(4096) end
  end)
  if not file:close() or not read or not tail or #tail ~= 4096 then return false end
  tail = tail:match("^[^\n]*\n(.*)$") or ""
  file = open_file(path, "wb")
  return file and write_record(file, tail .. "#\n" .. record) or false
end

---@param env KeymapEnv
---@param action "follow"|"toggle"
local function write_command(env, action)
  serial = serial + 1
  local record = ("%s\t%s:%d:%.6f:%d\t%s\n"):format(
    action, env.engine.schema.schema_id, os.time(), os.clock(), serial, env.image_name)
  local launch_time = env.shortcuts and snow.shortcuts_helper_launch_time or snow.keymap_helper_launch_time
  local retry = action == "toggle" and os.time() - launch_time >= HELPER_RETRY_SECONDS
  if env.queued and (not retry or helper_alive(env)) then
    return append_record(env.command_path, record), false
  end
  local file = open_file(env.command_path, "wb")
  if not file or not write_record(file, record) then return false, false end
  return true, retry and (env.queued or not helper_alive(env))
end

local function toggle(env)
  local written, start_helper = write_command(env, "toggle")
  if not written or (start_helper and not launch(env)) then return snow.kNoop end
  return snow.kAccepted
end

---@param env KeymapEnv
function processor.init(env)
  local key = env.engine.schema.config:get_string("keymap/key") or ""
  local image = env.engine.schema.config:get_string("keymap/image") or ""
  if env.shortcuts then image = env.engine.schema.schema_id .. ".svg" end
  env.keycode = key:len() == 1 and key:byte() or 0
  env.available = false
  env.helper_path = ""
  env.image_path = ""
  env.command_path = ""
  env.alive_path = ""
  env.platform = ""
  env.launch_helper = nil
  if not env.shortcuts then snow.keymap_keys[env.engine.schema.schema_id] = nil end
  local user_dir = rime_api.get_user_data_dir()
  local helper_name
  env.platform, helper_name = desktop_helper(user_dir)
  if env.platform == "" or (not env.shortcuts and env.keycode == 0) or image == "" then return end
  env.helper_path = user_dir .. "/lua/snow/bin/" .. helper_name
  env.image_path = user_dir .. "/lua/snow/" .. (env.shortcuts and "shortcuts/" or "keymaps/") .. image
  if not image:match("^snow_[a-z_]+%.svg$") then return end
  env.image_name = image
  env.queued = exists(user_dir .. "/lua/snow/bin/desktop-v4.enabled")
  if not env.queued and not exists(user_dir .. "/lua/snow/bin/desktop-v3.enabled") then return end
  if env.platform ~= "windows" and type(os.execute) ~= "function" then return end
  local channel = env.shortcuts and "shortcuts-v1" or "keymap-v2"
  env.command_path = user_dir .. "/snow-pinyin-" .. channel .. ".command"
  env.alive_path = env.command_path .. ".alive"
  env.available = exists(env.helper_path) and exists(env.image_path)
  if env.platform == "windows" and env.available then
    -- DLL 导出不读写 Lua 状态，兼容前端所用的 Lua 版本；直接启动 GUI，避免创建 CMD 控制台。
    local symbol = env.shortcuts and "snow_shortcuts_launch" or "snow_keymap_launch"
    env.available = false
    if not package or type(package.loadlib) ~= "function" then return end
    local ok, launcher, message = pcall(package.loadlib, user_dir .. "/lua/snow/bin/snow_keymap_launcher.dll", symbol)
    if not ok then return end
    env.launch_helper = launcher
    env.available = launcher ~= nil
    if not launcher then log.warning("键位图启动 DLL 加载失败：" .. tostring(message)) end
  end
  if not env.shortcuts then
    snow.keymap_keys[env.engine.schema.schema_id] = env.available and env.keycode or nil
  end
  if env.available then
    local context = env.engine.context
    -- 新窗口会创建新会话，并从 schema_list 选择初始方案。它还没有请求键位图，
    -- 不能用初始方案覆盖其他会话刚打开的图片；同一会话切换方案则继续跟随。
    local session = env.shortcuts and "snow_shortcuts_session" or "snow_keymap_session"
    if context:get_property(session) ~= "" then
      write_command(env, "follow")
    end
    context:set_property(session, env.engine.schema.schema_id)
  end
end

---@param key_event KeyEvent
---@param env KeymapEnv
function processor.func(key_event, env)
  if not env.available or key_event:release() or key_event.modifier ~= 0
      or key_event.keycode ~= env.keycode then
    return snow.kNoop
  end
  local context = env.engine.context
  if context:get_option("ascii_mode") or context.input ~= "" then return snow.kNoop end
  return toggle(env)
end

-- 独立通道复用相同 GUI，键位图与快捷键表可同时显示且互不覆盖。
-- 处理器置于并击之前，统计通过登记的按键跳过查看帮助的界面操作。
processor.shortcuts = {}

---@param env KeymapEnv
function processor.shortcuts.init(env)
  env.shortcuts = true
  local key = env.engine.schema.config:get_string("shortcuts/key") or "Control+f"
  snow.shortcuts_keys[env.engine.schema.schema_id] = nil
  if key == "" then env.available = false; return end
  env.shortcut_key = KeyEvent(key)
  processor.init(env)
  if env.available then snow.shortcuts_keys[env.engine.schema.schema_id] = env.shortcut_key end
end

---@param key_event KeyEvent
---@param env KeymapEnv
function processor.shortcuts.func(key_event, env)
  if not env.available or key_event:release()
      or env.engine.context:get_option("ascii_mode") then return snow.kNoop end
  if not key_event:eq(env.shortcut_key) then return snow.kNoop end
  return toggle(env)
end

return processor
