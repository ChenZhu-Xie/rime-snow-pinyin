# 经典声韵布局快照

冰雪键道和冰雪三拼共用提交 `3658e22` 的 [冰雪三拼拼写规则](schemas/snow_sanpin.schema.yaml)。[编码生成器](../../../lib/benchmark-schemes.ts) 从中读取 `sanpin_algebra`，5500 字评测也将该文件计入输入摘要。`manifest.json` 记录原始提交、迁移提交、Git 对象及按 LF 换行计算的 SHA-256。

当前方案使用仓库根目录的配置和固顶表，运行时 Lua 位于 `lua/snow/`。需要核对迁移前的固顶、Lua 或冰雪键道配置时，请查阅 [完整经典快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/a248933547e07dd3340a9709bd72e4bf850f95ef/scripts/data/legacy-schemes/3658e22)。
