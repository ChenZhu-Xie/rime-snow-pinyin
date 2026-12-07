# 十个冰雪方案（除一拼）＋声笔小鹤＋小鹤音形（清风版）；各阶段串行、自动复用缓存。
benchmark-5500 *args:
    bun scripts/run-5500-benchmark.ts {{args}}

# 直接读取已验证的报告生成紫色全按键图；--check 校验图与文档。
benchmark-heatmaps *args:
    bun scripts/generate-5500-keyboard-heatmaps.ts {{args}}

# 冷存地址查询与清单核验；只读，--full 重读文件哈希。
cold-storage *args:
    bun scripts/cold-storage.ts {{args}}

# 五套 21×21 声笔字、去重简词及字表；--check 只校验。
shengbi *args:
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/generate-shengbi-doc.ts {{args}}

# 21×26 非标准二字词首选统一分配；--check 验证全部产物。
connector-shortcuts *args:
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/generate-shortcut-owners.ts {{args}}
    bun scripts/generate-shenyun-hints.ts {{args}}

# 八套双拼固顶先筛通用字词，再按本地编码补位并同步派生产物。
general-fixed *args:
    bun scripts/generate-neutral-readings.ts {{args}}
    bun scripts/generate-append-shi.ts {{args}}
    bun scripts/generate-connectors.ts {{args}}
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/生成三拼简词.ts {{args}}
    bun scripts/generate-shortcut-owners.ts {{args}}
    bun scripts/generate-shenyun-hints.ts {{args}}
    bun scripts/generate-shengbi-doc.ts {{args}}
    bun scripts/audit-fixed-vocabulary.ts {{args}}

# 冻结 CKT 6.1 v6 的扩样审计；依赖已有模板、评分输入与隔离源副本，不改评分器。
ckt61-audit-catalog:
    bun scripts/experiments/audit-ckt61-expanded.ts --catalog

# 每方案串行准备、查名次及短路径，再确认完整上屏，避免叠加 DLL 工作集。
ckt61-audit-expanded id:
    bun scripts/experiments/audit-ckt61-expanded.ts {{id}} --prepare
    bun scripts/experiments/audit-ckt61-expanded.ts {{id}} --single
    bun scripts/experiments/audit-ckt61-expanded.ts {{id}} --word
    bun scripts/experiments/audit-ckt61-commit-check.ts {{id}}

ckt61-audit-report:
    bun scripts/experiments/report-ckt61-expanded.ts
