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
