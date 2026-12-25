-- 目录选择不接触真实桌面：跨平台默认值、系统桌面重定向、自定义路径和两档切换。
package.path = "./lua/?.lua;" .. package.path
package.preload["snow.snow"] = function() return {} end
package.preload["snow.short_codes"] = function() return {} end

local variables = { TEMP = "/temp" }
local files = {}
local distribution = "hamster"
local windows_desktop = "C:\\Users\\测试 用户\\OneDrive\\桌面"
local queries = 0
os.getenv = function(name) return variables[name] end
io.open = function(path, mode)
  assert(mode == "rb", "目录解析只能读取文件")
  local content = files[path]
  if not content then return nil end
  return { read = function() return content end, close = function() end }
end
io.popen = function() error("目录查询不得启动或等待子进程") end
os.execute = function() error("目录查询不得启动 shell") end
local native_available = true
package.loadlib = function(path, symbol)
  assert(path == "/rime/lua/snow/bin/snow_path_provider.dll" and symbol == "snow_desktop_path")
  if not native_available then return nil, "missing DLL" end
  return function()
    queries = queries + 1
    files["/temp/snow-pinyin-desktop-path.txt"] = windows_desktop
  end
end
rime_api = {
  get_user_data_dir = function() return "/rime" end,
  get_distribution_code_name = function() return distribution end,
}

local portable = require "snow.fixed_portable"
local function make_env(platform, custom)
  local options, properties = {}, {}
  return {
    portable_platform = platform,
    engine = {
      context = {
        get_option = function(_, name) return options[name] == true end,
        set_option = function(_, name, value) options[name] = value end,
        get_property = function(_, name) return properties[name] or "" end,
        set_property = function(_, name, value) properties[name] = value end,
      },
      schema = {
        schema_id = "snow_sipin",
        config = { get_string = function(_, path)
          if path == "translator/fixed_export_dir" then return custom end
        end },
      },
    },
  }
end

for _, name in ipairs({ "hamster", "trime", "fcitx5-android", "chaoyue", "ohos", "元书" }) do
  distribution = name
  local env = make_env()
  portable.init_directory(env)
  assert(not env.engine.context:get_option("fixed_external"), name .. " 默认必须使用用户目录")
  assert(portable.export_dir(env) == "/rime")
end
distribution = "mira"
variables.ANDROID_ROOT = "/system"
assert(portable.platform(make_env()) == "mobile", "Android 环境不能被误判为桌面 Linux")
variables.ANDROID_ROOT = nil

variables.USERPROFILE = "C:/Users/测试 用户"
local windows = make_env("windows")
portable.init_directory(windows)
assert(windows.engine.context:get_option("fixed_external"), "电脑默认外部目录")
assert(portable.export_dir(windows) == windows_desktop, "Windows 使用系统桌面，支持重定向和中文空格")
assert(portable.desktop_dir(windows) == windows_desktop and queries == 1, "桌面查询应缓存")
local view = make_env("windows")
view.engine.context = windows.engine.context
assert(portable.desktop_dir(view) == windows_desktop and queries == 1, "选项翻页只读取初始化时的路径缓存")
native_available = false
assert(portable.desktop_dir(make_env("windows")) == "C:/Users/测试 用户/Desktop", "缺少 DLL 时直接兜底，禁止改用 shell")
native_available = true
windows.engine.context:set_option("fixed_external", false)
portable.init_directory(windows)
assert(portable.export_dir(windows) == "/rime", "重新初始化不能覆盖用户选择")

variables.HOME = "/Users/测试 用户"
assert(portable.desktop_dir(make_env("macos")) == "/Users/测试 用户/Desktop")
variables.HOME = "/home/测试 用户"
variables.XDG_CONFIG_HOME = "/自定义 配置"
files["/自定义 配置/user-dirs.dirs"] = '# directories\nXDG_DESKTOP_DIR="$HOME/本地桌面"\n'
assert(portable.desktop_dir(make_env("linux")) == "/home/测试 用户/本地桌面")
files["/自定义 配置/user-dirs.dirs"] = 'XDG_DESKTOP_DIR="${HOME}/Desk \\"quoted\\""\n'
assert(portable.desktop_dir(make_env("linux")) == '/home/测试 用户/Desk "quoted"')
files["/自定义 配置/user-dirs.dirs"] = 'XDG_DESKTOP_DIR="/media/外部 桌面"\n'
assert(portable.desktop_dir(make_env("linux")) == "/media/外部 桌面")
files["/自定义 配置/user-dirs.dirs"] = nil
assert(portable.desktop_dir(make_env("linux")) == "/home/测试 用户/Desktop")
variables.XDG_CONFIG_HOME = nil
files["/home/测试 用户/.config/user-dirs.dirs"] = 'XDG_DESKTOP_DIR="$HOME/桌面"\n'
assert(portable.desktop_dir(make_env("linux")) == "/home/测试 用户/桌面")

for _, platform in ipairs({ "mobile", "windows", "macos", "linux" }) do
  local custom = platform == "windows" and "D:/用户自定义 目录" or "/用户自定义 目录"
  local env = make_env(platform, custom)
  portable.init_directory(env)
  local context = env.engine.context
  context:set_option("fixed_external", true)
  assert(portable.export_dir(env) == custom, "自定义路径只替代外部档，不产生第三档")
  assert(portable.exchange_path(env):find(custom, 1, true) == 1)
  assert(portable.mirror_path(env):find("/rime", 1, true) == 1, "实时镜像不随交换位置改变")
  context:set_option("fixed_external", false)
  assert(portable.export_dir(env) == "/rime", "配置自定义目录后仍能选回用户目录")
end
for _, platform in ipairs({ "windows", "linux" }) do
  local root = platform == "windows" and "C:/" or "/"
  for _, path in ipairs({ "relative", root .. "../escape", root .. "a\nb", "//server/share", "\\\\?\\C:\\dir" }) do
    local env = make_env(platform, path)
    portable.init_directory(env)
    local file, err = portable.exchange_path(env)
    assert(not file and err:find("目录无效", 1, true))
    env.engine.context:set_option("fixed_external", false)
    assert(portable.export_dir(env) == "/rime")
  end
end
-- 系统探测和显式配置都不能把无效路径交给导入导出操作。
for _, bad in ipairs({ "relative", "/home/../escape", "/bad\npath" }) do
  local env = make_env("linux")
  env.portable_desktop_dir = bad
  portable.init_directory(env)
  local path, reason = portable.exchange_path(env)
  assert(not path and reason:find("目录无效", 1, true))
  assert(portable.mirror_path(env):find("/rime", 1, true) == 1)
end
local original_getenv = os.getenv
for _, disabled in ipairs({ false, function() error("disabled") end }) do
  os.getenv = disabled or nil
  local env = make_env("windows")
  portable.init_directory(env)
  assert(not portable.export_dir(env))
  env.engine.context:set_option("fixed_external", false)
  assert(portable.export_dir(env) == "/rime")
end
os.getenv = original_getenv
assert(portable.desktop_dir(make_env("mobile")) == nil, "移动端不能杜撰桌面路径")
print("fixed_directory.test.lua: mobile/desktop defaults, OS desktop paths and two-way selection passed")
