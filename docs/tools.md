# 辅助工具源码

交付所需的工具与共享模块保留 `main` 的原路径，源码位于 `scripts/`，桌面键位图工具位于 `tools/keymap-helper/`。采集清单与经典拼写规则属于工具的源码配置，随源码提供。此分支不携带评测结果、候选缓存、生成报告、编译产物或实验语料。

交付分支保留当前生成器、评测入口、可复用模块和独立算法测试。复现旧实验时请使用对应的完整研究工作树，避免混用不同轮次的输入和算法。

- [历史布局评测与经典快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/a248933547e07dd3340a9709bd72e4bf850f95ef/scripts) 保留 `replay-current-layout-benchmark.ts`、配套的评测模块和冻结数据，以及两套经典方案的完整历史快照。复算旧报告时请配套使用同一提交的 `reports/` 和外部评测输入。当前交付分支保留[经典拼写规则](../scripts/data/legacy-schemes/3658e22/README.md)，供冰雪键道和冰雪三拼共用。
- [早期研究快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/22bb762114cca21c72e930398336f0a4757e23b7/scripts) 保留早期布局搜索、固定数据集探针和历史报告脚本。
- [后续研究快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/28bbd30cfce67f14027329d278610002eeaee734/scripts) 保留 CKT 旧轮次搜索与汇总、冰雪鹮道 R11 导入与发布、大写连接分阶段评审、单字路径修复、前置与追加实验以及经典固顶对照脚本。按原路径在 `experiments/` 和 `research/` 中查阅。
- [R11 研究快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/3dcd4e84ff851c9f8e01a6db2a251b2594a0c88d/scripts/research) 保留旧版 21×21 图集导入、21×26 候选池搜索、CKT v2／v3 专用评分与依赖冻结网页的集成测试。当前分支的 `completion_counterpoles.py` 保留两种目标下的代表方案选优，运行 `python -B -m unittest discover -s scripts/research -p "test_*.py"` 可离线检查，需安装 NumPy。
- [历史评测脚本快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/tree/6b1fec1cae16ad634fc78fe1d0de0666615e87a1/scripts/experiments) 保留 5500 字旧缓存的结构略码剪枝对照与证据汇总、CKT 5.2／6.1 的 ABA 对照和旧模板示例、分阶段计时、单字旧批次报告，以及同列同韵历史候选集的导出和辅序配置。复现时需另备对应批次的缓存、外部模型和报告输入。当前 5500 字评测与汇总仍使用下表入口。
- 交付分支的长文评测仍使用 `scripts/experiments/prepare-append-corpora.ts` 生成的 `output/append-generalization/corpora.json`。大写连接的现行分配检查使用 `scripts/audit-connector-allocation.ts`，算法及回归仍随仓库提供。

冰雪兰拼备用码表 `scripts/data/snow_lanpin.fixed.630.txt` 由 `bun scripts/生成三拼简词.ts` 生成，追加 `--check` 可核对内容。`bun scripts/audit-fixed-vocabulary.ts --check` 同时检查八份运行时固顶表及这份备用表。备用表不参与部署或打包。

| 用途 | 源码入口 |
| --- | --- |
| 各级固顶选优与生成 | `scripts/align-fixed-with-sipin.ts`、`固顶编译器.ts`、`固顶选优策略.ts`、`lib/current-fixed-characters.ts`、`lib/three-key-fixed.ts` |
| 声辅单字、声辅辅词及简词唯一分配 | `scripts/lib/shengbi.ts`、`shengbi-words.ts`、`shortcut-allocation.ts`、`shortcut-preference.ts` |
| 固顶替代比较与语料证据生成 | `scripts/分析神韵固顶替代.ts`、`scripts/生成神韵固顶证据.ts` |
| 当前 5500 字真实按键评测与独立回放 | `scripts/run-5500-benchmark.ts`、`scripts/experiments/run-current-5500.ps1` |
| 最优切分、选重优先、标点和后继边界 | `scripts/lib/benchmark-paths.ts`、`benchmark-selection.ts`、`benchmark-brackets.ts`、`benchmark-replay.ts` |
| 赛文候选枚举与路径报告 | `scripts/generate_full_benchmark_reports.ts`、`scripts/experiments/benchmark-long-corpus.ts` |
| 约 3.5 万字多域赛文与最优路径 | `scripts/experiments/run-multidomain.ps1`、`benchmark-multidomain.ts`、`prepare-multidomain-corpus.py` |
| 单字首选与选重评测 | `scripts/run-single-benchmark.ts`、`scripts/generate-character-first-choice.ts` |
| 固定语料采集与编码测量 | `scripts/fixed-corpus/cli.ts`、`scripts/fixed-corpus/measure-cli.ts` |
| 词码导出 | `scripts/export-word-codes.ts` |
| 当前 5500 字评测汇总 | `scripts/experiments/summarize-current-5500.ts` |
| 布局、连接与成本模型实验 | `scripts/experiments/`、`scripts/research/` |
| 桌面键位图与快捷键浮窗 | `tools/keymap-helper/` |

