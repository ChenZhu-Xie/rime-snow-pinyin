# 单字最短首选统计

八套生产双拼的全读音与规范读音对照见[八套双拼单字效率复核](../reports/shuangpin-character-efficiency.md)。下文保留各次采集的版本、复测命令和历史结论。

当前单字入口已接入十四套冰雪方案及两套外部对照，本轮五套方案的定向试跑与正式采集命令见[辅助工具](tools.md)。下文保留历史批次，旧布局实测结果不能用作当前生产成绩。

## 当前生产方案无选重复查

旧「冰雪鹤拼 8105 字中 2 字未获首选」及后续清零记录来自本地 `rime.dll`，清单中的运行时为 `local-dll-prefix-batch`，并非 Mira 或 Actions 全量采集。重新布局后的主要复测沿用下面的本地 DLL 批处理入口，保留生产固顶及首选后置，隔离空用户目录并禁止学习；生成输入时加 `--current-layout --normative-8105`，不继承旧布局的冲突码或旧最短码。本地 DLL benchmark 与只能在 Actions 运行的 Mira 功能测试分开。

不同内核的补充对照使用「单字首选隔离诊断」Actions，设置 `normative_8105=true`、`source=fork` 和明确的 `schema`。当前支持冰雪鹤道、冰雪鹤拼、冰雪莲道、冰雪鹮道、冰雪竹道、冰雪竹拼、冰雪柳道、冰雪蝉道；每套同时使用已核验的 librime 1.13.1／1.17.0。独立保存环境及结果，不能将这组 Linux 观测直接标为旧 Windows DLL 环境的复现。

Actions 采集先查六码以内的全部前缀，再补查仍未首选字的完整长码；已获得首选的字只裁去不能改善最短物理键数的更长部分。两阶段重复前缀、源码提交、运行时及源文件摘要须完全一致才合并。构件的 `audit.json` 分别统计 `withinSix`、`overSix`、`missing`，三项之和必须为 8105；超过六码首选不能计入六码内覆盖。最短性仍限于现行枚举路径；完整输入、观测与清单一并保存在构件中。

本轮三布局、四方案的本地 DLL 结果、简码分配与英数空桶核对见[新布局简码与单字复核](../reports/新布局简码与单字复核.md)。历史「2 个未获首选」允许超过六码；当前鹤拼 8105 字缺首选为零，另有 292 字需要超过六码，两个指标须分开验收。

主要呈现 GB2312 与通用规范的 **6638 字交集**和完整 **8105 字规范集**，不再以整数 k 字作为主报告。GB2312 的一级 3755 字、二级 3008 字分别与规范表交集为 3752、2886 字，作为两项辅助统计；它们不是两个标准各自的同名分级。GB2312 全部 6763 字中另有 125 字不在规范字表，本轮没有完成这 125 字的扩展实测，不能把交集结果标为完整 GB2312 覆盖率。已采集的扩展缓存保留在 `output/character-standard-sets/`，当前报告只用完整通过审计的 `output/character-8105/`。

