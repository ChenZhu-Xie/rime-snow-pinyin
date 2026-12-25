package.path = "./lua/?.lua;" .. package.path
local table_like = require "snow.table_like"
local function check(component, ...)
  local env = { connection = { disconnect = function() end } }
  local calls = {}
  for _, field in ipairs({ ... }) do
    calls[field] = 0
    env[field] = { disconnect = function(self)
      assert(env[field] == self)
      calls[field] = calls[field] + 1
    end }
  end
  component.fini(env)
  for field, count in pairs(calls) do
    assert(count == 1 and env[field] == nil, field)
  end
end
check(require("snow.connector").filter, "vacancy_memory")
check(require("snow.learned_priority"), "memory")
local qingyun = { memory = { disconnect = function() error("清韵反查由环境释放") end } }
require("snow.qingyun").fini(qingyun)
assert(qingyun.memory == nil)
check(require("snow.select_word_length"), "vacancy_memory")
check(require("snow.shape_filter"), "memory")
check(require("snow.shenyun"), "memory", "vacancy_memory")
check(require("snow.shape_processor"), "vacancy_memory")
check(table_like.t12, "vacancy_memory")
check(table_like.initial_pair, "vacancy_memory")
-- 配置未启用对应组件时，可能没有创建 Memory。
check(table_like.initial_pair)

-- 两种布局共用一张只读形码表。中途初始化失败和重复退出都不能归还其他组件的引用。
local snow = require "snow.snow"
local shape = require "snow.shape_filter"
local shenyun = require "snow.shenyun"
local priority = require "snow.single_auxiliary_priority"
local path = "./lua/snow/radical_jiandao.txt"
local calls = 0
local function handle()
  return { disconnect = function() calls = calls + 1 end }
end
local notifier = { connect = handle }
local config = {
  get_string = function(_, key)
    if key == "translator/shape_mapping" then return "radical_jiandao.txt" end
  end,
  get_list = function() end,
  get_int = function() end,
}
local function fixture(id)
  return { engine = {
    schema = { schema_id = id, config = config },
    context = { commit_notifier = notifier, delete_notifier = notifier },
  } }
end
rime_api = { get_user_data_dir = function() return "." end }
Component = { Translator = function() return {} end }
Memory = handle
Projection = function() return {} end
ReverseLookup = function() return {} end
local a, b, c = fixture("snow_landao"), fixture("snow_landao"), fixture("snow_hedao")
priority.init(a)
shape.init(b)
shenyun.init(c)
assert(next(a.mapping) and a.mapping == b.shape_mapping and a.mapping == c.shape_mapping)
assert(snow.tsv_ref_counter[path] == 3)
shape.fini(b)
shape.fini(b)
assert(snow.tsv_ref_counter[path] == 2 and b.shape_mapping == nil)
shenyun.fini(c)
assert(calls == 4 and snow.tsv_ref_counter[path] == 1 and c.shape_mapping == nil)
local failed = fixture("snow_hedao")
local lookup = ReverseLookup
ReverseLookup = function() error("lookup unavailable") end
local ok, message = pcall(shenyun.init, failed)
assert(not ok and tostring(message):find("lookup unavailable", 1, true))
assert(calls == 8 and failed.memory == nil and not failed.sbs_commit_connection)
shenyun.fini(failed)
assert(calls == 8 and snow.tsv_ref_counter[path] == 1)
ReverseLookup = lookup
priority.fini(a)
assert(not snow.tsv_pool[path] and not snow.tsv_ref_counter[path])

local learned = require "snow.learned_priority"
local broken = fixture("snow_sipin")
broken.engine.context.commit_notifier = { connect = function() error("cannot connect") end }
assert(not pcall(learned.init, broken))
assert(not broken.memory and calls == 9)
local errors = 0
log = { error = function() errors = errors + 1 end }
local partial = { connection = { disconnect = function() error("already closed") end }, memory = handle() }
learned.fini(partial)
assert(errors == 1 and calls == 10 and not partial.connection and not partial.memory)

-- 只读评测另有选项监听。查询初始化失败时也应断开，重复退出不再回调。
local bench = fixture("snow_hedao")
bench.engine.schema.config = setmetatable({
  get_bool = function(_, key) return key == "shenyun_sbs/benchmark_read_only" end,
}, { __index = config })
local option_disconnects = 0
bench.engine.context.option_update_notifier = { connect = function()
  return { disconnect = function() option_disconnects = option_disconnects + 1 end }
end }
ReverseLookup = function() error("benchmark lookup unavailable") end
local initialized, reason = pcall(shenyun.init, bench)
ReverseLookup = lookup
assert(not initialized and tostring(reason):find("benchmark lookup unavailable", 1, true))
assert(option_disconnects == 1 and not bench.sbs_option_connection)
shenyun.fini(bench)
assert(option_disconnects == 1)

-- 手动诊断可选，禁用环境接口或标准错误流不能影响候选。
local balance = require "snow.length_balance"
local original_getenv, original_stderr, original_clock = os.getenv, io.stderr, os.clock
local env = fixture("snow_hedao")
os.getenv = nil
assert(loadfile("lua/snow/sbs_query.lua"))()
balance.init(env)
assert(env.profile_remaining == 0)
os.getenv = function() error("disabled") end
balance.init(env)
assert(env.profile_remaining == 0)
os.getenv = function(name) if name == "SNOW_APPEND_PROFILE" then return "1" end end
io.stderr = nil
balance.init(env)
assert(env.profile_remaining == 0)
local line
io.stderr = { write = function(_, text) line = text end }
balance.init(env)
local function run()
  local candidate = { text = "私密候选" }
  local emitted
  yield = function(value) emitted = value end
  local done = false
  balance.func({ iter = function() return function()
    if not done then done = true; return candidate end
  end end }, env)
  assert(emitted == candidate)
end
run()
assert(line:match("^append_shi profile length_balance count=1 upstream_cpu_ms=[%d.]+\n$"))
io.stderr.write = function() error("closed") end
run()
os.clock = function() error("clock disabled") end
run()
os.getenv, io.stderr, os.clock = original_getenv, original_stderr, original_clock