在仓库根目录运行 `bun install --cwd scripts --frozen-lockfile` 安装脚本依赖。`bun scripts/run-5500-benchmark.ts --help` 可查看当前评测入口。固定语料采集接受 `--manifest`、`--cache` 等显式输入参数；算法回归位于 `scripts/fixed-corpus/test/`。

外部评测路径优先使用各入口已有的命令行参数。依赖外部 CKT 代码的工具可用 `CKT_BENCHMARK_ROOT` 指向可信的评测仓库。复算历史布局时，`CKT_FROZEN_RIME_DIR` 可指定含 `snow_pinyin.base.dict.yaml` 和 `rime-stroke/stroke.dict.yaml` 的冻结目录，省略时沿用归档内的原有相对目录。旧批次摘要核对默认以当前仓库为根，原工作树不同可给 `audit-current-5500-baselines.ts` 传第三个位置参数。

小鹤音形的单字评测、5500 字评测与输入摘要共用 WindInput 的 `data_custom` 定位规则。支持 `--source-dir` 的入口优先使用该参数，随后读取 `FLYPY_SOURCE_DIR`，再依次检查 `ProgramFiles` 和 `LOCALAPPDATA` 下的安装目录。批量采集请统一设置 `FLYPY_SOURCE_DIR`。需要解码时用 `--wdat-dump` 或 `FLYPY_WDAT_DUMP` 指定可信的官方工具文件，命中已有排名缓存时无需解码。多域采集优先使用 `RIME_DLL`，也可从评测目录或小狼毫安装记录定位。`RIME_SHARED_DATA` 默认取 DLL 旁的 `data` 目录，采集前会检查 DLL 与共享数据目录下的 `essay.txt` 均为文件。多域批次同时核对路径算法源码摘要，输入或摘要清单变化时应另选输出目录。

工具源码中硬编码的历史目录、外部方案安装路径、`scripts/data/` 探针和 `reports/` 冻结结果属于调用方提供的输入；先核对各入口读取的文件与环境变量，再执行对应实验。历史报告生成器不能在缺少其冻结输入时复算原报告，源代码的保留不表示携带了全部实验数据。生产评测统一使用当前真实按键入口，共享候选枚举和外部方案模块由当前工作器调用，具体合同见各入口实现。

涉及真实 Rime 的采集、回放和候选验证只在 GitHub Actions 的隔离环境运行，本机仅执行静态、生成和纯算法检查。长文评测与性能测试保持串行，不与其他基准并行。默认输出写入被忽略的 `output/`；历史工具若显式写入 `reports/`，使用独立工作树并审阅输出，不将结果加入此分支。

