-- 21×26（冰雪鹤道、冰雪鹤拼、冰雪鹮道）声声（SS）与声声辅（SSB）独立独占替换、
-- 动态归属热刷新、单键声声预览提示联动与幂等恢复测试。
package.path = "./lua/?.lua;" .. package.path

rime_api = {
  get_user_data_dir = function() return "." end,
  regex_match = function() return false end,
}

Candidate = function(kind, start, finish, text, comment)
  return {
    type = kind,
    _start = start,
    _end = finish,
    text = text,
    comment = comment or "",
    preedit = "",
    quality = 0,
    get_genuine = function(self) return self end,
  }
end

KeyEvent = function(repr)
  return {
    repr = repr,
    eq = function(self, other) return other and self.repr == other.repr end,
    release = function() return false end,
    ctrl = function() return false end,
    alt = function() return false end,
    super = function() return false end,
    keycode = 0,
  }
end

local function make_mem_db()
  local store = {}
  return {
    store = store,
    loaded = function() return true end,
    open = function() return true end,
    close = function() end,
    update = function(_, key, value) store[key] = value end,
    query = function(_, prefix)
      local keys = {}
      for k in pairs(store) do
        if k:sub(1, #prefix) == prefix then keys[#keys + 1] = k end
      end
      table.sort(keys)
      local i = 0
      return {
        iter = function()
          return function()
            i = i + 1
            local k = keys[i]
            if k then return k, store[k] end
          end
        end,
      }
    end,
  }
end

local mem_db = make_mem_db()
LevelDb = function() return mem_db end

local snow = require "snow.snow"
snow.errorf = function() end
local short_codes = require "snow.short_codes"
local user_dict = require "snow.user_dict"
local fix = require "snow.fix"
local shortcut_priority = require "snow.shortcut_priority"
local postpone = require "snow.postpone"
local shenyun_hint = require "snow.shenyun_hint"

local function make_harness(schema_id, postpone_standard)
  mem_db.store = {}
  short_codes.reset_cache()
  local opts = { popping = true, postpone_sbb_in_standard = postpone_standard == true }
  local props = { shape_input = "", snow_connector = "" }
  local selected = nil
  local segment = {
    start = 0,
    _end = 2,
    selected_index = 0,
    has_tag = function(_, tag) return tag == "abc" end,
    get_candidate_at = function() return selected end,
  }
  local context = {
    input = "",
    caret_pos = 0,
    composition = {
      toSegmentation = function() return { back = function() return segment end } end,
    },
    get_option = function(_, name) return opts[name] == true end,
    set_option = function(_, name, val) opts[name] = val end,
    get_property = function(_, name) return props[name] or "" end,
    set_property = function(_, name, val) props[name] = val end,
    get_selected_candidate = function() return selected end,
    refresh_non_confirmed_composition = function() end,
    clear = function() end,
    commit_notifier = { connect = function() return { disconnect = function() end } end },
    property_update_notifier = { connect = function() return { disconnect = function() end } end },
    unhandled_key_notifier = { connect = function() return { disconnect = function() end } end },
  }
  local cfg_values = {
    ["word_length/layout"] = "21x26",
    ["translator/enable_schema_user_dict"] = true,
    ["translator/user_dict_name"] = schema_id .. "_ss_ssb_test",
    ["translator/postpone_sbb_in_standard"] = postpone_standard == true,
    ["translator/shenyun_initial_keys"] = "bpmfdtnlgkhjqwvxrzcsy",
    ["speller/initials"] = "bpmfdtnlgkhjqwvxrzcsy",
    ["menu/page_size"] = 6,
  }
  local config = {
    get_string = function(_, key)
      local v = cfg_values[key]
      return type(v) == "string" and v or nil
    end,
    get_bool = function(_, key) return cfg_values[key] == true end,
    get_int = function(_, key)
      local v = cfg_values[key]
      return type(v) == "number" and v or nil
    end,
  }
  local engine = {
    context = context,
    schema = { schema_id = schema_id, config = config },
  }
  local ud_env = { engine = engine, portable_user_dir = "" }
  local fix_env = { engine = engine }
  local sp_env = { engine = engine }
  local pp_env = { engine = engine }
  local sh_env = { engine = engine }
  local path = snow.get_dictionary_path(fix_env)
  local open, reads = io.open, 0
  io.open = function(file, ...)
    if file == path then reads = reads + 1 end
    return open(file, ...)
  end
  user_dict.init(ud_env)
  fix.init(fix_env)
  shortcut_priority.init(sp_env)
  postpone.init(pp_env)
  shenyun_hint.init(sh_env)
  io.open = open
  assert(reads == 1, schema_id .. ": 固顶表实际读取次数 " .. reads)
  for code, words in pairs(sh_env.fixed) do
    assert(#code == 1 and type(words) == "table", "仅保留一键候选列表")
    assert(table.concat(words, " ") == fix_env.dict[code]:gsub("%s+", " "):match("^%s*(.-)%s*$"),
      "保留一键候选和数字别名的原始顺序")
  end
  for code in pairs(fix_env.dict) do
    if #code == 1 then assert(sh_env.fixed[code], "不能漏掉一键固顶") end
  end

  local function run_fix_sp(code, kind, words)
    context.input = code
    context.caret_pos = #code
    segment.start = 0
    segment._end = #code
    local raw = {}
    for _, w in ipairs(words) do raw[#raw + 1] = Candidate(kind, 0, #code, w, "") end
    local fixed_out = {}
    local i = 0
    yield = function(c) fixed_out[#fixed_out + 1] = c end
    fix.func({ iter = function() return function() i = i + 1; return raw[i] end end }, fix_env)
    local out = {}
    local j = 0
    yield = function(c) out[#out + 1] = c end
    shortcut_priority.func({ iter = function() return function() j = j + 1; return fixed_out[j] end end }, sp_env)
    return out
  end

  local function run_single_hints(initial)
    context.input = initial
    segment._end = 1
    local out = {}
    local emitted = false
    yield = function(c) out[#out + 1] = c end
    shenyun_hint.func({
      iter = function()
        return function()
          if emitted then return nil end
          emitted = true
          return Candidate("phrase", 0, 1, "的", "")
        end
      end,
    }, sh_env)
    return out
  end

  local function pin_at(code, word, kind, idx1, comment)
    context.input = code
    segment._end = #code
    selected = Candidate(kind, 0, #code, word, comment or "")
    segment.selected_index = (idx1 or 1) - 1
    assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)
  end

  local function cleanup()
    user_dict.fini(ud_env)
    fix.fini(fix_env)
    shortcut_priority.fini(sp_env)
    postpone.fini(pp_env)
    shenyun_hint.fini(sh_env)
    assert(not snow.tsv_pool[path] and not snow.tsv_ref_counter[path], "最后一个持有者退出后应释放固顶表")
  end

  return {
    ud_env = ud_env,
    sp_env = sp_env,
    pp_env = pp_env,
    opts = opts,
    run_fix_sp = run_fix_sp,
    run_single_hints = run_single_hints,
    pin_at = pin_at,
    cleanup = cleanup,
  }
end

-- ============================================================
-- 1. 冰雪鹤道（snow_hedao）：SS (df) 与 SSB (dfi) 各自独立替换与幂等恢复
-- ============================================================
do
  local h = make_harness("snow_hedao", true)

  -- 非空桶普通单字槽（如 db）绝不被误判为 SS/SSB 独占槽
  assert(not short_codes.is_21x26_ss_ssb_slot(h.ud_env, "db", Candidate("phrase", 0, 2, "得", "")))
  assert(short_codes.is_21x26_ss_ssb_slot(h.ud_env, "df", Candidate("initial_pair", 0, 2, "电费", "")))
  assert(short_codes.is_21x26_ss_ssb_slot(h.ud_env, "dfi", Candidate("initial_pair", 0, 3, "答复", "")))

  -- 初始状态：df = 地方（SS），dfi = 大幅（SSB）
  assert(h.run_fix_sp("df", "initial_pair", { "地方", "电费" })[1].text == "地方")
  assert(h.run_fix_sp("dfi", "initial_pair", { "大幅", "答复" })[1].text == "大幅")
  assert(h.run_fix_sp("dfii", "initial_pair", { "地方", "电费" })[1].text == "电费", "初始 dfii 应让位 SS「地方」")
  assert(h.run_fix_sp("dfii", "initial_pair", { "大幅", "答复" })[1].text == "答复", "初始 dfii 应让位 SSB「大幅」")
  assert(h.run_fix_sp("ddff", "phrase", { "地方", "电费" })[1].text == "电费", "开启标准让位时初始让位「地方」")

  -- 1A. 在声声（df）状态翻页到第 22 项固顶「电费」→ 只顶替 SS，不碰 SSB（dfi）！
  h.pin_at("df", "电费", "initial_pair", 22)
  local df1 = h.run_fix_sp("df", "initial_pair", { "地方", "电费" })
  assert(df1[1].text == "电费" and df1[1].comment:find("📌", 1, true), "df 首位应变为「电费 📌」")
  assert(h.run_fix_sp("dfi", "initial_pair", { "大幅", "答复" })[1].text == "大幅", "替换 SS 不得影响 SSB dfi「大幅」")
  assert(h.run_fix_sp("dfii", "initial_pair", { "地方", "电费" })[1].text == "地方", "替换后 dfii 应恢复「地方」并让位「电费」")
  assert(h.run_fix_sp("ddff", "phrase", { "地方", "电费" })[1].text == "地方", "替换后标准桶应恢复「地方」并让位「电费」")

  -- 单键 d 的声声提示必须热刷新为「电费」
  local d_hints = h.run_single_hints("d")
  local saw_dianfei, saw_difang = false, false
  for _, c in ipairs(d_hints) do
    if c.comment == "声声 Df" then
      if c.text == "电费" then saw_dianfei = true end
      if c.text == "地方" then saw_difang = true end
    end
  end
  assert(saw_dianfei and not saw_difang, "单键声声提示 Df 应热刷新为「电费」")

  -- 1B. 在声声辅（dfi）状态翻页到第 25 项固顶「答复」→ 只顶替 SSB，不碰 SS（df）！
  h.pin_at("dfi", "答复", "initial_pair", 25)
  assert(h.run_fix_sp("dfi", "initial_pair", { "大幅", "答复" })[1].text == "答复", "dfi 首位应变为「答复 📌」")
  assert(h.run_fix_sp("df", "initial_pair", { "地方", "电费" })[1].text == "电费", "替换 SSB 不得影响 SS df「电费」")
  assert(h.run_fix_sp("dfii", "initial_pair", { "大幅", "答复" })[1].text == "大幅", "替换后 dfii 应恢复「大幅」并让位「答复」")

  -- postpone.finalize 同样同步识别新的 SSB「答复」
  local pp_out = {}
  yield = function(c) pp_out[#pp_out + 1] = c end
  h.pp_env.known_candidates = { ["大幅"] = 3 }
  postpone.finalize(
    { Candidate("initial_pair", 0, 4, "大幅", "") },
    { Candidate("initial_pair", 0, 4, "答复", "") },
    { Candidate("", 0, 4, "∅", ""), Candidate("", 0, 4, "∅", "") },
    "dfii",
    h.pp_env
  )
  assert(pp_out[1].text == "大幅", "postpone 应同步将新 SSB「答复」后置")

  -- 1C. 幂等换回默认：df -> 地方，dfi -> 大幅
  h.pin_at("df", "地方", "initial_pair", 2)
  h.pin_at("dfi", "大幅", "initial_pair", 2)
  assert(h.run_fix_sp("df", "initial_pair", { "地方", "电费" })[1].text == "地方")
  assert(h.run_fix_sp("dfi", "initial_pair", { "大幅", "答复" })[1].text == "大幅")
  assert(h.run_fix_sp("dfii", "initial_pair", { "地方", "电费" })[1].text == "电费")
  assert(h.run_fix_sp("dfii", "initial_pair", { "大幅", "答复" })[1].text == "答复")

  h.cleanup()
end

-- ============================================================
-- 2. 冰雪鹤拼（snow_hepin）、冰雪鹮道与冰雪蝉道 SS / SSB 独立替换验证
-- ============================================================
for _, case in ipairs({
  { schema = "snow_hepin", ss = "df", ss_def = "地方", ss_alt = "电费", ssb = "dfa", ssb_def = "对方", ssb_alt = "大发" },
  { schema = "snow_chandao", ss = "/f", ss_def = "安放", ss_alt = "偶发", ssb = "/fe", ssb_def = "而发", ssb_alt = "爱抚" },
  { schema = "snow_huandao", ss = "bg", ss_def = "不够", ss_alt = "表格", ssb = "bga", ssb_def = "办公", ssb_alt = "保管" },
}) do
  local h = make_harness(case.schema, false)
  assert(h.run_fix_sp(case.ss, "initial_pair", { case.ss_def, case.ss_alt })[1].text == case.ss_def)
  assert(h.run_fix_sp(case.ssb, "initial_pair", { case.ssb_def, case.ssb_alt })[1].text == case.ssb_def)

  h.pin_at(case.ss, case.ss_alt, "initial_pair", 20)
  assert(h.run_fix_sp(case.ss, "initial_pair", { case.ss_def, case.ss_alt })[1].text == case.ss_alt)
  assert(h.run_fix_sp(case.ssb, "initial_pair", { case.ssb_def, case.ssb_alt })[1].text == case.ssb_def,
    case.schema .. " 改 SS 不得影响 SSB")

  h.pin_at(case.ssb, case.ssb_alt, "initial_pair", 20)
  assert(h.run_fix_sp(case.ssb, "initial_pair", { case.ssb_def, case.ssb_alt })[1].text == case.ssb_alt)
  assert(h.run_fix_sp(case.ss, "initial_pair", { case.ss_def, case.ss_alt })[1].text == case.ss_alt,
    case.schema .. " 改 SSB 不得影响 SS")

  h.pin_at(case.ss, case.ss_def, "initial_pair", 2)
  h.pin_at(case.ssb, case.ssb_def, "initial_pair", 2)
  assert(h.run_fix_sp(case.ss, "initial_pair", { case.ss_def, case.ss_alt })[1].text == case.ss_def)
  assert(h.run_fix_sp(case.ssb, "initial_pair", { case.ssb_def, case.ssb_alt })[1].text == case.ssb_def)

  h.cleanup()
end

-- ============================================================
-- 3. 21×26 SS ↔ SSB 双向自动释放＋自然补位验证（snow_hepin: df=地方, dfa=对方）
-- ============================================================
do
  local h = make_harness("snow_hepin", false)

  -- 3A. 2 码 SS（df）选中 3 码 SSB（dfa）的「对方」→ df 固顶「对方」，dfa 自动释放并让位「对方」，自然浮出「地方」
  h.pin_at("df", "对方", "initial_pair", 3)
  local df1 = h.run_fix_sp("df", "initial_pair", { "地方", "对方", "大发" })
  assert(df1[1].text == "对方" and df1[1].comment:find("📌", 1, true), "df 应变为「对方 📌」")
  local dfa1 = h.run_fix_sp("dfa", "initial_pair", { "对方", "地方", "大发" })
  assert(dfa1[1].text == "地方" and not dfa1[1].comment:find("📌", 1, true),
    "dfa 被自动释放后「对方」应让位并自然顶出「地方」（无 📌）")

  -- 3B. 双向释放（3 码抢 2 码）：在 3 码 SSB（dfa）上选回「对方」→ dfa 恢复默认「对方 📌」，df 自动释放并自然顶出「地方」
  h.pin_at("dfa", "对方", "initial_pair", 2)
  local dfa2 = h.run_fix_sp("dfa", "initial_pair", { "对方", "地方", "大发" })
  assert(dfa2[1].text == "对方" and dfa2[1].comment:find("📌", 1, true), "dfa 应恢复默认「对方 📌」")
  local df2 = h.run_fix_sp("df", "initial_pair", { "对方", "地方", "大发" })
  assert(df2[1].text == "地方" and not df2[1].comment:find("📌", 1, true),
    "双向释放后 df 不再固顶「对方」，自然顶出「地方」（无 📌）")

  h.cleanup()
end

-- 用合成候选隔离排序契约：一简字让位与历史后置必须共同选择新首选，
-- 下游再次运行 shortcut_priority 后也不能把旧首选抬回来。
for _, schema in ipairs({ "snow_hedao", "snow_hepin", "snow_huandao" }) do
  local h = make_harness(schema, false)
  local code = "wov"
  h.pp_env.engine.context.input = code
  h.pp_env.known_candidates = { ["甲"] = 2 }
  local output = {}
  yield = function(c) output[#output + 1] = c end
  postpone.finalize(
    { Candidate("phrase", 0, 3, "甲", "") },
    { Candidate("phrase", 0, 3, "我", ""), Candidate("phrase", 0, 3, "乙", "") },
    { Candidate("", 0, 3, "∅", ""), Candidate("", 0, 3, "∅", ""), Candidate("", 0, 3, "∅", "") },
    code, h.pp_env
  )
  local final, index = {}, 0
  yield = function(c) final[#final + 1] = c end
  shortcut_priority.func({ iter = function() return function()
    index = index + 1
    return output[index]
  end end }, h.sp_env)
  assert(final[1].text == "乙" and h.pp_env.known_candidates["乙"] == 3,
    schema .. ": 后置器必须使用与下游一致的一简归属，并记录实际展示的新首选")
  h.cleanup()
end

print("shenyun-ss-ssb-pin.test.lua: 21x26 SS/SSB independent exclusive replacement & hot sync passed")
