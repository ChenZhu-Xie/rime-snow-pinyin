# 辅助工具源码

工具与共享模块保留 `main` 的原路径，源码位于 `scripts/`，桌面键位图工具位于 `tools/keymap-helper/`。采集清单与经典拼写规则属于工具的源码配置，随源码提供。此分支不携带评测结果、候选缓存、生成报告、编译产物或实验语料。

| 用途 | 源码入口 |
| --- | --- |
| 当前 5500 字真实按键评测与独立回放 | `scripts/run-5500-benchmark.ts`、`scripts/experiments/run-current-5500.ps1` |
| 最优切分、选重优先、标点和后继边界 | `scripts/lib/benchmark-paths.ts`、`benchmark-selection.ts`、`benchmark-brackets.ts`、`benchmark-replay.ts` |
| 赛文候选枚举与路径报告 | `scripts/generate_full_benchmark_reports.ts`、`scripts/experiments/benchmark-long-corpus.ts` |
| 单字首选与选重评测 | `scripts/run-single-benchmark.ts`、`scripts/generate-character-first-choice.ts` |
| 固定语料采集与编码测量 | `scripts/fixed-corpus/cli.ts`、`scripts/fixed-corpus/measure-cli.ts` |
| 词码导出 | `scripts/export-word-codes.ts` |
| 键频图与报告生成 | `scripts/generate-5500-keyboard-heatmaps.ts`、`scripts/generate-5500-benchmark.ts` |
| 布局、连接与成本模型实验 | `scripts/experiments/`、`scripts/research/` |
| 桌面键位图与快捷键浮窗 | `tools/keymap-helper/` |

在仓库根目录运行 `bun install --cwd scripts --frozen-lockfile` 安装脚本依赖。`bun scripts/run-5500-benchmark.ts --help` 可查看当前评测入口。固定语料采集接受 `--manifest`、`--cache` 等显式输入参数；算法回归位于 `scripts/fixed-corpus/test/`。

工具源码中硬编码的历史目录、外部方案安装路径、`scripts/data/` 探针和 `reports/` 冻结结果属于调用方提供的输入；先核对各入口读取的文件与环境变量，再执行对应实验。历史报告生成器不能在缺少其冻结输入时复算原报告，源代码的保留不表示携带了全部实验数据。当前真实按键流程与历史静态口径分别使用，具体合同见各入口实现。

涉及真实 Rime 的采集、回放和候选验证只在 GitHub Actions 的隔离环境运行，本机仅执行静态、生成和纯算法检查。长文评测与性能测试保持串行，不与其他基准并行。默认输出写入被忽略的 `output/`；历史工具若显式写入 `reports/`，使用独立工作树并审阅输出，不将结果加入此分支。
