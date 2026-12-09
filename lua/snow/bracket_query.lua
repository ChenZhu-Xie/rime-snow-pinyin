-- 单字连接候选查询
-- 静态读音索引只作底座；桶内合并实时用户词和标准码固顶，确认时才学习。

local snow = require "snow.snow"
local fix = require "snow.fix"
local query = {}

---@class BracketQueryEnv: Env
---@field bracket_routes string|nil
---@field bracket_words table<string, table<string, number>>|nil
---@field bracket_memory Memory|nil
---@field bracket_fixed FixEnv|nil
---@field bracket_route_input string|nil
---@field bracket_readings table|nil
---@field bracket_records table<string, table>|nil

local function read(name)
  local file = assert(io.open(rime_api.get_user_data_dir() .. "/lua/snow/brackets/" .. name .. ".txt", "r"))
  local result = file:read("*a") or ""
  file:close()
  return result
end

---@param env BracketQueryEnv
function query.load(env)
  if env.bracket_routes then return end
  env.bracket_routes = read(env.engine.schema.schema_id)
  env.bracket_words = {}
  for first, word, last, weight in read("words"):gmatch("\n([^#\t\n]+)\t([^\t\n]+)\t([^\t\n]+)\t([^\n]+)") do
    local code = first .. " " .. last
    env.bracket_words[code] = env.bracket_words[code] or {}
    env.bracket_words[code][word] = tonumber(weight) or 0
  end
  local config = env.engine.schema.config
  local namespace = config:get_string("word_length/layout") == "21x26" and "shenyun" or "translator"
  env.bracket_memory = Memory(env.engine, env.engine.schema, namespace)
  env.bracket_fixed = { engine = env.engine }
  fix.init(env.bracket_fixed)
end

---@param env BracketQueryEnv
---@param input string
---@return table
function query.routes(env, input)
  query.load(env)
  if env.bracket_route_input == input then return env.bracket_readings end
  local result = {}
  local marker = "\n" .. input
  local position = env.bracket_routes:find(marker, 1, true)
  while position do
    local ending = env.bracket_routes:find("\n", position + 1, true) or (#env.bracket_routes + 1)
    local line = env.bracket_routes:sub(position + 1, ending - 1):gsub("\r$", "")
    local code, reading, character, shi, shang = line:match("^([^\t]+)\t([^\t]+)\t([^\t]+)\t([^\t]+)\t([^\t]+)$")
    if code and code:sub(1, #input) == input then
      local route = result[reading] or { characters = {}, shi = shi, shang = shang, next_keys = {} }
      for _, codepoint in utf8.codes(character) do route.characters[utf8.char(codepoint)] = true end
      local next_key = code:sub(#input + 1, #input + 1)
      if next_key ~= "" then route.next_keys[next_key] = true end
      result[reading] = route
    end
    position = env.bracket_routes:find(marker, ending, true)
  end
  env.bracket_route_input, env.bracket_readings = input, result
  return result
end

local function better(a, b)
  if (a.pin ~= nil) ~= (b.pin ~= nil) then return a.pin ~= nil end
  if a.pin and b.pin and a.pin ~= b.pin then return a.pin < b.pin end
  if a.learned ~= b.learned then return a.learned end
  if a.weight ~= b.weight then return a.weight > b.weight end
  return a.text < b.text
end

---@param env BracketQueryEnv
---@param input string
---@return table[]
function query.candidates(env, input)
  local routes = query.routes(env, input)
  env.bracket_records = {}
  for _, tail in ipairs({ { "是", "shi4", "shi" }, { "上", "shang4", "shang" } }) do
    local words = {}
    for reading, route in pairs(routes) do
      local canonical = reading .. " " .. tail[2]
      local function add(word, weight, learned)
        local first = snow.sub(word, 1, 1)
        if utf8.len(word) ~= 2 or snow.sub(word, -1, -1) ~= tail[1] or not route.characters[first] then return end
        local candidate = { text = word, canonical = canonical, weight = weight, learned = learned,
          standard = route[tail[3]], next_keys = route.next_keys }
        if not words[word] or better(candidate, words[word]) then words[word] = candidate end
      end
      for word, weight in pairs(env.bracket_words[canonical] or {}) do add(word, weight, false) end
      local user = env.bracket_memory and env.bracket_memory.user_dict
      if user then
        for entry in user:lookup_words(canonical, false, 0):iter() do add(entry.text, entry.weight, true) end
      end
      if env.bracket_fixed then
        for index, word in ipairs(fix.get_customized_list(env.bracket_fixed, route[tail[3]])) do
          if not words[word] then add(word, 0, false) end
          if words[word] and words[word].canonical == canonical then words[word].pin = index end
        end
      end
    end
    local result = {}
    for _, word in pairs(words) do result[#result + 1] = word end
    if #result > 0 then
      table.sort(result, better)
      for _, row in ipairs(result) do env.bracket_records[row.text] = row end
      return result -- 桶间先是后上；学习只改变首个非空桶内的顺序。
    end
  end
  return {}
end

---@param env BracketQueryEnv
---@param text string
function query.learn(env, text)
  local record = env.bracket_records and env.bracket_records[text]
  local memory = env.bracket_memory
  if not record or not memory or not memory.user_dict then return end
  local entry = DictEntry()
  entry.text, entry.custom_code = text, record.canonical .. " "
  memory:start_session()
  memory:update_userdict(entry, 1, "")
  memory:finish_session()
end

---@param env BracketQueryEnv
function query.fini(env)
  if env.bracket_fixed then fix.fini(env.bracket_fixed) end
  if env.bracket_memory then env.bracket_memory:disconnect() end
  env.bracket_memory, env.bracket_fixed = nil, nil
  env.bracket_routes, env.bracket_words, env.bracket_readings, env.bracket_records = nil, nil, nil, nil
end

return query
