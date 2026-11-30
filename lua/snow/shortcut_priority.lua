-- 二字简词首选分工
-- 仅重排非标准路径；标准声韵二字词及补辅原样通过，不修改候选权重。

local snow = require "snow.snow"
local filter = {}

---@class ShortcutOwners
---@field words table<string, string>
---@field codes table<string, string>
---@field costs table<string, number>

---@class ShortcutPriorityEnv: Env
---@field shortcut_owners ShortcutOwners|nil

---@type table<string, ShortcutOwners>
local cache = setmetatable({}, { __mode = "v" })

---@param schema string
---@return ShortcutOwners|nil
function filter.load(schema)
  if cache[schema] then return cache[schema] end
  local file = io.open(rime_api.get_user_data_dir() .. "/lua/snow/shortcut_owners/" .. schema .. ".txt", "r")
  if not file then return nil end
  local data = { words = {}, codes = {}, costs = {} }
  for line in file:lines() do
    local code, word, cost = line:match("^([^\t]+)\t([^\t]+)\t(%d+)$")
    if code and word and cost then
      data.words[word], data.codes[code], data.costs[word] = code, word, tonumber(cost)
    end
  end
  file:close()
  cache[schema] = data
  return data
end

---@param candidate Candidate
---@param input string
---@param context Context
---@param data ShortcutOwners|nil
---@return boolean
function filter.needs_postponing(candidate, input, context, data)
  if not data or not candidate or utf8.len(candidate.text) ~= 2 then return false end
  local key = context:get_property("snow_connector") or ""
  local code, cost = input, math.max(3, #input)
  if key ~= "" then
    if candidate.type ~= "connector_match" then return false end
    code = input .. key:upper()
    cost = #input + (key == "]" and 1 or 2)
  elseif candidate.type == "short_pair" then
    cost = 4
  elseif candidate.type ~= "initial_pair" then
    return false
  end
  local selected = data.codes[code]
  if selected then return selected ~= candidate.text end
  local owner = data.words[candidate.text]
  return owner ~= nil and owner ~= code and data.costs[candidate.text] <= cost
end

---@param env ShortcutPriorityEnv
function filter.init(env)
  env.shortcut_owners = filter.load(env.engine.schema.schema_id)
end

---@param segment Segment
---@param env ShortcutPriorityEnv
function filter.tags_match(segment, env)
  return env.shortcut_owners ~= nil and segment:has_tag("abc")
end

---@param translation Translation
---@param env ShortcutPriorityEnv
function filter.func(translation, env)
  local context = env.engine.context
  local input = snow.current(context) or ""
  local pending = {}
  local emitted = false
  for candidate in translation:iter() do
    if not emitted and #pending < 100 and filter.needs_postponing(candidate, input, context, env.shortcut_owners) then
      pending[#pending + 1] = candidate
    else
      if not emitted and #pending == 100 then
        -- 不为找替代首选无界扫描；缺少替代候选时保持可输入，并保留原序。
        for _, previous in ipairs(pending) do yield(previous) end
        pending = {}
      end
      yield(candidate)
      if not emitted then
        emitted = true
        for _, previous in ipairs(pending) do yield(previous) end
        pending = {}
      end
    end
  end
  for _, candidate in ipairs(pending) do yield(candidate) end
end

return filter
