# 从生产词典生成运行时索引；这些索引只随 send 安装包分发，main 保留原有快照。
runtime:
    bun scripts/prepare-runtime-assets.ts

# 三前端共用目录；显式输出位置，避免写入本机 iCloud。
skins output="output/skins-review":
    bun scripts/generate-skins.ts {{output}} --backend all

# 鸿蒙指定键名、RGB/ARGB 与图片背景的独立真机探针。
chaoyue-color-probe output="output/chaoyue-color-probe":
    bun scripts/generate-chaoyue-color-probe.ts {{output}}

# 十一套桌面方案分组快捷键表；--check 校验生成一致性。
desktop-shortcuts *args:
    bun scripts/generate-desktop-shortcuts.ts {{args}}

# 默认写入忽略的 output/release-packages；试包时可指定其他目录。
package *args:
    bun scripts/package-release.ts {{args}}

# 编译并验证 Rust/Wasm 求解器，缺少工具链时明确报错。
benchmark-core:
    bun scripts/lib/bench-core.ts --rust

# 编译本机 Rust 动态库，供原生后端对照。
benchmark-native:
    bun scripts/lib/bench-core.ts --native

# 跨平台离线赛文评测，默认启动本地网页。
text-bench *args:
    bun scripts/text-bench.ts {{args}}

# 当前生产方案：真实后继边界、段尾确认与独立回放；按输入摘要自动恢复。
benchmark-5500 *args:
    bun scripts/run-5500-benchmark.ts {{args}}

# 当前生产方案单字：先对照验证，再采集当前生产配置。
benchmark-single *args:
    bun scripts/run-single-benchmark.ts {{args}}

# 当前生产规则：含标点5500字、真实后继边界、分方案恢复与独立回放。
benchmark-current-5500 *args:
    pwsh -NoProfile -File scripts/experiments/run-current-5500.ps1 {{args}}

# 直接读取已验证的报告生成紫色全按键图；--check 校验图与文档。
benchmark-heatmaps *args:
    bun scripts/generate-5500-keyboard-heatmaps.ts {{args}}

# 只接收已完成逐行回放的方案。例如 just import-heatmaps output/five-5500-frozen 6c43d611 liudao chandao liandao
import-heatmaps batch revision +schemes:
    bun scripts/import-readme-heatmaps.ts "{{batch}}" "{{revision}}" {{schemes}}
    bun scripts/generate-5500-keyboard-heatmaps.ts --readme-only
    bun scripts/generate-5500-keyboard-heatmaps.ts --readme-only --check

# 五套 21×21 单字 [ 静态连接的读音、形辅与系统词索引。
brackets *args:
    bun scripts/generate-brackets.ts {{args}}

# 当前字桶复筛：显式传入冻结语料，不在本机运行 Rime。
connector-review-prepare *args:
    bun scripts/experiments/prepare-connector-review.ts {{args}}

connector-review-check-model *args:
    bun scripts/experiments/check-connector-review-model.ts {{args}}

connector-review-analyze *args:
    bun scripts/experiments/analyze-connector-review.ts {{args}}

connector-review-report *args:
    bun scripts/experiments/summarize-connector-review.ts {{args}}

# 冷存地址查询与清单核验；只读，--full 重读文件哈希。
cold-storage *args:
    bun scripts/cold-storage.ts {{args}}

# 五套 21×21 声笔字、去重简词及字表；--check 只校验。
shengbi *args:
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/generate-brackets.ts {{args}}
    bun scripts/generate-liandao-shortcut-owners.ts {{args}}
    bun scripts/generate-shengbi-doc.ts {{args}}
    bun scripts/generate-easy-shortcuts.ts {{args}}
    bun scripts/更新神韵README.ts --shortcuts-only {{args}}

