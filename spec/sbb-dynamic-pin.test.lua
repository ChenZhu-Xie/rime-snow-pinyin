-- 21×21 声辅字／声辅辅（SBB）自由候选、单槽独占替换与动态让位恢复的幂等测试。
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

-- 内存模拟 LevelDB（支持前缀查询与读写），避免测试触碰磁盘。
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
local short_character = require "snow.short_character"
local postpone = require "snow.postpone"
local sbb_candidates = require "snow.sbb_candidates"
local hint = require "snow.hint"

local function make_harness(schema_id, options_map, config_overrides)
  local opts = options_map or { popping = true }
  local props = { shape_input = "", shape_status = "" }
  local selected = nil
  local segment = {
    start = 0,
    _end = 1,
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
    ["word_length/layout"] = "21x21",
    ["translator/enable_schema_user_dict"] = true,
    ["translator/user_dict_name"] = schema_id .. "_test_db",
    ["translator/postpone_sbb_in_standard"] = false,
    ["menu/page_size"] = 5,
  }
  for k, v in pairs(config_overrides or {}) do cfg_values[k] = v end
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
  return {
    engine = engine,
    context = context,
    opts = opts,
    props = props,
    segment = segment,
    set_selected = function(cand, idx1)
      selected = cand
      segment.selected_index = (idx1 or 1) - 1
    end,
  }
end

