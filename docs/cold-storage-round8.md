# 第八批：历史实验精简归档、既有备份去重与本地工作树清理

本轮从 `main` 的 `28476b688fbd6f7833baa3e5ca9bb8d451029c4f` 开始，按用户明确确认的三项边界执行空间整理与冷存：第一，完整保留当前在研资料（2026-12-09 当日审计、今日脚本引用的四组旧基线、多领域与长语料输入、通用 Rime 缓存、实时小狼毫目录及上游对照库）在热盘不动；第二，对第六／七批已写入冷盘且热盘未再改动的八项既有备份执行双向逐文件 SHA-256 核验后移除热盘重复副本；第三，先对五个干净的本地工作树打包主库与子模块 Git bundle、归档有用诊断产物并移除检出，再精简主仓库 `output/` 历史实验内可重生成的巨型中间文件与构建缓存，将其余报告、摘要、脚本与核心数据归档至冷盘并在逐文件核验后移出热盘。

本批次 ID 为 `20261209T095108Z-28476b6-5ccf88`（UTC 时间），本地清单位于 `output/cold-storage/20261209T095108Z-28476b6-5ccf88/`，冷盘目录位于 `N:\snow_pinyin\rime-snow-pinyin\20261209T095108Z-28476b6-5ccf88`，双方 `index.json` 摘要均为 `bc054607cd1649d14911cdfed665d75c53fff421dc5df11ec3f5a1502cc0ee5b`。全批归档 199 项（5,474 个文件，4,022,941,407 字节，约 3,836.58 MiB），双向核验并清理 8 项既有备份的热盘重复副本（637 个文件，1,115,222,008 字节，约 1,063.56 MiB），精简可重生成中间文件与构建缓存 3,002 个文件（10,669,186,893 字节，约 10,174.93 MiB，另含工作树副本与 `scripts/node_modules`），保存并验证 4 份无前置 Git bundle（353,404,818 字节，约 337.03 MiB），并清理 4 个空目录。冷热位置仅由地址映射关联，不建立任何目录联接或符号链接。

## 热盘受保护范围（原样未动）

- 2026-12-09 在研与当日审计：`output/six-scheme-shortcut-review-20261209/`、`output/six-scheme-shengbi-generation-check.log`、`output/readme-lan-update/`、`output/landao-10aaf1-audit/`、`output/oracle-comparison/`、`output/character-current-8105/`、`output/current-shortcut-*`、`output/current-bracket-*`。
- 今日审计脚本引用的参考基线：`output/ckt61-prediction-audit/`、`output/single-bench-static/`、`output/character-8105/`、`output/single-repair-v4/`。
- 多领域与长语料输入及缓存：`output/ckt-v6-multidomain-v1/`、`output/multidomain-v1/`、`output/corpus-benchmark-current/`、`output/append-generalization/`。
- 运行环境与基础缓存：`build/`、全部 `*.userdb`、`output/cold-storage/`、`output/benchmark-rime-cache/`、`output/benchmark-flypy-cache/`、`output/benchmark-sbxh-reverse-cache/`、`schema-id-migration-backup/`、`tools/keymap-helper/target/`，以及独立上游对照库 `D:\C2D\Documents\rime-snow-pinyin_upstream`。

## 第六／七批既有备份热盘去重

以下八项在第六批（`20261127T201322Z-1383691-bc1ccb`）或第七批（`20261127T202610Z-947a840-a9104d`）已有独立冷盘副本。本轮逐项对比热盘文件集合、冷盘文件集合与既有清单的每一个文件长度及 SHA-256，全部通过后移除热盘副本，不向冷盘重复写入，并在总索引的 `deduplicated` 中精确指向既有冷盘地址。原有第六／七批冻结清单保持不变；`schema-id-migration-backup/` 仍保留在热盘。

| 原热盘地址 | 既有冷盘保留地址 | 文件数 | 字节数 |
| --- | --- | --- | --- |
| `output/character-full-current` | `20261127T201322Z-1383691-bc1ccb/backups/output/character-full-current` | 135 | 155,055,036 |
| `output/character-full-local` | `20261127T201322Z-1383691-bc1ccb/backups/output/character-full-local` | 145 | 183,148,360 |
| `output/qingyun-130` | `20261127T201322Z-1383691-bc1ccb/backups/output/qingyun-130` | 72 | 233,873,550 |
| `output/qingyun-character-full` | `20261127T201322Z-1383691-bc1ccb/backups/output/qingyun-character-full` | 48 | 113,387,610 |
| `output/filter-disabled-recheck` | `20261127T201322Z-1383691-bc1ccb/backups/output/filter-disabled-recheck` | 56 | 178,137,690 |
| `output/four-character-compare` | `20261127T201322Z-1383691-bc1ccb/backups/output/four-character-compare` | 144 | 186,379,293 |
| `output/userdb-reset-20261109-004923` | `20261127T202610Z-947a840-a9104d/backups/output/userdb-reset-20261109-004923` | 36 | 65,166,929 |
| `output/weasel-upgrade-backup-20261111-181151.zip` | `20261127T202610Z-947a840-a9104d/backups/output/weasel-upgrade-backup-20261111-181151.zip` | 1 | 73,540 |

