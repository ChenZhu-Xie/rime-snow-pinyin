package.path = "./lua/?.lua;" .. package.path
local cache = require("snow.bounded_cache")(2)
cache.a = false
cache.b = "乙"
assert(cache.a == false)
cache.b = "丙"
cache.c = true
assert(cache.a == nil and cache.b == "丙" and cache.c)
for i = 1, 10000 do cache[tostring(i)] = i end
local n = 0
for _ in pairs(cache) do n = n + 1 end
assert(n == 2 and cache["9999"] == 9999 and cache["10000"] == 10000)