完整版 README、历史比较表和评测图集的生成脚本依赖研究工作树中的报告和冻结输入。请在上文的后续研究快照中运行这些脚本。冷存工具、旧版逐键采集与连接评审模块也保留在该快照中。交付分支保留独立的纯双拼热力图导出工具，见[键位图说明](keymaps.md#实现)。单字评测的字频表、多域赛文正文及冻结清单仍由调用方提供。

## 长文回放与报告

多方案逐句回放按原文的 Unicode 码点对齐。每行的键码起点必须在原文范围内严格递增。各方案共用列位置，长词可利用跳过的列，调换方案顺序不会改变间距。排版空白不计入按键数，键码中的 `_` 仍表示实际空格键。

长文评测工具只负责采集、分析和核对。交付分支移除了自动提交和推送功能，旧命令中的 `-Publish` 和 `--publish` 会在启动前报错。正式安装包发布仍按[发布说明](release.md)执行。

使用 `resume-long-bench.ps1` 续跑长文时，`continue-ckt-bench.ps1` 会在回放后核对十二套评测结果，再生成词长分析。小鹤使用静态码表，其余十一套必须有汉字段和混合文本的回放记录。核对时需要同批的 `output/benchmark-replays/internal.json` 和 `sbxh.json`。续跑不会启动独立的 5500 字复测或改写其报告。核对时要求各方案评测口径及语料摘要一致，回放条数须为整数，且与长文路径数、混合文本来源行数分别相等。在仓库根目录可单独核对已有结果，以下命令只读取文件。

```powershell
python scripts/experiments/finalize-ckt-bench.py "output/ckt-v6-long-production" --verify-only
```

省略 `--verify-only` 会先检查输入指纹、重建汇总，再核对回放、分析词长并绘图。需要跨语料证据时使用 `--evidence`。报告和图表保存在指定评测目录的 `summary.md`、`charts/` 和可选的 `ckt-v6-evidence.md`，不会复制到仓库的 `docs/`。

## 独立算法回归

在仓库根目录运行 `node --test scripts/research/*.test.js`。CKT 6.1 的成本模型、搜索选项和单字排除规则由 `scripts/data/ckt61-contract.json`、`ckt61-search-approximation.json` 和 `ckt61-single-policy.json` 提供。两项与外部参考模型比对的测试需要设置 `CKT_BENCHMARK_ROOT`，目录中应有 `tools/` 下的参考实现、角色表及 `research/.cache/ckt-long-code-audit-20261118/error-profile-all-roles.json`。未设置时这两项会跳过。

历史单字评测所需的 `ckt61-single-main-readings.json` 及首选探针使用的 `character-first-choice-probes.json`、`character-first-choice-conflicts.json` 属于外部实验输入。在完整研究工作树的 `scripts/data/` 中准备，交付分支不附带这些数据。

`bun run --cwd scripts typecheck` 以 `scripts/tsconfig.json` 检查整个脚本目录，不生成 JavaScript，也无需准备外部实验数据。运行 `prepare-character-conflict-probes.ts` 时，可在输出文件名后加 `--data-dir <完整研究工作树的 scripts/data 目录>`，从中读取字频表及所需的冲突表和 GB2312 字表。使用 `--current-layout` 时跳过历史冲突表。`probe-character-first-choice.ts --cases <探针输入文件>` 直接使用指定输入，本地只可加 `--prepare-only` 准备文件，真实候选验证由 GitHub Actions 执行。

单独修改 `scripts/research/longma-workbook/` 时，日常 CI 只安装常规依赖并检查整个脚本目录的类型。若同时修改候选用例，另跑受影响方案的双内核测试。若同时修改共享运行时代码，沿用完整门禁。超越打包脚本、验证脚本、专用配置或对应工作流变化时，另行核验超越安装包及跨版本部署。

## 可选的龙码工作簿适配器

通用脚本、方案生成、发布和归档文本解析不依赖 `xlsx`。只有 `longma-workbook` 适配器需要单独安装的旧版工作簿读取器。该依赖保留在研究目录的独立锁文件中，隔离安装没有修复旧版本自身的安全问题。只在隔离的研究环境中处理可信来源的工作簿，不要用它打开外部未知文件。

```powershell
bun install --cwd scripts/research/longma-workbook --frozen-lockfile --ignore-scripts
bun run --cwd scripts/research/longma-workbook test
```

候选分层、单元格坐标和文本归档由常规算法测试覆盖；上面的独立测试另外验证真实工作簿读写。方案包只收录运行文件和必需数据，研究工具及其依赖不加入安装包。