# 冰雪莲道带调布局及依赖产物；定向固顶不写其他方案。
liandao *args:
    bun scripts/generate-liandao-mapping.ts {{args}}
    bun scripts/generate-jiandao-toned.ts {{args}}
    bun scripts/align-fixed-with-sipin.ts --schema=snow_liandao {{args}}
    bun scripts/generate-brackets.ts --schema=snow_liandao {{args}}
    bun scripts/generate-liandao-shortcut-owners.ts {{args}}
    bun scripts/generate-append-shi.ts --schema=snow_liandao {{args}}
    bun scripts/generate-easy-shortcuts.ts {{args}}
    bun scripts/generate-shengbi-doc.ts {{args}}
    bun scripts/generate-keymaps.ts {{args}}
    bun scripts/generate-liandao-daily-heatmap.ts {{args}}
    bun scripts/update-liandao-docs.ts {{args}}
    bun scripts/audit-fixed-vocabulary.ts {{args}}

# 21×26 非标准二字词首选统一分配；--check 验证全部产物。
connector-shortcuts *args:
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/generate-brackets.ts {{args}}
    bun scripts/generate-shortcut-owners.ts {{args}}
    bun scripts/generate-liandao-shortcut-owners.ts {{args}}
    bun scripts/generate-easy-shortcuts.ts {{args}}
    bun scripts/generate-shenyun-hints.ts {{args}}

# 检查所有连接入口保留、首选同层及 SS／SSB 避重；可用 --report=output/connector-allocation.json。
audit-connectors *args:
    bun scripts/audit-connector-allocation.ts {{args}}

# 仅441个短连接：默认离线提案，--apply 写配置，--check 复算质量与减字结果。
short-connector-plan *args:
    bun scripts/optimize-short-connectors.ts {{args}}

# 离线实验：同键 fallback 字和 441 个单声母连接入口；只写研究输出，不运行 Rime。
study-connector-fallbacks output="output/connector-fallback-study":
    bun scripts/experiments/study-connector-fallbacks.ts "{{output}}"

# 修正版每键一字：排除 [ 首选，先分好词再补缺；保留旧实验目录，不覆盖结果。
study-connector-one-fallback output="output/connector-one-fallback-bracket-excluded":
    bun scripts/experiments/study-connector-one-fallback.ts "{{output}}"

# 在一字版上继续增加同键字，目标三方案各 441；只写研究输出。
study-connector-fill-441 output="output/connector-fill-441":
    bun scripts/experiments/study-connector-one-fallback.ts "{{output}}" --fill-441

# 保持 441 满覆盖和逐键字数，优化可构成的整批二字词。
study-connector-wordsets output="output/connector-wordset-optimized":
    bun scripts/experiments/study-connector-one-fallback.ts "{{output}}" --fill-441 --optimize-wordsets

# 声辅辅（SBB）候选审阅与避重码提醒（只读）；支持 --schema=snow_liandao --code=dia --limit=25。
audit-sbb *args:
    bun scripts/audit-sbb-candidates.ts {{args}}

# 八套双拼固顶先筛通用字词，再按本地编码补位并同步派生产物。
general-fixed *args:
    bun scripts/generate-neutral-readings.ts {{args}}
    bun scripts/generate-append-shi.ts {{args}}
    bun scripts/generate-connectors.ts {{args}}
    bun scripts/align-fixed-with-sipin.ts {{args}}
    bun scripts/生成三拼简词.ts {{args}}
    bun scripts/generate-brackets.ts {{args}}
    bun scripts/generate-shortcut-owners.ts {{args}}
    bun scripts/generate-liandao-shortcut-owners.ts {{args}}
    bun scripts/generate-easy-shortcuts.ts {{args}}
    bun scripts/generate-shenyun-hints.ts {{args}}
    bun scripts/generate-shengbi-doc.ts {{args}}
    bun scripts/audit-fixed-vocabulary.ts {{args}}
    bun scripts/更新神韵README.ts --shortcuts-only {{args}}

