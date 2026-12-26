-- 只补充番外方案使用的大陆笔顺，原五套仍按原词典筛选。
local base = require "snow.bihua"
local filter = {
  load_strokes = base.load_strokes, release_strokes = base.release_strokes,
  tags_match = base.tags_match, fini = base.fini,
}
local strokes = { ["尖"] = "234134", ["尘"] = "234121", ["尜"] = "234134234" }

function filter.init(env)
  base.init(env)
  if env.engine.schema.config:get_string("stroke/prism") == "snow_lanpin_bihua" then
    env.stroke_mapping = { i = "1", v = "2", u = "3", a = "4", o = "5" }
  end
end

function filter.codes(text, env)
  local extra = strokes[text]
  if extra and env.shape_sources.G then return { extra }, true end
  return base.codes(text, env)
end

---@param translation Translation
---@param env BihuaFilterEnv
function filter.func(translation, env)
  local input = env.engine.context.input
  for candidate in translation:iter() do
    local genuine = candidate:get_genuine()
    local phrase = genuine:to_phrase()
    -- 冰雪清韵的拼音、笔画共用段标签，按词典语言名识别，不能筛掉拼音候选。
    if not phrase or phrase.lang_name ~= "snow_bihua" then
      yield(candidate)
      goto continue
    end
    -- affix_segmentor 已经去掉前后缀；首笔丿也使用 u，不能再按前缀剥掉一次。
    local code = input:sub(genuine.start + 1, genuine._end):gsub("[ ']+$", ""):gsub(".", env.stroke_mapping)
    local codes = filter.codes(candidate.text, env)
    for _, strokes in ipairs(codes) do
      if strokes:sub(1, #code) == code then
        -- 原生翻译器已按汉字去重，补全提示可能来自被禁用的另一条笔顺。
        local remaining = strokes:sub(#code + 1)
        candidate.comment = env.comment_format:apply(remaining ~= "" and "~" .. remaining or "", true)
        yield(candidate)
        break
      end
    end
    ::continue::
  end
end

return filter