local function run_fix_and_short(h, fix_env, sc_env, input, shape, status, candidates)
  h.context.input = input
  h.context.caret_pos = #input
  h.segment.start = 0
  h.segment._end = #input
  h.props.shape_input = shape or ""
  h.props.shape_status = status or ""

  local fixed_out = {}
  local idx = 0
  yield = function(c) fixed_out[#fixed_out + 1] = c end
  fix.func({
    iter = function()
      return function()
        idx = idx + 1
        return candidates[idx]
      end
    end,
  }, fix_env)

  local final_out = {}
  local fidx = 0
  yield = function(c) final_out[#final_out + 1] = c end
  short_character.func({
    iter = function()
      return function()
        fidx = fidx + 1
        return fixed_out[fidx]
      end
    end,
  }, sc_env)
  return final_out
end

-- ============================================================
-- 1. SBB 预建自由候选：莲道 & 兰拼（2→3→4 字词、截断 <= 40、无 5 字词）
-- ============================================================
do
  local h = make_harness("snow_liandao")
  local sbb_env = { engine = h.engine }
  sbb_candidates.init(sbb_env)
  h.context.input = "d"
  h.props.shape_input = "ia"
  local out = {}
  yield = function(c) out[#out + 1] = c end
  sbb_candidates.func("d", h.segment, sbb_env)
  assert(#out == 40, "莲道 dia 应截断为 40 项，实际 " .. tostring(#out))
  local has_dafu, has_ditu, has_deguo = false, false, false
  for i, c in ipairs(out) do
    assert(c.type == "sbb_word")
    local len = utf8.len(c.text)
    assert(len and len >= 2 and len <= 4, "SBB 仅允许二～四字词：" .. c.text)
    if i > 1 then
      assert(utf8.len(out[i - 1].text) <= len, "必须保持 2→3→4 词长非降序")
      assert(out[i - 1].quality > c.quality, "quality 必须严格递减")
    end
    if c.text == "大幅" then has_dafu = true end
    if c.text == "地图" then has_ditu = true end
    if c.text == "德国" then has_deguo = true end
  end
  assert(has_dafu and has_ditu and has_deguo, "dia 应无白名单过滤，包含大幅、地图、德国")

  -- 整句模式与非 SBB 编码不得输出
  h.opts.popping = false
  local empty_out = {}
  yield = function(c) empty_out[#empty_out + 1] = c end
  sbb_candidates.func("d", h.segment, sbb_env)
  assert(#empty_out == 0, "整句模式不触发 SBB 翻译器")
  h.opts.popping = true
  h.props.shape_input = "i"
  sbb_candidates.func("d", h.segment, sbb_env)
  assert(#empty_out == 0, "单辅不触发 SBB 翻译器")
  sbb_candidates.fini(sbb_env)

  -- 拼系（冰雪兰拼）三码主输入同样输出二～四字词
  local h_lp = make_harness("snow_lanpin")
  local lp_env = { engine = h_lp.engine }
  sbb_candidates.init(lp_env)
  h_lp.context.input = "dia"
  h_lp.props.shape_input = ""
  local lp_out = {}
  yield = function(c) lp_out[#lp_out + 1] = c end
  sbb_candidates.func("dia", h_lp.segment, lp_env)
  assert(#lp_out > 0 and #lp_out <= 40, "兰拼 dia 应输出 1..40 项")
  for i, c in ipairs(lp_out) do
    local len = utf8.len(c.text)
    assert(len and len >= 2 and len <= 4)
    if i > 1 then assert(utf8.len(lp_out[i - 1].text) <= len) end
  end
  sbb_candidates.fini(lp_env)
end

-- ============================================================
-- 2. 声辅单字（2 码 SB `di`）跨页独占替换与标准桶让位幂等恢复
-- ============================================================
do
  short_codes.reset_cache()
  mem_db.store = {}
  local h = make_harness("snow_liandao")
  local ud_env = { engine = h.engine }
  local fix_env = { engine = h.engine }
  local sc_env = { engine = h.engine }
  local pp_env = { engine = h.engine }
  user_dict.init(ud_env)
  fix.init(fix_env)
  short_character.init(sc_env)
  postpone.init(pp_env)

  local function check_dri()
    local cands = {
      Candidate("phrase", 0, 2, "但", ""),
      Candidate("phrase", 0, 2, "电", ""),
      Candidate("phrase", 0, 2, "垫", ""),
    }
    return run_fix_and_short(h, fix_env, sc_env, "dr", "i", "", cands)
  end

  -- 初始：di 默认固顶「但」，因此 dri 中「但」让位，首选为「电」
  local r0 = check_dri()
  assert(r0[1].text == "电" and r0[2].text == "但", "初始 dri 应让位「但」，首选「电」")

  -- 在 di 第 25 项（超过 MAX_INDEX=18）选中「电」，按 Control+/ 独占替换
  h.context.input = "d"
  h.props.shape_input = "i"
  h.set_selected(Candidate("phrase", 0, 1, "电", ""), 25)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)
  assert(h.segment.selected_index == 0, "独占替换后高亮应回到首位")

  local di_after_swap = run_fix_and_short(h, fix_env, sc_env, "d", "i", "", {
    Candidate("phrase", 0, 1, "但", ""),
    Candidate("phrase", 0, 1, "电", ""),
  })
  assert(di_after_swap[1].text == "电" and di_after_swap[1].comment:find("📌", 1, true),
    "di 首位应变为「电 📌」")
  assert(not di_after_swap[2].comment:find("📌", 1, true), "「但」在 di 应已自动取消固顶")

  -- 立即检查标准补辅桶 dri：「但」恢复首位，「电」开始让位
  local r1 = check_dri()
  assert(r1[1].text == "但" and r1[2].text == "电", "替换后 dri 应立即恢复「但」首位并让位「电」")

  -- postpone.finalize 也必须同步感知新的声辅字「电」
  local pp_out = {}
  yield = function(c) pp_out[#pp_out + 1] = c end
  pp_env.known_candidates = { ["但"] = 2 }
  postpone.finalize(
    { Candidate("phrase", 0, 2, "但", "") },
    { Candidate("phrase", 0, 2, "电", "") },
    { Candidate("", 0, 2, "∅", ""), Candidate("", 0, 2, "∅", "") },
    "dri",
    pp_env
  )
  assert(pp_out[1].text == "但", "postpone 应同步将新声辅字「电」后置，保留「但」首位")

  -- 幂等恢复：在 di 上选中未固顶的「但」，按 Control+/ 固顶回默认首位
  h.context.input = "d"
  h.props.shape_input = "i"
  h.set_selected(Candidate("phrase", 0, 1, "但", ""), 2)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  local di_restored = run_fix_and_short(h, fix_env, sc_env, "d", "i", "", {
    Candidate("phrase", 0, 1, "但", ""),
    Candidate("phrase", 0, 1, "电", ""),
  })
  assert(di_restored[1].text == "但" and di_restored[1].comment:find("📌", 1, true),
    "di 应恢复默认「但 📌」")

  -- 再次检查 dri：恢复到与初始完全一致的状态
  local r2 = check_dri()
  assert(r2[1].text == "电" and r2[2].text == "但", "换回后 dri 应完全恢复初始「电|但」")

  -- 验证恢复默认后 LevelDB 中 di 的所有条目都已置为 DISABLE_INDEX（完全幂等）
  local da = mem_db:query("di" .. snow.separator)
  for _, v in da:iter() do
    local _, idx = snow.decode(snow.parse(v))
    assert(idx == snow.DISABLE_INDEX, "恢复默认后不应残留激活覆盖")
  end

  user_dict.fini(ud_env)
  fix.fini(fix_env)
  short_character.fini(sc_env)
  postpone.fini(pp_env)
end

-- ============================================================
-- 3. 声辅辅（3 码 SBB `dia`）独占替换与标准四码让位恢复幂等测试
-- ============================================================
do
  short_codes.reset_cache()
  mem_db.store = {}
  local h = make_harness("snow_liandao", { popping = true }, {
    ["translator/postpone_sbb_in_standard"] = true,
  })
  local ud_env = { engine = h.engine }
  local fix_env = { engine = h.engine }
  local sc_env = { engine = h.engine }
  local sbb_env = { engine = h.engine }
  local hint_env = { engine = h.engine }
  user_dict.init(ud_env)
  fix.init(fix_env)
  short_character.init(sc_env)
  sbb_candidates.init(sbb_env)
  hint.init(hint_env)

  -- 让 hint.func 的正则按真实模式工作（仅此块使用）
  local saved_regex = rime_api.regex_match
  rime_api.regex_match = function(text, pattern)
    if pattern == hint_env.shortcut_pattern then
      return text:match("^[bpmfdtnlgkhjqxzcsrywe][viuoa]?$") ~= nil
    elseif pattern == hint_env.phrase_pattern then
      return text:match("^[bpmfdtnlgkhjqxzcsrywe][bpmfdtnlgkhjqxzcsrywe][bpmfdtnlgkhjqxzcsrywe]+[viuoa]*$") ~= nil
    end
    return false
  end

  local function run_hint(code, shape, words)
    h.context.input = code
    h.segment.start = 0
    h.segment._end = #code
    h.props.shape_input = shape or ""
    h.props.shape_status = ""
    local out = {}
    local idx = 0
    yield = function(c) out[#out + 1] = c end
    hint.func({
      iter = function()
        return function()
          idx = idx + 1
          if words[idx] then return Candidate("phrase", 0, #code, words[idx], "") end
        end
      end,
    }, hint_env)
    return out
  end

  local function query_dia()
    h.context.input = "d"
    h.props.shape_input = "ia"
    h.props.shape_status = ""
    local raw = {}
    yield = function(c) raw[#raw + 1] = c end
    sbb_candidates.func("d", h.segment, sbb_env)
    return run_fix_and_short(h, fix_env, sc_env, "d", "ia", "", raw)
  end

  local function check_std(code, shape, words)
    local cands = {}
    for _, w in ipairs(words) do cands[#cands + 1] = Candidate("phrase", 0, #code, w, "") end
    return run_fix_and_short(h, fix_env, sc_env, code, shape, "", cands)
  end

  -- 初始：dia 默认「大幅」；开启 postpone_sbb_in_standard 后，dwfj / dwfji 让位「大幅」，dttj 保留「地图」
  local dia0 = query_dia()
  assert(dia0[1].text == "大幅" and dia0[1].comment:find("📌", 1, true), "初始 dia 首位应为「大幅 📌」")
  assert(#dia0 == 40, "dia 应展示全部 40 个二～四字词候选")
  assert(check_std("dwfj", "", { "大幅", "大斧" })[1].text == "大斧", "初始 dwfj 应让位「大幅」")
  assert(check_std("dwfj", "i", { "大幅", "大斧" })[1].text == "大斧", "初始 dwfji 补辅应让位「大幅」")
  assert(check_std("dttj", "", { "地图", "大图" })[1].text == "地图", "初始 dttj 应保留「地图」首位")
  assert(run_hint("dwfj", "", { "大幅" })[1].comment == "630: dia", "初始 dwfj 应标注「大幅」630 注释")
  assert(run_hint("dttj", "", { "地图" })[1].comment == "", "初始 dttj 不应标注「地图」630 注释")
  local di_hint0 = run_hint("d", "i", { "但" })
  local di_has_dafu0 = false
  for _, c in ipairs(di_hint0) do if c.text == "大幅" and c.comment == "dia" then di_has_dafu0 = true end end
  assert(di_has_dafu0, "初始 di 预览应包含「大幅 dia」")

  -- 选中 dia 候选中的「地图」按 Control+/ 独占替换
  local ditu_idx, ditu_cand
  for i, c in ipairs(dia0) do
    if c.text == "地图" then ditu_idx, ditu_cand = i, c; break end
  end
  assert(ditu_cand ~= nil)
  h.context.input = "d"
  h.props.shape_input = "ia"
  h.set_selected(ditu_cand, ditu_idx)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  local dia1 = query_dia()
  assert(dia1[1].text == "地图" and dia1[1].comment:find("📌", 1, true), "替换后 dia 首位应为「地图 📌」")
  assert(check_std("dwfj", "", { "大幅", "大斧" })[1].text == "大幅", "替换后 dwfj 应立即恢复「大幅」首位")
  assert(check_std("dwfj", "i", { "大幅", "大斧" })[1].text == "大幅", "替换后 dwfji 补辅应立即恢复「大幅」首位")
  assert(check_std("dttj", "", { "地图", "大图" })[1].text == "大图", "替换后 dttj 应立即让位「地图」")
  assert(check_std("dttj", "i", { "地图", "大图" })[1].text == "大图", "替换后 dttji 补辅应立即让位「地图」")
  assert(run_hint("dttj", "", { "地图" })[1].comment == "630: dia", "替换后 dttj 应立即标注新 630 词「地图」")
  assert(run_hint("dwfj", "", { "大幅" })[1].comment == "", "替换后 dwfj 应立即清除旧词「大幅」的 630 注释")
  local di_hint1 = run_hint("d", "i", { "但" })
  local di_has_ditu1 = false
  for _, c in ipairs(di_hint1) do
    assert(c.text ~= "大幅", "替换后 di 预览不应再显示旧词「大幅」")
    if c.text == "地图" and c.comment == "dia" then di_has_ditu1 = true end
  end
  assert(di_has_ditu1, "替换后 di 预览应同步更新为「地图 dia」")

  -- 幂等换回「大幅」
  local dafu_idx, dafu_cand
  for i, c in ipairs(dia1) do
    if c.text == "大幅" then dafu_idx, dafu_cand = i, c; break end
  end
  assert(dafu_cand ~= nil)
  h.context.input = "d"
  h.props.shape_input = "ia"
  h.set_selected(dafu_cand, dafu_idx)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  local dia2 = query_dia()
  assert(dia2[1].text == "大幅" and dia2[1].comment:find("📌", 1, true), "换回后 dia 首位恢复「大幅 📌」")
  assert(check_std("dwfj", "", { "大幅", "大斧" })[1].text == "大斧", "换回后 dwfj 重新让位「大幅」")
  assert(check_std("dttj", "", { "地图", "大图" })[1].text == "地图", "换回后 dttj 恢复「地图」首位")
  assert(run_hint("dwfj", "", { "大幅" })[1].comment == "630: dia", "换回后 dwfj 应恢复「大幅」630 注释")
  assert(run_hint("dttj", "", { "地图" })[1].comment == "", "换回后 dttj 应清除「地图」630 注释")

  -- 默认关闭 postpone_sbb_in_standard 时，标准四码保持不让位契约
  sc_env.postpone_sbb_in_standard = false
  assert(check_std("dwfj", "", { "大幅", "大斧" })[1].text == "大幅", "默认配置下标准四码保持不让位")

  -- ============================================================
  -- 4. 21×21 声辅（2 码 di）↔ 声辅辅（3 码 dia）双向自动释放＋2 码升格二字词闭环
  -- ============================================================
  -- 4A. 在 2 码 di 选中第一页预览里的 3 码 SBB 词「大幅」→ di 固顶「大幅」，dia 自动释放并自然补位
  h.context.input = "d"
  h.props.shape_input = "i"
  h.set_selected(Candidate("hint", 0, 1, "大幅", "dia"), 6)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  local di_promoted = run_fix_and_short(h, fix_env, sc_env, "d", "i", "", {
    Candidate("phrase", 0, 1, "但", ""),
    Candidate("phrase", 0, 1, "大幅", ""),
  })
  assert(di_promoted[1].text == "大幅" and di_promoted[1].comment:find("📌", 1, true), "di 应固顶升格词「大幅 📌」")
  -- 被抢走的 dia 已自动释放（无 📌），且「大幅」在 dia 自动让位，自然浮出下一位高频二字词
  local dia_released = run_fix_and_short(h, fix_env, sc_env, "d", "ia", "", {
    Candidate("sbb_word", 0, 1, "大幅", ""),
    Candidate("sbb_word", 0, 1, "当中", ""),
    Candidate("sbb_word", 0, 1, "地图", ""),
  })
  assert(dia_released[1].text == "当中" and not dia_released[1].comment:find("📌", 1, true),
    "dia 被释放后「大幅」应让位并自然顶出次高词「当中」（无 📌）")
  assert(run_hint("dwfj", "", { "大幅" })[1].comment == "630: di", "升格到 2 码后 dwfj 630 注释应同步变为 dI")

  -- 4B. 双向释放：在 3 码 dia 上选回「大幅」→ dia 恢复默认「大幅 📌」，2 码 di 自动释放
  h.context.input = "d"
  h.props.shape_input = "ia"
  h.set_selected(Candidate("sbb_word", 0, 1, "大幅", ""), 2)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)

  local dia_back = query_dia()
  assert(dia_back[1].text == "大幅" and dia_back[1].comment:find("📌", 1, true), "dia 应恢复默认「大幅 📌」")
  local di_released = run_fix_and_short(h, fix_env, sc_env, "d", "i", "", {
    Candidate("phrase", 0, 1, "打", ""),
    Candidate("phrase", 0, 1, "但", ""),
  })
  assert(di_released[1].text == "打" and not di_released[1].comment:find("📌", 1, true),
    "反向放回 dia 后，di 应自动释放为自然单字（无 📌）")
  assert(run_hint("dwfj", "", { "大幅" })[1].comment == "630: dia", "放回 dia 后 dwfj 630 注释应恢复 dia")

  -- 4C. 边界保护：在 di 固顶一简字「都」绝不得释放一简槽 d
  h.context.input = "d"
  h.props.shape_input = "i"
  h.set_selected(Candidate("phrase", 0, 1, "都", ""), 3)
  assert(user_dict.func(KeyEvent("Control+slash"), ud_env) == snow.kAccepted)
  assert(short_codes.resolve(ud_env).short_codes["都"] ~= nil)
  local d_one = run_fix_and_short(h, fix_env, sc_env, "d", "", "", {
    Candidate("phrase", 0, 1, "都", ""),
    Candidate("phrase", 0, 1, "大", ""),
  })
  assert(d_one[1].text == "都" and d_one[1].comment:find("📌", 1, true), "双向释放绝不得拆掉一简槽 d")

  rime_api.regex_match = saved_regex
  user_dict.fini(ud_env)
  fix.fini(fix_env)
  short_character.fini(sc_env)
  sbb_candidates.fini(sbb_env)
  hint.fini(hint_env)
end


-- 使用生产槽位，模拟翻页后的选择。经典两套没有默认 SSB。
for _, row in ipairs({
  { "snow_jiandao", "be" }, { "snow_sanpin", "be" },
  { "snow_landao", "bd", "bda" }, { "snow_lanpin", "bd", "bda" },
  { "snow_liandao", "fg", "fga" }, { "snow_liudao", "b/", "/ba" },
  { "snow_zhudao", "/b", "/ba" }, { "snow_zhupin", "/b", "/ba" },
}) do
  local id, ss, ssb = table.unpack(row)
  short_codes.reset_cache()
  mem_db = make_mem_db()
  local h = make_harness(id)
  local u, f, t = { engine = h.engine }, { engine = h.engine }, { engine = h.engine }
  user_dict.init(u)
  fix.init(f)
  short_character.init(t)
  local function pin(code, word, kind)
    local input = id:match("pin$") and code or code:sub(1, kind == "sbb_word" and 1 or 2)
    h.context.input = input
    h.segment._end = #input
    h.props.shape_input = code:sub(#input + 1)
    h.props.shape_status = kind == "sbb_word" and "" or "initial_pair"
    local cand = Candidate(kind, 0, #input, word, "")
    h.set_selected(cand, 25)
    assert(user_dict.func(KeyEvent("Control+slash"), u) == snow.kAccepted)
    assert(h.segment.selected_index == 0)
    local menu = run_fix_and_short(h, f, t, input, h.props.shape_input, h.props.shape_status,
        { Candidate(kind, 0, #input, "旧词", ""), cand })
    assert(menu[1].text == word, id .. code)
    return short_codes.resolve(u)
  end
  local base = short_codes.resolve(u)
  local old = assert(base.pair_by_code[ss])
  assert(not short_codes.is_pair_slot(u, "bb", Candidate("phrase", 0, 2, "宾", "")))
  assert(not short_codes.is_pair_slot(u, "bb", Candidate("phrase", 0, 2, "其他", "")))
  assert(not short_codes.is_pair_slot(u, "bbai", Candidate("initial_pair", 0, 2, "其他", "")))
  local state = pin(ss, "例词", "initial_pair")
  assert(state.pair_by_code[ss] == "例词" and state.removed_default_sbb[old])
  assert(not state.reverse_630["例词"] and not state.hint_by_code[ss])
  if ssb then
    assert(t.shortcut_owners.words["例词"] == ss and not t.shortcut_owners.words[old])
    assert(state.pair_by_code[ssb] == base.pair_by_code[ssb])
    state = pin(ssb, "例词", "initial_pair")
    assert(not state.pair_by_code[ss] and state.pair_by_code[ssb] == "例词")
    assert(t.shortcut_owners.words["例词"] == ssb and not t.shortcut_owners.codes[ss])
  end
  state = pin("baa", "例词", "sbb_word")
  assert(not state.pair_by_code[ssb or ss] and state.reverse_630["例词"] == "baa")
  state = pin(ss, "例词", "initial_pair")
  assert(not state.sbb_by_code.baa and not state.reverse_630["例词"])
  state = pin(ss, old, "initial_pair")
  assert(state.pair_by_code[ss] == old and not state.pair_overrides[ss])
  assert(not state.short_codes["例词"])
  if ssb then assert(t.shortcut_owners.words[old] == ss) end
  short_character.fini(t)
  fix.fini(f)
  user_dict.fini(u)
end

-- 经典声声辅从空桶动态生成，首辅保存在 shape_input，三拼也一样。
for _, row in ipairs({ { "snow_jiandao", "o" }, { "snow_sanpin", "u" } }) do
  short_codes.reset_cache()
  mem_db = make_mem_db()
  local h = make_harness(row[1])
  local u, f, t = { engine = h.engine }, { engine = h.engine }, { engine = h.engine }
  user_dict.init(u)
  fix.init(f)
  short_character.init(t)
  local code = "yx" .. row[2]
  assert(not u.dict[code] and short_codes.resolve(u).pair_by_code.yx == "一些")
  h.context.input = "yx"
  h.segment._end = 2
  h.props.shape_input = row[2]
  h.props.shape_status = "initial_pair"
  local alt = Candidate("initial_pair", 0, 2, "也许", "")
  h.set_selected(alt, 25)
  assert(user_dict.func(KeyEvent("Control+slash"), u) == snow.kAccepted)
  local menu = run_fix_and_short(h, f, t, "yx", row[2], "initial_pair",
      { Candidate("initial_pair", 0, 2, "原词", ""), alt })
  assert(menu[1].text == "也许" and short_codes.resolve(u).pair_by_code[code] == "也许")
  assert(short_codes.resolve(u).pair_by_code.yx == "一些")
  h.set_selected(menu[1], 1)
  assert(user_dict.func(KeyEvent("Control+backslash"), u) == snow.kAccepted)
  assert(not short_codes.resolve(u).pair_by_code[code])
  short_character.fini(t)
  fix.fini(f)
  user_dict.fini(u)
end

print("sbb-dynamic-pin.test.lua: SB/SBB/SS/SSB passed")