GB2312 成员按 Python 严格 `gb2312` 编码器的 16～87 区导出，排除 55 区末五个空位，固定表在 `scripts/data/gb2312-hanzi.tsv`，保留字、区位、级别；运行 `python scripts/experiments/export-gb2312-hanzi.py --check` 可重建核对。数量和标准定位参见[国家标准委说明](https://www.sac.gov.cn/jdbnhbz/bzgs/art/2021/art_5e8ba919bec34784b55960ea23175ad3.html)。测试同时验证 6763、3755、3008、6638 四项数量及唯一性。若续跑完整 GB2312，给采集输入生成器增加 `--gb2312` 并使用独立输出目录；规范表外 125 字没有冻结频次，不能补零频来计算全 GB2312 的加权均键。

最新首选覆盖率单独记录在 [单字首选覆盖率](../reports/单字首选覆盖率.md)，与下文历史含选重报告区分。主字集改为完整 8105 个通用规范汉字，逐字核对冻结频次表与 `tygf-pinyin.tsv` 一致，不再按旧 `common` 标记过滤或截断为 8000 字。「嗯、俩」等十字及原排名截掉的 95 字均纳入；「吋、矽、砲、丶」单列表外补查。未找到首选只说明已枚举的路径没有无选重结果，不能直接推出词库缺字。冰雪一拼尚未接入本评测器，声笔小鹤、小鹤音形本轮未复测。

旧 8000 字结果保存在提交 `4e9313f` 和本地 `output/character-current-no-selection/`，只用于历史比较。新结果在 `output/character-8105/`；同部署指纹的旧观测经独立抽查后复用，新增路径串行补测共 64.68 秒。字频覆盖率以完整 8105 字冻结频次总和作分母；条件加权均键只对已获首选字求平均，未获首选字不按零键处理，存在缺测时完整字集均键为 null。冻结频次不是新采集的现代日常输入频率，输入键数也尚不含确认空格，不可据此发布实际单字码长排名。选重可达与最终上屏须另行补证，本轮未获首选仍标记待核实。

采集输入支持 `--extra-characters <字串>` 和 `--expand-unknown-shapes`。后者为兰道、键道、莲道没有部件记录的汉字，枚举裸音码后的一至四位任意形辅，再由实际引擎验证；不能只查该字本身的词典码。清韵沿用现有单字报告的持续单字模式，通过 `--qingyun-character-mode` 显式选择；其他方案保持默认字词模式。采集副本排除桌面键位图助手，不影响前台显隐。

```powershell
$base = 'output/character-8105'
bun scripts/prepare-character-conflict-probes.ts "$base/input.json" --normative-8105 --extra-characters 吋矽砲丶 --expand-unknown-shapes --qingyun-character-mode
$schemas = @('snow_landao','snow_jiandao','snow_liandao','snow_huandao','snow_hedao','snow_lanpin','snow_hepin','snow_sanpin','snow_sipin','snow_qingyun')
./scripts/experiments/benchmark-character-oracle.ps1 -Mode collect -Parallelism 1 -Schemas $schemas -InputPath "$base/input.json" -OutputBase "$base/run"
bun scripts/experiments/summarize-character-coverage.ts $base
```

本地运行须配置带 librime-lua 的 `RIME_DLL` 及 `RIME_SHARED_DATA`。汇总器核对十方案的部署指纹、生产源文件哈希、提交、查询模式、完整字集和独立审计计数；输出 `coverage.md`、`coverage.json`、`characters.tsv` 与 `missing-first-choice.tsv`。生产来源变化时换输出目录，不能复用异版本缓存。本轮只评估独立单字的首选覆盖率，输入键数不含末尾确认空格，尚不能当作完整实际码长或长语料最优切分排名。

本页的历史 oracle 比较和 v2～v8 中间稿已完成[第七批归档](cold-storage-round7.md)，旧地址通过 `just cold-storage find` 查询。重跑依赖中间稿的脚本前先恢复所需副本并显式指定输入／输出，不直接向冷盘归档写入。

本页使用历史实验的原始 output 地址描述证据来源。[第六批冷存](cold-storage-round6.md)已将经典固顶 A/B、早期 CI／冲突探针和上游双方案对照迁到冷盘，查阅前用 `just cold-storage find <旧地址>` 定位；需要重跑时恢复副本，不直接向归档写入。正式评测、清韵补证和筛选器补证的六组源目录仍在热盘，并新增独立冷备份。具体范围和恢复方式见该批说明。

## 本地 DLL 批处理实测

2026-11-25 使用四拼、兰拼、鹤拼、清韵各 1000 个输入对照 Actions 45575500771。Windows 常驻 DLL 在这 4000 个输入上与 CI 首选全部一致；清空后复用会话、逐条新建会话、前缀观测也一致。预热编译产物后，复用会话与前缀的 1／2／4 进程总耗时为 25.11／14.82／8.93 秒，进程合计工作集采样峰值约 366／677／1356 MiB，四进程时系统最低可用内存约 13.56 GiB。各档只测一次，工作集每半秒采样。

同机离线四方案各 8000 字重算共 29.67 秒，采样峰值约 798 MiB；本轮 3180 个预测目标中，3144 条与 CI 路径内最短首选一致，36 条有差异。两组计算范围不同，不能直接折算全量加速比。结果支持复用现有 DLL 查询器承担候选验证，离线逻辑负责路径枚举和预算安排；路径枚举完整性仍决定全局最短性。声笔小鹤、小鹤音形未参与本次性能比较。

实验入口为 `scripts/experiments/benchmark-character-oracle.ts` 与同名 `.ps1`，原始结果和详细报告位于 `output/oracle-comparison/`。调度器限制工作进程合计 4 GiB，要求系统可用内存至少 8 GiB，监测超限后终止实验进程。每进程独立临时目录、关闭学习、独立写缓存。实验编译产物由串行预热生成后供并行进程复制；冷启动和查询分别计时。该本地 benchmark 直接调用 DLL，Mira 功能测试继续按仓库约定运行于 Actions。

## 逐字证据与 CI 预算

限额采集由 `character-budgeted-probes.yml` 手动触发，输入为 `scripts/data/character-budgeted-probes.json`，启动时核对生产提交、每方案预算与前缀完整性。`bun scripts/merge-character-probes.ts <新输出目录> <采集根目录1> <采集根目录2> ...` 合并批次，逐批核对生产来源和运行时二进制 SHA-256，重叠编码的上屏和候选文本必须一致；每批的提交与观测哈希写入合并清单。合并后运行 `audit-character-conflict-probes.ts` 与规划器，更新逐字证据及同类风险。规划器也校验离线预测来源，并将预测文件哈希写入风险档案。

规划器同时保存 `risk-profiles.json`，按 `schema_id` 独立累计特征组合的实测成功数、差异数和失败字例，绑定生产提交及观测文件哈希。特征包括码长、数字或其他入口键、多读音、轻声读音、固顶前缀数量及当前固顶冲突。下一批未验证预测若命中本方案曾失败的组合，优先入队，组内仍按字频排列。特征相似只用于分配预算，不能解释为因果结论或已校准概率。每次基于当前预测和可复用观测重新计算档案，修正后的预测会重新接受检验。

`bun scripts/plan-character-verification.ts <离线目录> <观测目录> <输出目录> [每方案编码预算]` 为十二方案各 8000 字导出 `confidence.tsv`，并生成 `input.json` 和 `summary.json`。默认每个冰雪方案最多 1000 个独立输入，包含必需的全部前缀。已观测的路径直接核对，未观测的预测路径按字频优先入队。已知冲突与缺少预测路径单独标记，需要修复排序或扩展枚举后再验证。

证据状态区分同版本实测达到首选、实测冲突、未实测、缺少路径和外部资料。当前没有经过独立样本校准的百分比置信度。预测码可达首选与全局最短性分列记录，后者仍需覆盖其他更短路径。规划器检查生产提交及观测来源哈希，生产规则变化后会拒绝复用旧观测。队列可交给 `probe-character-first-choice.ts --cases <input.json> --default-only --no-trace` 在 Actions 中采集，关闭详细跟踪以减少日志开销，Mira 输出直接写文件。

## 当前全量复验（停用简体原字优先之后）

生产提交 `c21efd84ac2f1d334fa77c2e4919d982c8c3dcf4` 下，十个冰雪方案各 8000 字已经完成空词典逐键 DLL 复验，全部有可达证据，NA 为 0。78,862 条无需选重，1,138 条需选重；后者中 996 条采用首页候选、142 条采用后续页候选，翻页每次一键，选择候选一键。仍优先无选重，最短性限于已枚举路径。声笔小鹤、小鹤音形保留原资料，本轮未复测，编码、键数、选重标记及正式 TXT 均保持原样。

四拼、清韵、经典键道和经典三拼复用了部署指纹一致、独立抽查通过的完整观测；其余六方案重新采集。清韵另复用同指纹 405 条后续页观测，逐条核对本轮首页一致，保留证据 SHA-256。各方案共用固定字频表，已枚举路径并入当前单字固顶及此前经典固顶对照的路径集合。九种前 m 字表、首选报告、含选重报告、TSV 及十方案字频序 TXT 已同步更新；首选报告中的未获首选不等于含选重报告中的不可达。

本轮两进程调度耗时 329.17 秒（含四方案缓存复用），工作进程合计工作集采样峰值约 2.00 GiB，系统最低可用内存约 10.40 GiB。原始输入、逐键观测、部署指纹、采集日志、资源记录和旧报告备份在 `output/character-full-current/`；新旧逐字差异见该目录 `changes.tsv`。96,000 行与 108 个汇总口径一致性检查通过，外部两方案数值保持不变。

入口：`scripts/experiments/benchmark-character-oracle.ps1 -Mode collect -Parallelism 2` 负责限内存采集；`bun scripts/experiments/finalize-character-full-validation.ts [采集根目录]` 审计十方案、复用清韵翻页证据并生成到 `observed/` 与 `final/`，不直接覆盖正式报告。首选导出器的 `--full-refresh` 只把旧表作为字频顺序和外部资料来源，强制要求十个冰雪方案各有同字集的 8000 条新观测结果，生产来源检查仍执行。

以下定点补证与旧轮次说明保留为过程记录，以本节和当前正式报告为准。

## 当前重算结果

### 兰道、莲道停用过滤器后的缺测字补证

生产提交 `29157703c87db4f39cb0dbe6c86fd373aceb7ec2` 下，使用当前已停用 `snow.simplified` 的方案、独立临时目录及空词典 DLL 逐键查询，复核兰道 17 字和莲道 18 字。35 条记录全部在已枚举路径中获得首选，无需翻页或选重；两方案此前缺测的 NA 均已清零。示例：兰道「於」`ytov`、「乾」`gnuo`、「昇」`kroi`、「甯」`ngoo`；莲道分别为 `ylov`、`gquo`、`kcoi`、`neo`。

已更新九种前 m 字口径的含选重报告、TSV 和两方案字频序 TXT，详见 [35 字复核明细](../reports/兰道莲道35字可达性复核.tsv)。补证后的八千字均键：兰道 4.115125，需选重 40 字；莲道 3.993625，需选重 19 字。这些汇总仅用新证据替换原 NA，其余字保留原观测，不能视为停用过滤器后的全量重算，也没有把其他方案的历史首选报告改称当前结果。

`scripts/experiments/probe-filter-disabled-reachability.ts <schema_id>` 读取 `output/filter-disabled-recheck/<schema_id>/input.json`，枚举已有路径的全部前缀，每条输入新建会话。优先检查首选，仅未找到首选时探查后续候选页；选择路径时先比较是否选重，再比较含翻页的总键数。两方案串行运行，查询期间要求系统可用内存至少 8 GiB、进程 RSS 低于 4 GiB。原始观测和结果保存在上述输出目录；`apply-filter-disabled-reachability.ts` 校验输入及观测 SHA-256、候选序号、成本和原 NA 身份后并入报告，证据版本与哈希写入报告 JSON。

### 清韵 130 字后续候选页补证

本地 `399b1b0` 与上游 `99c1d60` 用同一 DLL、空词典逐键查询后翻页，130 字全部找到可达候选，已枚举路径中均未找到首选。现按每页六项、翻页一次一键、选重一键，重新比较所有已观测路径的总成本；不再沿用此前不计翻页的三键估算。形码词典仅版本头不同，固顶表相同；短形码只显示首候选，未入首页不能推出缺字。

例如两边 `ye` 第 23 项为「玥」、`p/` 第 19 项为「芃」、`q;` 第 34 项为「佺」、`f,` 第 11 项为「昉」。本地完整形码 `wye` 第 35 项也有「玥」，`cf;` 第 27 项有「芃」。此前给出的 `wy`／`cf` 只有词典推导证据，不能视作这些字的可达编码。

原始记录位于 `output/qingyun-130/`，完整候选序号见 [130字审计 TSV](../reports/清韵130字可达性审计.tsv)。本地探查了 405 个编码，首页与原采集全部一致；翻页最多 1000 页，68 个输入触及上限，不能据此声称穷尽全部候选，但全部目标均在上限内实际找到。生产规则未修改。正式含选重报告已补入这 130 条证据：清韵 NA 为 0，8000 字均键 3.81775、选重 1000 字；首选报告仍保留未获首选状态，其他方案沿用原资料。

`scripts/experiments/probe-qingyun-reachability.ts local|upstream [输出目录]` 读取目录中的 `input.json`，逐键后翻页并保存观测。上游模式使用 `output/four-character-compare/upstream/` 的独立源码快照和复制的查询器；不可把当前 fork 规则当作上游。`scripts/experiments/apply-qingyun-reachability.ts` 将本次证据并入旧报告，核对固定观测文件的 SHA-256、目标字与候选序号，并按翻页成本重选路径；原始补证前的报告备份位于 `output/qingyun-130/previous-reports/`。该脚本是本次固定来源的迁移工具，后续通用全量导出仍需显式纳入这份后续页证据，不能只读旧首页缓存覆盖已补证的结果。

### 经典方案单字固顶对照（停用简体原字优先之后）

生产基线 `83a5bee`、上游 `99c1d6010ff7252175f2b373f05ff30e9541f3c3` 的两组隔离 DLL 实验已完成。两组都停用 `snow.simplified`，使用同一份 8000 字及编码路径并集；实验组仅替换单字固顶，三拼第三码按声调语义映射。键道有 328 个单字码位变化、三拼 135 个，映射未发生码位合并；8 个混合码位保留本地非单字候选相对顺序，其中 `qe`「其实」、`hv`「后来」仍先于新增单字。因此该实验是保留本地词语入口的单字固顶迁移，不是完整上游配置。

| 方案 | 固顶组 | 前 500 字均键 | 前 1000 字均键 | 前 8000 字均键 | 8000 字无选重 | 8000 字选重 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 冰雪键道 | 当前 | 2.6820 | 2.9380 | 4.1020 | 7963 | 37 |
| 冰雪键道 | 上游单字 | 2.6620 | 2.9070 | 4.1055 | 7960 | 40 |
| 冰雪三拼 | 当前 | 2.4860 | 2.8140 | 4.38225 | 7998 | 2 |
| 冰雪三拼 | 上游单字 | 2.5480 | 2.8360 | 4.38375 | 7998 | 2 |

两组全部目标都有首选或实测首页选重证据，先无选重、再比较键数，选重统一加一键。键道前 500～3000 字略有收益，但全体均键增加，且「谧、羕、鹠」从首选变为选重；共同无选重字中 214 字缩短、319 字变长。三拼九个口径均键均略增，共同无选重字中 263 字缩短、285 字变长。依据当前口径保留生产固顶，未修改生产固顶生成器；不能把此结论外推为所有上游规则或其他单字迁移策略都更差。

两组分别耗时 80.19／76.10 秒（含首次隔离部署），各两进程、无候选缓存；工作进程合计采样峰值约 1.53／1.69 GiB，系统最低可用内存约 9.62／9.77 GiB。逐键审计四次均通过，汇总校验两组生产来源只差两份固定词表。实验报告、九种口径、全部逐字差异及源版本位于 `output/classic-fixed-ab/{comparison.md,comparison.json,differences.tsv,changes.json,provenance.json}`，生产十二方案报告未被这个双方案实验覆盖。

复现时先生成与当前规则一致的路径输入，再运行 `bun scripts/experiments/prepare-classic-fixed-ab.ts [输出目录] [上游目录] [路径输入JSON]`，该脚本只写隔离目录。分别进入其 `current/` 与 `upstream-singles/`，用各自复制的 `scripts/experiments/benchmark-character-oracle.ps1 -Mode collect -Parallelism 2` 采集两个经典方案，`InputPath` 指向共同的绝对路径 `input.json`，`OutputBase` 指向该组绝对路径 `run/`。回到仓库根目录，对四份结果分别运行 `audit-character-conflict-probes.ts`，最后运行 `bun scripts/experiments/summarize-classic-fixed-ab.ts [输出目录]`。输出目录必须位于本仓库中，以记录提交来源。相同指纹可续跑，改变候选规则须使用新缓存。

当前生产配置已按用户要求临时注释所有 `snow.simplified` 过滤器加载项，`lua/snow/simplified.lua` 源码保留。下述八千字报告采集于停用之前，尚不代表停用后的候选排序；下一轮须使用新引擎指纹重新采集受影响方案，不能直接沿用旧候选观测。

用户复核后，含选重报告已撤去 183 条未经验证的词典码路估算，改为 NA；涉及这些字的总体均键显示「待核实」。当前含选重输出位于 `output/character-full-local/verified-selection/`，已同步至 `reports/`，此前 `final/` 保留为历史稿。78,805 条首选与 1,012 条实测选重记录保持不变。排序目标固定为先最少选重、再最少按键：任何已找到的无选重路径均优先于选重路径；仅未找到首选时才采用实测候选兜底。这里的「未找到」仍限于已枚举路径。

本轮基于生产提交 `5423e381777dc5fae358e773205243468c047e15`，十个冰雪方案各 8000 字已完成本地空词典 DLL 逐键采集，共保存 158344 条前缀观测。78,805 条「方案×字」在枚举路径中获得首选，1,012 条获得首页选重候选证据，183 条仍只有离线词典码路，尚未证明候选可达。后者分布为兰道 17、清韵 130、莲道 18、键道 18。声笔小鹤和小鹤音形继续沿用原有资料，本轮未修改其安装或码表。

各前 500、1000、1500、2000、3000、4000、5000、6000、8000 字分别横评，均键按字等权，选重按约定增加一键。已核对全部 108 个方案与字频范围组合的字数、键数分布、均键和选重数，十二份逐字 TXT 与合并 TSV 逐行一致，末列均为冻结频次。当前横评见 [含选重键数报告](../reports/8000字_十二方案含选重键数.md)，首选口径保留 [首选键数报告与 TSV](../reports/8000字_十二方案最短首选键数.md)。这些结果只证明枚举路径内的最短首选；选重优先使用实测首页候选，未证明所有字的全局最短输入方式。

同字集 8 万条离线预测与 DLL 结果比较，4,378 条首选编码或可达状态不同，其中 2,620 条键数或可达状态不同；键数与可达状态一致率为 96.725%，不能把它解释为全部编码准确率。正式报告用引擎结果替换这十方案的离线排序预测，来源列继续区分观测和未验证资料。冻结字集先筛 `common=1`、按频次降序后取 8000；采集、汇总和导出均核对字集，避免直接截取原表前 8000 行导致分母相同而目标不同。

两进程主采集轮耗时 536.58 秒，合计工作集采样峰值 2.56 GiB，系统最低可用内存 12.68 GiB；该轮复用了早期试跑缓存，不是全冷启动。字集补测另耗时 25.92 秒；完整缓存复算耗时 24.45 秒，新增查询为零（仍独立复查各方案首尾缓存样本），峰值 2.02 GiB、最低可用内存 12.88 GiB。因此采用「离线枚举路径＋常驻 DLL 决定候选＋指纹缓存」；不宣称首次全量采集比纯离线更快，也未使用 GPU。资源上限为采样监测阈值，并非操作系统硬限额。

本轮目录为 `output/character-full-local/`：`run/` 保存逐方案观测与审计，`combined/` 保存合并审计，`observed/` 保存首选修订稿，`final/` 保存含选重稿，`previous-reports/` 保存原报告副本；逐字差异在 `offline-dll-differences.tsv`。原始历史 TSV 保留在既有输出目录和 Git 历史中。

复算入口（PowerShell，须预先设置可用 DLL／共享数据，编译缓存由实验入口预热；字集或规则变化须重新核对来源）：

```powershell
bun scripts/prepare-character-conflict-probes.ts output/character-full-local/input.json --all-characters
$schemas = @('snow_sipin','snow_landao','snow_lanpin','snow_qingyun','snow_hedao','snow_hepin','snow_liandao','snow_huandao','snow_jiandao','snow_sanpin')
& ./scripts/experiments/benchmark-character-oracle.ps1 -Mode collect -Parallelism 2 -Schemas $schemas -InputPath output/character-full-local/input.json -OutputBase output/character-full-local/run
foreach ($schema in $schemas) { bun scripts/audit-character-conflict-probes.ts "output/character-full-local/run/$schema"; if ($LASTEXITCODE) { throw 'Audit failed' } }
bun scripts/merge-character-oracle.ts output/character-full-local
bun scripts/export-character-observed-corrections.ts output/character-full-local/combined/audit.json output/character-first-choice-current output/character-full-local/observed --current-baseline
$observations = $schemas | ForEach-Object { "output/character-full-local/run/$_/results/observations.jsonl" }
bun scripts/export-character-selection-report.ts output/character-full-local/observed output/character-full-local/final @observations
```

采集按物理键数从短到长查询；某字已找到首选后可跳过更长路径，但导出前必须证明没有遗漏更短的枚举前缀。每个输入保留逐键候选读取与字内后置，字间清空输入并关闭学习。同指纹的完整观测可断点续跑，恢复时只截断未写完的末行；重复前缀不一致即失败。生产来源或引擎指纹变化须使用新目录，不能悄悄混用旧缓存。


统计单位是独立单字输入：每个字从空输入和空白用户词典开始，字内仍按生产规则逐键后置。前一个字的上屏、学习或后置历史不会影响后一个字。纳入系统简码、固顶、英数竞争和直出键，不计确认空格、翻页与选重。前 500、1000、1500、2000、3000、4000、5000、6000、8000 字各自一张十二方案横评表；前 m 字只改变分母，不缩小竞争池。

旧版八千字统计已因码路和候选排序错误作废，证据见 [差异审计](../reports/单字首选算法差异审计.md)。`scripts/generate-character-first-choice.ts` 的 v2 默认只写 `output/character-first-choice-v2/` 实验稿，不自动覆盖正式报告。

## 本次修订

- 冰雪四拼执行生产 `speller/algebra`，区分三键音节补 `o` 与四键主码之后的笔画辅助码，覆盖 `souo`（锁）、`buao`（布）及部件入口。
- 普通竞争池纳入英数入口；所有系统固顶按实际 fixed 表读取，不凭「拼系／道系」猜测可保留的码长。范围外字继续参与竞争。
- 冰雪清韵分开读取形码字根与拼音的词典权重，补入普通词语竞争，限制实际码路长度。未完整复现原生翻译器质量、补全与组句，因此仍是近似模型。
- 八套双拼生产方案把原字简体排序移到固顶之前，再运行学习优先与首选后置。修正「后置器记下麽、下游又移走麽，展示首选重新变回魔」的问题；新增真实过滤器回归和冰雪兰拼独立部署的首选断言。
- 冰雪兰拼与冰雪三拼补全 `snow_bushou` 部件反查依赖；不再依赖冰雪四拼先部署后留下的缓存。
- 离线后置保留各前缀的独立历史，限制冰雪的前十候选检查窗口；没有新候选时优先返回最近出现的旧首选。

默认简体原字偏好使用冻结的 OpenCC 1.1.9 单字转换数据，见 `scripts/data/character-script-preference.json` 中的来源、许可与摘要。它不能代替真实部署使用的 OpenCC 版本和短语上下文。

## 内存与运行

```powershell
bun scripts/generate-character-first-choice.ts --max-memory-mib 1024
```

十二方案逐一启动独立子进程，每次只运行一个；码路较多的冰雪方案再按编码首键分批，清韵一次流式扫描普通词典。字典流式读取，每码仅保留足以决定首选的竞争前列，前缀历史使用不可变链共享。声笔扩展表也流式读取，不再构造百万条词记录的内存数组。每方案快照写入输出目录下的 `.workers/`，全部成功后才生成九张横评表及逐字 TSV。

1024 MiB 是单进程采样检查阈值：超过时尝试完整回收，回收后仍超过即停止。它不是操作系统硬限额，瞬时峰值及父进程内存另计。失败时不生成新的总报告；输入文件摘要不一致也会中止，以防另一个会话改动源码后混入不同时刻的数据。

本地可按用户授权运行独立 DLL benchmark；Mira 真实候选回归仍只在 GitHub Actions 运行。「单字首选隔离诊断」保存逐键候选证据。Mira 下载资产必须核对实际 SHA-256，不把不同文件名当成独立内核版本。

## 尚未解决的边界

多音字辅助码仍需对齐生产译文的实际读音；例如冰雪鹤拼的「倒」不能仅把全部声调无条件并入所有音码。冰雪清韵的双翻译器排序、冰雪四拼的补全与形辅刷新，以及声笔的完整 Lua 路由也未全部等价复现。已有赛文缓存可能包含不同的候选状态，其一致率只作诊断，不代表八千字准确率。

CKT 的理想化消重与本任务包含生产简码、英数入口和固顶的口径不同。不能要求每个非一简字都打满全码，也不能用旧首选在所有后续阶段永久退出的理想模型替代生产候选行为。

## 冲突字逐键实测（2026-11-25）

[显式逐键读取候选的采集](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45448955404) 与 [原版 Mira 对照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45446637815) 均成功，对全部 1638 个「方案—字」组合的最短码审计结论一致。各输入使用独立会话，禁用用户词典；保留字内生产首选后置。1631 个组合在枚举路径中找到首选，7 个未找到；旧模型的 1046 个最短码实际非首选，合计 1198 条最短码记录变化（包括改为未找到）。这批目标专门来自冲突，不能将比例解释为全八千字准确率。

已核实：冰雪四拼「唤」的 `hioai` 为五键首选，部件路径 `hi1ko` 也为五键；冰雪兰道「脚」为 `jquv`，冰雪鹤道「什」为 `vdiuo`，冰雪鹤拼「难」为 `nle`，冰雪莲道「完」为 `wkoo`，冰雪键道「而」为 `xjvu`，冰雪三拼「招」为 `qzi`。

与用户本机观察仍有差异：当前仓库的冰雪兰拼 `sro` 首选「撑」，其词典确有 `cheng5`；冰雪清韵 `fp` 首选「🈚️」，`fpa` 首选「呆」；冰雪鹮道 `xsoe` 首选「壮」，本次找到的「章」最短为 `xxoeu`。两轮引擎观测相同，尚不能确定与本机的差异来源，不能按人工预期直接覆盖实测。

尚未找到首选的组合为：冰雪兰道「釐」、冰雪鹤拼「势」、冰雪莲道「掬／釐」、冰雪键道「月／欻／釐」。这里的未找到只针对已枚举码路，不证明实际无法首选。

用 `bun scripts/audit-character-conflict-probes.ts <采集目录>` 审计完整观测，再用 `bun scripts/export-character-observed-corrections.ts <audit.json>` 导出 `output/character-first-choice-v3/`。修订稿包含九张十二方案横评表、逐字 TSV 和十二份按字频排序的 TXT，TXT 末列为冻结频次，来源列区分真实引擎观测和未验证离线预测。原始 v2 TSV 保留，SHA-256 为 `2902203cf9dcc97a1e54baaa71386e00a0b629fc7bc9aa1792d1b78992efc707`。声笔小鹤、小鹤音形以及其余未采集的字仍未得到这轮真实引擎验证，v3 不能作为全量实测报告。

严格逐键采集耗时 40 分 6.59 秒，`time -v` 记录最大进程 RSS 为 707988 KiB（约 691 MiB），不代表整台 runner 的总占用。

## 无首选时计入翻页与选重

优先采用已验证的无选重路径，即使选重路径更短；没有首选记录时，在已验证候选路径中比较编码物理键、翻页键和选重键之和。冰雪方案每页六项，候选序号 r > 1 时额外计 floor((r - 1) / 6) + 1 键，首选不计确认空格。最短性仅限已枚举并验证的路径，未确认可达的字标为 NA。

5500 字最优切分目前采用的选重路径均在首页，因此现有结果无需改数。通用计键、路径成本及重放编码现已支持翻页和后续页首项选择；回归覆盖第 6／7／12／13 项边界，以及无选重优先于更短选重路径。此次没有扩大 5500 字候选搜索范围或重跑引擎。

`bun scripts/export-character-selection-report.ts [v3目录] [输出目录]` 默认写入 `output/character-first-choice-v4/`，九张表统一采用「方案｜均键｜选重｜各键数分布」列序。均键按各前 m 字等权计算，包含翻页与选重额外按键；选重显示字数与占 m 的比例，各键数分布也包含这些按键。原有 v2、v3 的首选数据和 TSV 保留，新 TXT 与新 TSV 的末列均为冻结频次。

早期估算曾比较可见实测候选和离线词典码路，来源列区分证据；当前报告不再把仅有词典码路的记录计为可达。离线兜底使用至少两键的音码或形码，避免把词典读音直接当成一键固顶候选；声笔小鹤与小鹤音形使用各自发布码表。十二方案的 8000 字全部找到词典码路，但其中未实测的码路不证明实际候选可达或码长最优，尤其不能排除翻译器分段和过滤器的影响。纯离线算法尚未与真实引擎完全等价，v3 的冲突字更正也依赖真实引擎观测，不能宣称已经完全摆脱 librime 校验。

## 本轮验证

最后一次本地全套生成与语料检查通过 287 项，针对性回归通过 56 项，TypeScript 类型检查通过。十二方案离线复算已在独立子进程模式下完成；冰雪方案结束时 RSS 约 500–715 MiB，父进程另计。实验稿保留全部九种前 m 字口径、逐字最短编码、缺测字和缓存差异。

[Actions 首选诊断](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45431843271) 已确认冰雪兰拼 `mjv → 摩`、`mjvo → 魔`、`mjvov → 磨`。[首轮完整回归](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45431829870) 七套方案通过，冰雪兰拼 188 项中仅部件辅助码 `rzv1k` 失败，并报告缺少 `snow_bushou.reverse.bin`；据此补齐兰拼与三拼的显式部署依赖后再复核。该轮资源记录的单进程最大 RSS 为 653648 KiB（约 638 MiB），并非整台 runner 的总占用。

补齐依赖后的 [八方案完整候选回归](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45433426968) 全部通过，最大单进程 RSS 653872 KiB（约 639 MiB）。[同提交总门禁](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/45433341992) 的延迟、词典、映射及已获得 runner 的键位图作业通过；macOS ARM 作业首次未启动即被取消，重试仍待分配 runner，不能据此声称整个总门禁已通过。

报告一致性核对已确认九张表各有十二方案、TSV 有 8000 个字、每个分布加缺测数等于对应 m、均值计算一致，且全部记录的输入 SHA-256 与生成后文件相符。缓存重合编码首选一致率为：冰雪四拼 2671/3266（81.78%）、冰雪清韵 2664/2691（99.00%）、声笔小鹤 1526/1526（100%）；各方案重合编码数与旧版不同，且缓存对应旧部署，不能作为同分母的精度提升或八千字准确率。清韵仍有 847 个字未找到模型首选，故不得把这份实验稿当作最终实测排名。

## 均键九宫格图

`python scripts/plot-character-selection-report.py [--report-dir reports]` 从含选重 JSON 生成同名 `_均键对比.png` 与 `.svg`，需要 Matplotlib 及中文字体。报告数据重算后运行此命令同步图片。九个子图各按精确均键升序，横轴统一从零开始；颜色对应布局，实心／斜纹对应双拼道系／拼系，实线／虚线边框对应 21×21／21×26。非双拼方案单独着色，不套用这两个样式维度。

## 清韵单字模式与方案选项（当前口径）

清韵有 `character` 开关，启动默认「字词」。当前修复后，F4／Ctrl+` → 首项「方案选项」所选的「单字／字词」是持续模式，上屏后保持；有候选时 Shift+Tab 临时切换，上屏后恢复最近设定的持续模式。原生选单的 character 选项变化同样更新持续模式。重新进入方案／重启时仍遵循 schema 的 reset 配置，本次未把所有用户的启动默认值改为单字。上游固定版本 `99c1d60` 每次上屏直接恢复 `switches/3/reset`，没有区分菜单选择与临时切换；本地以独立 qingyun_mode 处理器修正，模式过滤规则不变。

现有正式 8k 报告已改为清韵持续单字模式 `character=true`，其他十一方案沿用原结果。清韵 7438 字无需选重、562 字需选重，全部可达；均键 3.59375，原字词模式为 7000／1000、3.81775。只有单字间重码仍需选重，如「猥、猿」「喜、嘉」。本轮独立空词典逐键采集 10153 个输入，并为首页缺测的 17 字重新采集后续页；没有复用字词模式缓存。首选报告、含选重报告、PNG／SVG、清韵 TXT、总 TSV 及新增总 CSV 已同步。

证据在 `output/qingyun-character-full/`；清韵来源、模式、观测哈希和生产文件哈希写入报告 JSON 的 `qingyunCharacterModeEvidence`。采集器以输入中的 `schemas.snow_qingyun.options.character` 指定模式，缓存重用检查 query-options.json，不能把字词模式记录当单字模式复用。`python scripts/experiments/apply-qingyun-character-mode.py` 汇总此轮证据，其他方案数据保持不变；原报告备份在该目录 previous-reports 下。
