-- ; / 的 Shift 物理键为 : ?；原生 ? 已用于 SBS 通配，/ 的大写代理独立用 |。
local keys = {}
function keys.upper(input)
  return (input:upper():gsub(";", ":"):gsub("/", "|"))
end
function keys.lower(input)
  return (input:lower():gsub(":", ";"):gsub("[?|]", "/"))
end
return keys
