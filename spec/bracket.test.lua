package.path = "./lua/?.lua;" .. package.path
local snow = require "snow.snow"
local bracket = require "snow.bracket"
local query = require "snow.bracket_query"
local function key(code)
  return { keycode = type(code) == "string" and code:byte() or code,
    release = function() return false end, ctrl = function() return false end,
    alt = function() return false end, super = function() return false end, caps = function() return false end }
end
local segment = { start = 0, _end = 1, selected_index = 0, has_tag = function(_, tag) return tag == "abc" end }
local properties, options, commits, forwarded, updates = {}, {}, {}, {}, {}
local context = { input = "b", caret_pos = 1 }
function context:get_property(k) return properties[k] or "" end
function context:set_property(k, v) properties[k] = v end
function context:get_option(k) return options[k] or false end
function context:refresh_non_confirmed_composition() end
function context:push_input(s) self.input = self.input .. s; self.caret_pos = #self.input; segment._end = #self.input end
function context:pop_input(n) self.input = self.input:sub(1, #self.input - n); self.caret_pos = #self.input; segment._end = #self.input end
function context:clear() self.input = ""; self.caret_pos = 0; segment._end = 0 end
function context:get_selected_candidate() return self.selected end
context.composition = { toSegmentation = function() return { back = function() return segment end } end }
context.update_notifier = { connect = function() return { disconnect = function() end } end }
Candidate = function(kind, first, last, text, comment)
  return { type = kind, _start = first, _end = last, text = text, comment = comment,
    get_genuine = function(self) return self end }
end
DictEntry = function() return {} end
local learned = {}
local env = { engine = { context = context, schema = { schema_id = "snow_landao", config = {
  get_string = function(_, k) if k == "word_length/layout" then return "21x21" end end,
} }, commit_text = function(_, text) commits[#commits + 1] = text end,
  process_key = function(_, event) forwarded[#forwarded + 1] = event.keycode end } }
bracket.processor.init(env)
local q = env.bracket_query
q.bracket_routes = "\nbhvu\tbu4\t不\tbhkf\tbhgh\nbhuu\tbu4\t布\tbhkf\tbhgh\nbkii\tbi4\t必\tbkkf\tbkgh\n"
q.bracket_words = { ["bu4 shi4"] = { ["不是"] = 100, ["布是"] = 1 }, ["bi4 shi4"] = { ["必是"] = 10 },
  ["bu4 shang4"] = { ["不上"] = 1e9 } }
q.bracket_fixed = { dict = {} }
q.bracket_memory = { user_dict = { lookup_words = function(_, code)
  local rows = learned[code] or {}
  local index = 0
  return { iter = function() return function() index = index + 1; return rows[index] end end }
end }, start_session = function() end, finish_session = function() end,
  update_userdict = function(_, entry, count, prefix)
    assert(count == 1 and prefix == "")
    updates[#updates + 1] = entry
    learned[entry.custom_code:match("^(.-) $" )] = { { text = entry.text, weight = -5 } }
  end }
local fenv = { engine = env.engine }
bracket.filter.init(fenv)
local emitted = {}
yield = function(candidate) emitted[#emitted + 1] = candidate end
local empty = { iter = function() return function() return nil end end }
local function menu()
  emitted = {}; bracket.filter.func(empty, fenv)
  context.selected = emitted[1]
  return emitted
end
local function input(code)
  context.input, context.caret_pos, segment._end = code, #code, #code
end
assert(bracket.processor.func(key("["), env) == snow.kAccepted and #commits == 0)
assert(menu()[1].text == "不是" and #emitted == 3, "是桶非空时，上桶不参与，所有候选可选")
bracket.processor.func(key(snow.kBackSpace), env)
input("bh"); bracket.processor.func(key("["), env)
bracket.processor.func(key("v"), env)
assert(properties.shape_input == "v" and context.input == "bh", "21×21 补辅不能塞进主音码")
assert(menu()[1].text == "不是" and #emitted == 1, "补辅按实际字形过滤，不能混用同音字的形码")
bracket.processor.func(key(snow.kBackSpace), env)
assert(properties.shape_input == "" and properties.snow_bracket == "1")
bracket.processor.func(key(snow.kBackSpace), env)
assert(properties.snow_bracket == "" and context.input == "bh" and #updates == 0, "撤销不学习、不提交")
input("b")
bracket.processor.func(key("["), env); menu()
context.selected = emitted[2]
local chosen = context.selected.text
bracket.processor.func(key("b"), env)
assert(commits[1] == chosen and forwarded[1] == string.byte("b") and #updates == 1)
assert(not snow.redispatching and snow.handover == nil)
input("b"); bracket.processor.func(key("["), env)
assert(menu()[1].text == chosen, "确认后的真实用户词权重应改变后续桶内排名")
q.bracket_fixed.dict = { bhkf = { "不是" } }
assert(menu()[1].text == "不是", "标准码固顶优先于学习，但不改变标准码本身")
q.bracket_fixed.dict = {}
bracket.processor.func(key(snow.kEscape), env)
assert(context.input == "" and #updates == 1)
input("bh"); bracket.processor.func(key("["), env)
menu(); bracket.processor.func(key(snow.kSpace), env)
assert(#updates == 2 and #commits == 2)
input("b"); options.buffered = true
assert(bracket.processor.func(key("["), env) == snow.kNoop, "缓冲模式保持原有接口")
options.buffered = false
-- 无是词时进入上桶；删除系统索引中的是词不应让学习词丢失。
q.bracket_words = { ["bu4 shang4"] = { ["不上"] = 1 } }; learned = {}
bracket.processor.func(key("["), env)
assert(menu()[1].text == "不上")
bracket.processor.func(key(snow.kEscape), env)
-- 三拼前两码补调进入原始音码；之后笔画进入 shape_input。
env.engine.schema.schema_id = "snow_lanpin"
input("bh"); q.bracket_routes = "\nbhavi\tbu4\t不\tbhkf\tbhgh\n"; q.bracket_route_input = nil
bracket.processor.func(key("["), env)
bracket.processor.func(key("a"), env)
assert(context.input == "bha" and properties.shape_input == "")
bracket.processor.func(key("v"), env)
assert(context.input == "bha" and properties.shape_input == "v")
bracket.processor.func(key(snow.kBackSpace), env)
bracket.processor.func(key(snow.kBackSpace), env)
assert(context.input == "bh" and properties.snow_bracket == "1")
q.bracket_memory.disconnect = function() end
bracket.processor.fini(env)
print("bracket: 桶间回退、自适应排序、固顶、读音／形码隔离、补辅撤销、顶屏学习及无预览写入通过")
