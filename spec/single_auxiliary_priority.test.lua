package.path = "lua/?.lua;lua/?/init.lua;" .. package.path

rime_api = {
  get_user_data_dir = function() return "." end,
  get_rime_version = function() return "1.17.0" end,
}

local elements_db = {
  ["度"] = "丶一・乙丶",
  ["读"] = "丶乙・十",
  ["赌"] = "贝・十",
  ["渡"] = "水・丶一丿",
  ["妒"] = "乙丿・丶乙",
  -- 簵 缺失于拆分页
}
local strokes_db = {
  ["度"] = "413122154G",
  ["渡"] = "441413122154G",
  -- 𬭊 模拟未收录笔画字
}

ReverseLookup = function(name)
  if name == "snow_bihua" then
    return { lookup = function(_, ch) return strokes_db[ch] or "" end }
  end
  return { lookup = function(_, ch) return elements_db[ch] or "" end }
end

local filter = require "snow.single_auxiliary_priority"

local function run_case(schema_id, layout, current, shape_input, cands)
  local config = {
    get_string = function(_, key)
      if key == "word_length/layout" then return layout end
      if key == "translator/shape_elements" then return "snow_landao_chaifen" end
      if key == "translator/shape_mapping" then return "radical_jiandao.txt" end
      return nil
    end,
    get_int = function(_, key)
      if key == "menu/page_size" then return 6 end
      return nil
    end,
    get_list = function() return nil end,
  }
  local context = {
    input = current,
    get_property = function(_, key)
      if key == "shape_input" then return shape_input end
      if key == "shape_status" then return "" end
      return ""
    end,
    composition = {
      toSegmentation = function()
        return { back = function() return { start = 0, _end = #current, has_tag = function(_, t) return t == "abc" end } end }
      end,
    },
  }
  local env = { engine = { schema = { schema_id = schema_id, config = config }, context = context } }
  filter.init(env)
  local out = {}
  yield = function(c) out[#out + 1] = c.text end
  local i = 0
  filter.func({
    iter = function()
      return function()
        i = i + 1
        return cands[i]
      end
    end,
  }, env)
  filter.fini(env)
  return table.concat(out, "|")
end

-- 1. 经典键道：误学进 userdb 的无拆分生僻字「簵」排在首位时，必须降权到所有真实形码匹配字之后。
local r1 = run_case("snow_jiandao", "21x21", "dj", "a", {
  { text = "簵", type = "user_phrase", comment = "" },
  { text = "赌", type = "phrase", comment = "" },
  { text = "渡", type = "phrase", comment = "" },
  { text = "妒", type = "phrase", comment = "" },
})
assert(r1 == "赌|渡|妒|簵", "无拆分学习字必须降到真实匹配字之后，实际：" .. r1)

-- 2. 固顶项后的首屏仍须把无拆分学习字「簵」沉到真实匹配字之后，且不移动固顶项位置。
local r2 = run_case("snow_jiandao", "21x21", "dj", "o", {
  { text = "读", type = "fixed", comment = "📌" },
  { text = "簵", type = "user_phrase", comment = "" },
  { text = "度", type = "phrase", comment = "" },
  { text = "渡", type = "user_phrase", comment = "" },
})
assert(r2 == "读|度|渡|簵", "固顶之后的无拆分学习字也必须降权，实际：" .. r2)

-- 3. 有真实形码记录的 user_phrase 保持原生学习优先，不被误降权。
local r3 = run_case("snow_hedao", "21x26", "dj", "a", {
  { text = "渡", type = "user_phrase", comment = "" },
  { text = "赌", type = "phrase", comment = "" },
  { text = "簵", type = "user_phrase", comment = "" },
  { text = "妒", type = "phrase", comment = "" },
})
assert(r3 == "渡|赌|妒|簵", "有拆分的 user_phrase 须保留优先，无拆分 user_phrase 须沉底，实际：" .. r3)

-- 4. 经典三拼补笔画时，未收录笔画的 user_phrase 同样降权，有笔画记录的 user_phrase 保留优先。
local r4 = run_case("snow_sanpin", "21x21", "dj", "aa", {
  { text = "𬭊", type = "user_phrase", comment = "" },
  { text = "渡", type = "user_phrase", comment = "" },
  { text = "度", type = "phrase", comment = "" },
})
assert(r4 == "渡|度|𬭊", "三拼无笔画记录的 user_phrase 必须降权，实际：" .. r4)

-- 5. 单字不能跨过多字词。
local r5 = run_case("snow_landao", "21x21", "dj", "a", {
  { text = "簵", type = "user_phrase", comment = "" },
  { text = "赌", type = "phrase", comment = "" },
  { text = "渡口", type = "phrase", comment = "" },
  { text = "妒", type = "phrase", comment = "" },
})
assert(r5 == "赌|簵|渡口|妒", "单字不得跨过多字词，实际：" .. r5)

-- 莲道跨读音重复路径只调整普通单字，不能越过固顶、学习首选或词语。
elements_db["馏"] = "丿乙・丿乙"
elements_db["飗"] = "丿乙・丿乙"
local function alternate(schema, suffix, kind, comment, barrier)
  local candidates = {{ text = "馏", type = kind, comment = comment }}
  if barrier then candidates[#candidates+1] = { text = "馏分", type = "phrase", comment = "" } end
  candidates[#candidates+1] = { text = "飗", type = "phrase", comment = "" }
  return run_case(schema, "21x21", "lk", suffix, candidates)
end
assert(alternate("snow_liandao", "uau", "phrase", "") == "飗|馏")
assert(alternate("snow_liandao", "ua", "phrase", "") == "馏|飗")
assert(alternate("snow_landao", "uau", "phrase", "") == "馏|飗")
assert(alternate("snow_liandao", "uau", "user_phrase", "") == "馏|飗")
assert(alternate("snow_liandao", "uau", "phrase", "📌") == "馏|飗")
assert(alternate("snow_liandao", "uau", "phrase", "", true) == "馏|馏分|飗")
elements_db["鹠"] = "丿乙・丿乙"
for _, pair in ipairs({{"鹠", "飗"}, {"飗", "鹠"}}) do
  local result = run_case("snow_liandao", "21x21", "lk", "uau", {
    { text = pair[1], type = "phrase", comment = "" },
    { text = "馏", type = "phrase", comment = "" },
    { text = pair[2], type = "phrase", comment = "" },
  })
  assert(result == "飗|鹠|馏", result)
end
-- 正常拼音的指定调笔短码让位，保留部件、固定位置及学习优先。
strokes_db["龴"] = "54G"
strokes_db["以"] = "5434G"
for _, row in ipairs({{"snow_lanpin", "21x21", "yf"}, {"snow_sanpin", "21x21", "yk"},
    {"snow_hepin", "21x26", "wi"}}) do
  local function probe(kind, comment, main)
    return run_case(row[1], row[2], main or row[3], "uao", {
      { text = "龴", type = kind, comment = comment },
      { text = "以", type = "phrase", comment = "" },
    })
  end
  assert(probe("phrase", "") == "以|龴")
  assert(probe("user_phrase", "") == "龴|以")
  assert(probe("phrase", "📌") == "龴|以")
  assert(probe("phrase", "", "bb") == "龴|以")
end
print("ok")
