package.path = "./lua/?.lua;" .. package.path
local append = require "snow.append_shi"
local bu = { code = "bhvk", readings = { bu4 = true } }
local bi = { code = "bkvk", readings = { bi4 = true } }
local function run(options)
  options = options or {}
  local properties = { shape_input = "", snow_postpone_known = options.known or "" }
  local committed, cleared, queries = nil, false, 0
  local context = setmetatable({
    composition = { toSegmentation = function() return { back = function()
      return { start = 0, _end = 1, has_tag = function() return true end,
        menu = setmetatable({}, { __index = function() error("must not read menus") end }) }
    end } end },
    get_property = function(_, key) return properties[key] or "" end,
    set_property = function(_, key, value) properties[key] = value end,
    get_option = function(_, key) return key == "popping" or key == "traditionalization" and options.traditional end,
    clear = function() assert(committed); cleared = true end,
    select = function() error("must not select or learn") end,
    commit = function() error("must not trigger commit_notifier") end,
  }, {
    __index = function(_, key) if key == "input" then return "b" elseif key == "caret_pos" then return 1 end end,
    __newindex = function() error("must not rewrite input") end,
  })
  log = { error = function(message) error(message) end }
  local env = { engine = { context = context, commit_text = function(_, text) committed = text end },
    shi_routes = { b = options.routes or { bu, bi } },
    shi_words = options.words or { bu4 = { ["不是"] = 100, ["不适"] = 99999 }, bi4 = { ["必是"] = 10 } },
    shi_fixed = { dict = options.pins or {} },
    shi_pinyin = { lookup = function(_, text) return text == "布" and "bu4" or "ma1" end },
    shi_converter = { convert_text = function(_, text) return text == "还是" and "還是" or text end },
    shi_memory = { user_dict = { lookup_words = function(_, code, predictive, limit)
      assert(not predictive and limit == 0)
      queries = queries + 1
      local values = (options.users or {})[code] or {}
      return { iter = function()
        local index = 0
        return function() index = index + 1; return values[index] end
      end }
    end } },
  }
  if options.initialization then
    env.engine.schema = { schema_id = "snow_sipin" }
    return options.initialization({ engine = env.engine })
  end
  local result = append.commit(env)
  assert(result == (committed ~= nil) and cleared == result)
  if result then assert(properties.direct_commit_text == committed and properties.commit_text == committed) end
  return committed, queries
end
assert(run() == "不是")
assert(run({ pins = { bhvk = { "不适" } } }) == "不是")
assert(run({ pins = { bkvk = { "必是" } } }) == "必是")
assert(run({ users = { ["bi4 shi4"] = { { text = "必是", weight = -5 } } } }) == "必是")
assert(run({ users = { ["bu4 shi4"] = { { text = "不是", weight = 0 } },
  ["bi4 shi4"] = { { text = "必是", weight = -1 } } } }) == "不是")
assert(run({ known = "1\t不是" }) == "必是")
assert(run({ known = "1\t不是", pins = { bhvk = { "不是" } } }) == "不是")
assert(run({ words = {}, users = { ["bu4 shi4"] = { { text = "布是", weight = 0 } } } }) == "布是")
assert(run({ words = {}, pins = { bhvk = { "布是", "妈是" } } }) == "布是")
assert(run({ words = {}, pins = { bhvk = { "妈是" } } }) == nil)
assert(run({ words = {} }) == nil)
assert(run({ words = { bu4 = { ["还是"] = 1 } }, traditional = true }) == "還是")
local _, count = run({ routes = { bu, bu, bi } })
assert(count == 2, "同一次按键的重复读音只查一次，下一次重新读用户库")
assert(run({ words = { bu4 = { ["不是"] = 1 }, bi4 = { ["必是"] = 1 } } }) == "不是")
-- 资源初始化失败时不能沿用残缺的排序，也不能每次按键都重新读文件。
run({ initialization = function(env)
  local original = io.open
  local opens, closes, disconnects, errors = 0, 0, 0, 0
  rime_api = { get_user_data_dir = function() return "/mock" end }
  log.error = function() errors = errors + 1 end
  io.open = function(path)
    opens = opens + 1
    local line = path:match("_words.txt$") and "bu4\t不是\t100" or "b\tbhvk\tbu4\t1"
    return { lines = function() return function() local value = line; line = nil; return value end end,
      close = function() closes = closes + 1; return true end }
  end
  Opencc = function() return {} end
  Memory = function() return { disconnect = function() disconnects = disconnects + 1 end } end
  ReverseLookup = function() error("模拟反查加载失败") end
  assert(not append.commit(env))
  assert(not append.commit(env))
  assert(errors == 1 and opens == 2 and closes == 2 and disconnects == 1)
  append.fini(env)
  assert(disconnects == 1)
  -- 未命中路由时只读取方案表，不触发公共词表和原生资源初始化。
  io.open = function()
    opens = opens + 1
    return { lines = function() return function() return nil end end,
      close = function() closes = closes + 1; return true end }
  end
  assert(not append.commit(env) and not append.commit(env))
  assert(opens == 3 and closes == 3 and errors == 1 and not env.shi_words)
  append.fini(env)
  io.open = function()
    opens = opens + 1
    return { lines = function() return function() error("模拟读文件失败") end end,
      close = function() closes = closes + 1; return true end }
  end
  assert(not append.commit(env) and not append.commit(env))
  assert(opens == 4 and closes == 4 and errors == 2)
  append.fini(env)
  io.open = original
  -- 重建组件后读取实际方案表，连续查询只初始化一次，退出时归还固顶表。
  rime_api.get_user_data_dir = function() return "." end
  ReverseLookup = function() return { lookup = function() return "" end } end
  env.engine.schema.config = { get_int = function() return 6 end, get_bool = function() return false end }
  local snow = require "snow.snow"
  local path = snow.get_dictionary_path(env)
  assert(append.commit(env) and append.commit(env))
  -- 仅展开已查询的编码。缺码不能触发其他桶的读音解析。
  assert(rawget(env.shi_routes, "b") and not rawget(env.shi_routes, "c"))
  assert(env.shi_routes["missing"] == nil and not rawget(env.shi_routes, "c"))
  local other = env.shi_routes.c
  assert(other and #other > 0 and env.shi_routes.c == other)
  assert(snow.tsv_ref_counter[path] == 1 and errors == 2)
  append.fini(env)
  assert(not snow.tsv_ref_counter[path] and disconnects == 2)
end })
print("append_shi: direct dictionary ranking passed")
