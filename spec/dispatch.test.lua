package.path = "./lua/?.lua;" .. package.path
local snow = require "snow.snow"
local dispatch = require "snow.dispatch"

for _, name in ipairs({ "bracket", "connector", "popping", "combo_popping", "abbreviation", "editor", "shape_processor" }) do
  local module = require("snow." .. name)
  local processor = module.processor or module
  for _, code in ipairs({ -1, 0xd800, 0xdfff, 0x1008ff12, 0x110000 }) do
    assert(processor.func({ keycode = code }, {}) == snow.kNoop, name)
  end
end
for _, code in ipairs({ 0, 97, snow.kBackSpace, 0x10ffff }) do assert(dispatch.valid_code(code)) end

local failure = {}
local function fail() error(failure) end
local function throws(fn, ...)
  local ok, err = pcall(fn, ...)
  assert(not ok and err == failure)
end
local context = {
  confirm_current_selection = function() assert(snow.handover == 3) end,
  commit = fail,
  clear = function() end,
  set_property = function() end,
}
throws(dispatch.confirm, context, false, 3)
assert(snow.handover == nil)
dispatch.confirm(context, true, 3)
assert(snow.handover == nil)
local engine = { context = context, commit_text = fail, process_key = fail }
snow.handover = 5
throws(dispatch.commit, engine, "字", fail, {})
assert(snow.handover == 5 and not snow.redispatching)
engine.commit_text = function() assert(snow.handover == 1) end
throws(dispatch.commit, engine, "字", fail, {})
assert(snow.handover == 5)
engine.process_key = function()
  assert(snow.handover == 5 and snow.redispatching)
  throws(dispatch.forward, fail)
  assert(snow.redispatching)
  fail()
end
throws(dispatch.commit, engine, "字", function() end, {})
assert(snow.handover == 5 and not snow.redispatching)
snow.handover = nil
dispatch.forward(function() assert(snow.redispatching) end)
assert(not snow.redispatching)