## 五个本地工作树清理与归档

移除前确认五个工作树均无未提交改动，且除 `output/`、`scripts/node_modules/` 与 `__pycache__/` 外无其他未跟踪或忽略文件。主库及三个子模块（`rime-ice`、`rime-easy-en`、`rime-radical-pinyin`）均生成 `bundles/*.bundle` 并在新建空裸库中通过 `git bundle verify`。各工作树分支与 `stash@{0}` 完整保留在主仓库。

| 原工作树目录 | 分支与 HEAD | 与 `main` 关系 | 归档 `output/` 处理 |
| --- | --- | --- | --- |
| `D:/C2D/Documents/rime-snow-pinyin-huandao-rp34-er` | `codex/huandao-rp34-er`（`b416010c0e`） | 已合入 `main` | 归档诊断／皮肤／日志等 569 文件（306.56 MiB）；精简 Cargo target、Bun／Lua 下载包、`native-build` 与 `r11-payload.json`（868.73 MiB）。 |
| `D:/C2D/Documents/rime-snow-pinyin-landao-wsx4` | `codex/liandao-wsx4-nv-qr`（`ec83e35cbc`） | 已合入 `main` | 归档皮肤／断言／日志等 479 文件（36.74 MiB）；精简 `lua-runtime`（3.52 MiB）。 |
| `D:/C2D/Documents/rime-snow-pinyin-shortcuts` | `codex/everyday-shortcuts-20261202`（`dac32745b7`） | 已合入 `main` | 完整归档 `shortcut-review` 与日志共 96 文件（16.51 MiB）。 |
| `D:/C2D/Documents/rime-snow-pinyin-mira-runtimes` | `codex/verified-mira-runtimes`（`27d592396c`） | 已合入 `main` | 完整归档 `runtime-source-review` 共 1 文件（0.01 MiB）。 |
| `D:/C2D/Documents/rime-snow-pinyin-ckt6-score` | `codex/ckt6-production-score`（`85d2c10da4`） | 未合入，已推 `origin` 且含于主库 bundle | 无 `output/` 目录；仅移除检出与重复 `scripts/node_modules`。 |

由于冷存清单要求 `original` 为不含 `..` 和盘符的相对逻辑键，四个有 `output/` 归档的工作树在总索引中使用 `sibling-worktrees/<工作树目录名>/output` 映射，原绝对路径记录在各自 `provenance.absoluteOriginal` 与 `index.json` 的 `worktreeReviews` 中。

## 主仓库 `output/` 历史实验精简与归档

对 12 月 8 日及之前已完成的历史探索目录（CKT 6.1 布局搜索／加速／评分／同频合流、CKT v6 长语料物理路径、连接符研究 `connector-study-v2` 与 `connection-study`、追加字符、单字修复与分配验证、最短路径、旧发布包 `release-v0.3.14-*`、Mira 双版本与旧内核诊断、`ckt61-session-retained-20261208` 紧凑归档等），按类别剔除五类可重生成的巨型中间文件与构建缓存：构建／工具缓存（Cargo `rust-target-*`、`__pycache__`、`luals.zip`、`actionlint-windows.zip`、`character-first-choice-python`）、历史 `compiled/` 内 Rime 编译 `.bin`、CKT 模板 `.bin`、不小于 10 MiB 的 `*-paths.jsonl` 中间路径转储，以及不小于 40 MiB 的可重生成编译评分输入（`*.sbs.json`、`policy-input.json`、`atomic-input.json`、`ckt61-rust/*.json`、`ckt61-progressive/inputs/*.json`、`ckt61-current/*.rust.json`、`ckt61-aba/{zhudao,rc26-shape,rc26-tone}.json`）。

其余全部报告、摘要、JSON／CSV／TSV 统计、SQLite 数据库、验证脚本、发布压缩包与 719 个小于 1 MiB 的散落历史文件（聚合至 `output/_historical-loose-files-20261208`）均复制到冷盘并逐文件双向核验 SHA-256，核验无误后移除热盘原副本。精简明细全部记录在批次 `index.json` 的 `prunedRecords` 中。

## 核验与恢复

```powershell
just cold-storage status
just cold-storage find output/ckt61-session-retained-20261208
just cold-storage find output/qingyun-130
just cold-storage verify 20261209T095108Z-28476b6-5ccf88 --full
just cold-storage verify all
```

需要查阅历史报告时，先用 `just cold-storage find <旧路径>` 定位冷盘目标地址并只读查阅；需要重跑脚本或恢复工作树时，复制到独立且尚不存在的热盘目录并按清单核验后再运行，或从 `bundles/repository.bundle` 及子模块 bundle 检出对应提交，不直接向冷盘归档原件写入，也不创建指向冷盘的链接。
