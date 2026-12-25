package.path = "./lua/?.lua;" .. package.path
local history = require "snow.history"
local snow = require "snow.snow"
local key = {
  keycode = 50, release = function() return false end,
  ctrl = function() return true end, repr = function() return "Control+2" end,
}

local function check(selected, candidate, expected, events)
  local log = {}
  local function record(text) log[#log + 1] = text end
  local context = {
    input = "i", has_menu = function() return true end,
    select = function(_, slot) assert(slot == 1); return selected end,
    composition = { back = function()
      assert(not selected)
      return { get_candidate_at = function(_, slot)
        assert(slot == 1)
        if candidate then return { text = candidate } end
      end }
    end },
    set_property = function(_, name, value) record(name .. "=" .. value) end,
    clear = function() record("clear") end,
  }
  local engine = { context = context, commit_text = function(_, text) record(text) end }
  assert(history.processor.func(key, { engine = engine, input_key = "i" }) == expected)
  assert(table.concat(log, "|") == events)
end

check(true, "历史", snow.kAccepted, "")
check(false, "历史", snow.kAccepted, "历史|direct_commit_text=历史|commit_text=历史|clear")
check(false, nil, snow.kNoop, "")

-- 处理器和翻译器由 Rime 分别创建 env，同一个上下文只能监听一次。
local callbacks = {}
local config = {
  get_string = function(_, name) if name == "history/input" then return "`" end end,
  get_int = function(_, name) if name == "history/max_records" then return 2 end end,
  get_double = function() return 100 end,
}
local context = { input = "`", has_menu = function() return true end }
context.commit_notifier = { connect = function(_, fn)
  callbacks[fn] = true
  return { disconnect = function() assert(callbacks[fn]); callbacks[fn] = nil end }
end }
local engine = { context = context, schema = { config = config } }
local p, t = { engine = engine }, { engine = engine }
local processor = history.processor
local translator = history.translator
processor.init(p)
translator.init(t)
local function commit(text)
  local count = 0
  context.get_commit_text = function() count = count + 1; return text end
  for fn in pairs(callbacks) do fn(context) end
  assert(count == 1, "每次上屏只能记录一次，实际 " .. count)
end
for _, text in ipairs({ "旧", "甲", "乙", "甲", "`", "， " }) do commit(text) end
local candidates = {}
Candidate = function(kind, _, _, text) return { type = kind, text = text } end
yield = function(cand) candidates[#candidates + 1] = cand end
local segment = { start = 0, _end = 1, has_tag = function() return false end }
translator.func("`", segment, t)
assert(#candidates == 2 and candidates[1].text == "甲" and candidates[2].text == "乙")
assert(candidates[1].quality == 100 - 0.001 and candidates[2].quality == 100 - 0.002)
candidates = {}
translator.func("abc", segment, t)
assert(#candidates == 0, "普通输入不能混入高权重历史")
t.size = 0
translator.func("`", segment, t)
assert(#candidates == 0, "零条展示上限不能泄出首条历史")
t.size = 1
translator.func("`", segment, t)
assert(#candidates == 1 and candidates[1].text == "甲")
t.size = 20
local chosen
context.select = function(_, slot) chosen = slot; return true end
local function control(code, name)
  key.keycode = code
  key.repr = function() return name end
  return processor.func(key, p)
end
p.size = 1
assert(control(50, "Control+2") == snow.kNoop and chosen == nil, "不选取展示上限外的候选")
p.size = 20
assert(control(0xffbf, "Control+F2") == snow.kNoop and chosen == nil)
for digit = 0, 9 do
  chosen = nil
  local slot = ("23890"):find(tostring(digit), 1, true)
  assert(control(48 + digit, "Control+" .. digit) == (slot and snow.kAccepted or snow.kNoop))
  assert(chosen == slot)
end
key.ctrl = function() return false end
assert(control(50, "2") == snow.kNoop)
key.ctrl = function() return true end
assert(control(0xffb2, "Control+KP_2") == snow.kAccepted and chosen == 1)
translator.fini(t)
assert(next(callbacks) == nil)
translator.fini(t)
translator.init(t)
commit("丙")
translator.fini(t)
assert(next(callbacks) == nil)