# 独立鼻音与 ê 的音节入口、短码及布局相关产物；--check 只核对。
marginal-syllables *args:
    bun scripts/generate-layout-algebra.ts {{args}}
    bun scripts/generate-jiandao-toned.ts {{args}}
    bun scripts/generate-huandao.ts {{args}}
    bun scripts/generate-chandao.ts {{args}}
    bun scripts/generate-liandao-mapping.ts {{args}}
    bun scripts/generate-liudao-mapping.ts {{args}}
    bun scripts/generate-liudao-algebra.ts {{args}}
    bun scripts/生成神韵映射.ts {{args}}
    bun scripts/generate-letter-buckets.ts {{args}}
    bun scripts/generate-letter-buckets.ts --huandao {{args}}
    bun scripts/generate-letter-buckets.ts --chandao {{args}}
    just general-fixed {{args}}
    bun scripts/generate-shenyun-letters.ts {{args}}
    bun scripts/generate-radical-codes.ts {{args}}
    bun scripts/generate-sbb-candidates.ts {{args}}
    bun scripts/generate-keymaps.ts {{args}}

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

# CKT 6.1 v7 修正模型的同样本及独立补样审计；各阶段串行。
ckt61-v7-namespace:
    bun scripts/experiments/export-ckt61-v7-namespace.ts

ckt61-v7-audit id:
    bun scripts/experiments/prepare-ckt61-v7.ts {{id}}
    bun scripts/experiments/audit-ckt61-v7.ts {{id}} --prepare
    bun scripts/experiments/audit-ckt61-v7.ts {{id}} --single
    bun scripts/experiments/audit-ckt61-v7.ts {{id}} --word
    bun scripts/experiments/verify-ckt61-v7.ts {{id}}

ckt61-v7-score:
    bun scripts/experiments/score-ckt61-progressive.ts --prepared

ckt61-v7-report:
    bun scripts/experiments/report-ckt61-v7.ts

# 只读导出 benchmark 的 94bde17；使用独立 Rust 目录，保留冻结 v7 程序。
# 前置：现有 v7 输入及原生审计源副本；Python 需要 NumPy。各阶段串行。
ckt61-samecol-prepare:
    cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target-samecol-v7
    bun scripts/experiments/ckt61-samecol-export.ts
    python scripts/experiments/ckt61-samecol-compile.py
    python scripts/experiments/ckt61-samecol-neighbors.py

# 19 个旧代表，加两个声母分配下的 96 个单根移动；有限比较，不启动退火。
ckt61-samecol-score:
    bun scripts/experiments/verify-ckt61-samecol.ts
    bun scripts/experiments/ckt61-samecol-score.ts
    bun scripts/experiments/ckt61-samecol-score.ts neighbors
    python scripts/experiments/ckt61-samecol-neighbors.py --finalists
    bun scripts/experiments/ckt61-samecol-legacy.ts finalists

ckt61-samecol-audit id="s8_direct_kC_sP__er_to_0":
    bun scripts/experiments/ckt61-samecol-audit.ts {{id}} --prepare
    bun scripts/experiments/ckt61-samecol-audit.ts {{id}}

ckt61-samecol-report:
    python scripts/experiments/ckt61-samecol-report.py

# 统一倍增加辅、选重、扫描、翻页费，候选及经典参考均全量重算。
ckt61-samecol-multipliers:
    bun scripts/experiments/verify-ckt61-cost-multipliers.ts

# 只移 er 布局：144 种标准辅序，每次重建桶与选路；再做 4096 点费用网格。
ckt61-word-policies:
    cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target-policy-v7
    python scripts/experiments/ckt61-samecol-compile.py --policy-ready
    bun scripts/experiments/score-ckt61-word-policies.ts
    python scripts/experiments/report-ckt61-word-policies.py

ckt61-word-policy-audit policy="21/12/42":
    bun scripts/experiments/ckt61-samecol-audit.ts s8_qaz7_m15_rp34__er_to_0 --word-policy {{policy}} --prepare
    bun scripts/experiments/ckt61-samecol-audit.ts s8_qaz7_m15_rp34__er_to_0 --word-policy {{policy}}

# 只读 b060967 全部 66 个带调 21×21 布局，固定辅序 21/231/14；不退火。
ckt61-samecol-2121-prepare:
    cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target-samecol-v7
    bun scripts/experiments/ckt61-samecol-export.ts --2121
    python scripts/experiments/ckt61-samecol-compile.py --2121

