# 辅助工具源码

工具源码位于 `scripts/`，桌面键位图工具位于 `tools/keymap-helper/`。`main` 保留完整研究历史、语料和评测；`send_prepare` 与 `send` 保留工具源码、共享模块、源码配置与独立算法测试，不携带评测结果、候选缓存、生成报告、编译产物或实验语料。

冰雪兰拼备用简词表位于 [scripts/data/snow_lanpin.fixed.630.txt](../scripts/data/snow_lanpin.fixed.630.txt)。运行 `bun scripts/生成三拼简词.ts --check` 校验生成结果，运行 `bun scripts/audit-fixed-vocabulary.ts --check` 连同八套双拼固顶表一起审计。安装包只收录根目录的 `snow_*.fixed.txt` 作为运行时固顶表。

| 用途 | 源码入口 |
| --- | --- |
| 各级固顶选优与生成 | `scripts/align-fixed-with-sipin.ts`、`固顶编译器.ts`、`固顶选优策略.ts`、`lib/current-fixed-characters.ts`、`lib/three-key-fixed.ts` |
| 声辅单字、声辅辅词及简词唯一分配 | `scripts/lib/shengbi.ts`、`shengbi-words.ts`、`shortcut-allocation.ts`、`shortcut-preference.ts` |
| 固顶替代比较与语料证据生成 | `scripts/分析神韵固顶替代.ts`、`scripts/生成神韵固顶证据.ts` |
| [任意赛文离线评测、网页和机器人接口](text-bench.md) | `bun scripts/text-bench.ts` |
| [Rust 原生与 Wasm 赛文、长文与单字求解核心](text-bench.md#rust-求解核心) | `just benchmark-core`、`just benchmark-native`、`scripts/lib/bench-core.rs` |
| 当前 5500 字真实按键评测与独立回放 | `scripts/run-5500-benchmark.ts`、`scripts/experiments/run-current-5500.ps1` |
| 最优切分、选重优先、标点和后继边界 | `scripts/lib/benchmark-paths.ts`、`benchmark-selection.ts`、`benchmark-brackets.ts`、`benchmark-replay.ts` |
| 赛文候选枚举与路径报告 | `scripts/generate_full_benchmark_reports.ts`、`scripts/experiments/benchmark-long-corpus.ts` |
| 约 3.5 万字多域赛文与最优路径 | `scripts/experiments/run-multidomain.ps1`、`benchmark-multidomain.ts`、`prepare-multidomain-corpus.py` |
| 单字首选与选重评测 | `scripts/run-single-benchmark.ts`、`scripts/generate-character-first-choice.ts` |
| 固定语料采集与编码测量 | `scripts/fixed-corpus/cli.ts`、`scripts/fixed-corpus/measure-cli.ts` |
| 词码导出 | `scripts/export-word-codes.ts` |
| 键频图与报告生成 | `scripts/generate-5500-keyboard-heatmaps.ts`、`scripts/experiments/summarize-current-5500.ts` |
| 布局、连接与成本模型实验 | `scripts/experiments/`、`scripts/research/` |
| 桌面键位图与快捷键浮窗 | `tools/keymap-helper/` |

评测工具共用 `config/benchmark-schemes.json` 的十四套冰雪方案名单，另有声笔小鹤、小鹤音形两套对照；冰雪一拼尚未接入。冰雪竹道、冰雪竹拼、冰雪柳道、冰雪蝉道已接入，冰雪莲道沿用当前冻结映射和 `21/231/41` 形辅序。编码枚举、最优切分、Shift 符号、标点边界、缓存摘要和汇总必须一起更新，工具支持不代表已经重跑完整评测；历史报告保留原方案集合与原布局。

只复测本轮五套方案时使用独立目录：

```powershell
bun scripts/run-single-benchmark.ts --mode trial --schemas snow_zhudao,snow_zhupin,snow_liudao,snow_chandao,snow_liandao --output-dir output/single-five-current
bun scripts/run-single-benchmark.ts --mode formal --schemas snow_zhudao,snow_zhupin,snow_liudao,snow_chandao,snow_liandao --output-dir output/single-five-current
bun scripts/run-5500-benchmark.ts --schemes zhudao,zhupin,liudao,chandao,liandao --output-dir output/five-current-5500
pwsh -NoProfile -File scripts/experiments/run-multidomain.ps1 -Parallelism 1 -Schemes "zhudao,zhupin,liudao,chandao,liandao" -OutputBase output/five-current-multidomain
```

单字正式采集要求同批试跑门禁通过，局部试跑与正式采集使用相同 `--schemas`。局部 5500 字汇总只写批次目录，集齐目录中的全部十六套方案才更新 `reports/5500字_当前生产方案复测.*`；未运行的方案不填旧成绩。单字和 5500 字的局部入口不要求安装未选中的外部方案。多域入口直接核验 35,752 字冻结语料，见[多域说明](multidomain-corpus.md)。

在仓库根目录运行 `bun install --cwd scripts --frozen-lockfile` 安装脚本依赖。`bun scripts/run-5500-benchmark.ts --help` 可查看当前评测入口。固定语料采集接受 `--manifest`、`--cache` 等显式输入参数；算法回归位于 `scripts/fixed-corpus/test/`。

工具源码中硬编码的历史目录、外部方案安装路径、`scripts/data/` 探针和 `reports/` 冻结结果属于调用方提供的输入；先核对各入口读取的文件与环境变量，再执行对应实验。历史报告生成器不能在缺少其冻结输入时复算原报告，源代码的保留不表示携带了全部实验数据。生产评测统一使用当前真实按键入口，共享候选枚举和外部方案模块由当前工作器调用，具体合同见各入口实现。

Mira 的方案与候选回归只在 GitHub Actions 的隔离环境运行。本机的[赛文限额核验](text-bench.md#限额核验词语)和[长文 DLL 评测](long-corpus-benchmark.md)直接调用隔离部署的 librime，使用空用户词典，关闭学习，不运行 Mira。长文评测与性能测试保持串行，不与其他基准并行。默认输出写入被忽略的 `output/`；历史工具若显式写入 `reports/`，使用独立工作树并审阅输出，不将结果加入交付分支。

完整研究 README、比较表和纯双拼热力图生成器同样保留源码。它们需要对应的冻结输入和完整版 README，应在具备这些输入的独立研究工作树中运行，不对交付分支的精简 README 直接执行。单字评测的字频表、多域赛文正文及其冻结清单仍由调用方提供；源码收录不代表同时携带了这些评测输入。

## 外部评测输入

CKT 研究脚本优先使用各自已有的位置参数或 `--benchmark`，省略时可用 `CKT_BENCHMARK_ROOT` 指向可信的评测仓库。这些脚本会加载该仓库的 `tools/` 代码。复算当前布局时，`replay-current-layout-benchmark.ts` 仍以传入的 HTML 所在目录为评测仓库，`CKT_FROZEN_RIME_DIR` 可另行指定含 `snow_pinyin.base.dict.yaml` 和 `rime-stroke/stroke.dict.yaml` 的冻结目录。旧批次摘要核对默认使用当前仓库，可给 `audit-current-5500-baselines.ts` 传第三个位置参数指定原工作树。

冰雪鹮道的 `scripts/experiments/extract-huandao-r11.py` 优先从第一个位置参数指定的评测仓库读取 `a7_CKT_R11.html`，省略参数时使用 `CKT_BENCHMARK_ROOT`。单独提取时在当前工作目录的 `output/` 写入解压数据与所选记录。多域采集的引擎路径及十方案复现参数见[多域评测说明](multidomain-corpus.md#多域评测入口)。

小鹤音形评测优先使用入口支持的 `--source-dir` 或 `--flypy-dir`，其次读取 `FLYPY_SOURCE_DIR`，再查找 Program Files 和 LocalAppData 下的 `WindInput/data_custom`。首次解码需用 `FLYPY_WDAT_DUMP` 指定可信的官方工具文件，支持 `--wdat-dump` 的入口以命令行参数为准。单字和长文评测命中已有排名缓存时无需解码。

在仓库根目录运行 `node --test scripts/research/*.test.js`。两项参考模型比对需要设置 `CKT_BENCHMARK_ROOT`，并在该仓库内备有角色表、模型代码和 `research/.cache/ckt-long-code-audit-20261118/error-profile-all-roles.json`。未设置时跳过这两项。

长文评测的续跑、缓存要求和只读核对命令见[长文回放与只读复核](long-corpus-benchmark.md#长文回放与只读复核)。

## 可选的龙码工作簿适配器

通用脚本、方案生成、发布和归档文本解析不依赖 `xlsx`。只有 `longma-workbook` 适配器需要单独安装的旧版工作簿读取器。该依赖保留在研究目录的独立锁文件中，隔离安装没有修复旧版本自身的安全问题。只在隔离的研究环境中处理可信来源的工作簿，不要用它打开外部未知文件。

```powershell
bun install --cwd scripts/research/longma-workbook --frozen-lockfile --ignore-scripts
bun run --cwd scripts/research/longma-workbook test
```

候选分层、单元格坐标和文本归档由常规算法测试覆盖；上面的独立测试另外验证真实工作簿读写。方案包只收录运行文件和必需数据，研究工具及其依赖不加入安装包。
