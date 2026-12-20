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
  assert(history.process(key, { engine = engine, input_key = "i" }) == expected)
  assert(table.concat(log, "|") == events)
end

check(true, "历史", snow.kAccepted, "")
check(false, "历史", snow.kAccepted, "历史|direct_commit_text=历史|commit_text=历史|clear")
check(false, nil, snow.kNoop, "")