ckt61-samecol-2121-score:
    bun scripts/experiments/ckt61-samecol-score.ts --2121
    python scripts/experiments/report-ckt61-samecol-2121.py

ckt61-samecol-2121-multipliers:
    bun scripts/experiments/verify-ckt61-cost-multipliers.ts --2121

ckt61-samecol-2121-audit id="wsz4_m15_bp_9188":
    bun scripts/experiments/ckt61-samecol-audit.ts {{id}} --2121 --prepare
    bun scripts/experiments/ckt61-samecol-audit.ts {{id}} --2121

ckt61-samecol-2121-report:
    python scripts/experiments/report-ckt61-samecol-2121.py

# 固定 wsx4_m15_bp_9175；三字三辅的 144 组合及六费用 4096 点网格。
ckt61-word-policies-2121:
    cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target-policy-2121-v7
    python scripts/experiments/ckt61-samecol-compile.py --2121 --policy-ready
    bun scripts/experiments/score-ckt61-word-policies.ts --2121
    python scripts/experiments/report-ckt61-word-policies.py --2121

ckt61-word-policy-2121-audit policy="21/231/42":
    bun scripts/experiments/ckt61-samecol-audit.ts wsx4_m15_bp_9175 --2121 --word-policy {{policy}} --prepare
    bun scripts/experiments/ckt61-samecol-audit.ts wsx4_m15_bp_9175 --2121 --word-policy {{policy}}

ckt61-word-policy-2121-replay policy="21/231/42":
    bun scripts/experiments/verify-ckt61-cost-multipliers.ts --2121 --word-policy {{policy}}

# 二字词同频合流修正；保留原 v7 二进制和全部旧报告，重计算串行。
ckt61-pair-merge-prepare:
    cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target-pair-merge-v7
    bun scripts/experiments/audit-ckt61-pair-merge.ts --prepare
    bun scripts/experiments/audit-ckt61-pair-merge.ts --score

ckt61-pair-merge-native:
    bun scripts/experiments/audit-ckt61-pair-merge.ts oc21-shape oc21-tone liandao classic-shape classic-tone rc26-shape rc26-tone huandao --native
    bun scripts/experiments/audit-ckt61-pair-merge.ts --report

ckt61-pair-merge-research:
    $env:CKT61_PAIR_MERGE='1'; bun scripts/experiments/ckt61-samecol-score.ts
    $env:CKT61_PAIR_MERGE='1'; bun scripts/experiments/ckt61-samecol-score.ts neighbors
    $env:CKT61_PAIR_MERGE='1'; bun scripts/experiments/ckt61-samecol-score.ts --2121
    $env:CKT61_PAIR_MERGE='1'; bun scripts/experiments/score-ckt61-word-policies.ts --2121
    $env:CKT61_PAIR_MERGE='1'; python scripts/experiments/report-ckt61-word-policies.py --2121
    $env:CKT61_PAIR_MERGE='1'; bun scripts/experiments/score-ckt61-word-policies.ts
    $env:CKT61_PAIR_MERGE='1'; python scripts/experiments/report-ckt61-word-policies.py

# 冰雪柳道 23×23 带调布局与独立简码，分号／斜线参与音码。
liudao *args:
    bun scripts/generate-liudao-mapping.ts {{args}}
    bun scripts/generate-liudao-algebra.ts {{args}}
    bun scripts/align-fixed-with-sipin.ts --schema=snow_liudao {{args}}
    bun scripts/generate-brackets.ts --schema=snow_liudao {{args}}
    bun scripts/align-fixed-with-sipin.ts --schema=snow_liudao {{args}}
    bun scripts/generate-liandao-shortcut-owners.ts {{args}}
    bun scripts/generate-sbb-candidates.ts --schema=snow_liudao {{args}}
    bun scripts/generate-append-shi.ts --schema=snow_liudao {{args}}
    bun scripts/generate-keymaps.ts --schema=snow_liudao {{args}}
