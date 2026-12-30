package.path = "./lua/?.lua;" .. package.path
local completion = require "snow.shape_completion"
for code, expected in pairs({ a = "aa", o = "oo", ua = "uaa", oi = "oii", ova = "ovaa", vvii = "vvii", [""] = "" }) do
  assert(completion.single(code) == expected, code)
end
print("单字短部件重复末码，空码和完整四辅保持原样")

local entries = { "𬀩 weoivv 2314", "嵇 jfuvvu 2134", "闱 wyoivv 1324", "奄 ynvuia 1432", "厣 ynvuia 2143",
  "黡 ynvuia 1243", "错 ynvuia 1111", "𬬮 ;hiouv 2134", "例 /;iouv 1243" }
local swaps = completion.swaps({ get_list = function(_, key)
  assert(key == "single_shape_swaps")
  return { size = #entries, get_value_at = function(_, i)
    return { get_string = function() return entries[i + 1] end }
  end }
end })
assert(swaps["嵇jfuvvu"] == "vuvu" and swaps["闱wyoivv"] == "oviv")
assert(swaps["奄ynvuia"] == "vaiu" and swaps["厣ynvuia"] == "uvai" and swaps["黡ynvuia"] == "vuai")
assert(swaps["𬬮;hiouv"] == "oiuv" and swaps["例/;iouv"] == "iovu")
assert(swaps["𬀩weoivv"] == "ivov")
assert(not swaps["错ynvuia"] and not swaps["嵇xfuvvu"])
assert(not completion.swaps({ get_list = function() return nil end }))
