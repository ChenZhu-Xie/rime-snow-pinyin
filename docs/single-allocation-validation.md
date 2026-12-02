# 单字分配链隔离验证

本轮验证 `route-allocation-preserve-length.json` 中的五套道系列分配链。生产源码基于 `3e143e0`；只在 `output/single-allocation-verified/<schema>/source/` 中插入实验过滤器，未修改生产码表。每套方案先用当前未加实验过滤器的部署确认目标确实在候选首页，再应用整组分配；两份部署指纹都保存在报告内。

实验过滤器位于原首选后置之前，只把实际存在的目标单字提前，最多检查 100 项；不跨固顶、词语和用户词，不注入合成候选，不扩展编码。随后仍执行生产的首选后置，因此可以观察分配对后续前缀的影响。全部读音路径包含罕见读音，本轮不是常用读音平均码长评测。

| 方案 | 计划新增／实际新增 | 原有首选复核数（含补查） | 原有字增加一键 | 原有字未找到首选 | 整组无退化 |
| --- | ---: | ---: | ---: | ---: | --- |
| 冰雪兰道 | 11／11 | 8077 | 0 | 0 | 通过本轮检查 |
| 冰雪鹤道 | 15／15 | 8080 | 3 | 2 | 不通过 |
| 冰雪莲道 | 10／10 | 8093 | 1 | 3 | 不通过 |
| 冰雪鹮道 | 13／13 | 8089 | 2 | 4 | 不通过 |
| 冰雪键道 | 9／9 | 8076 | 0 | 0 | 通过本轮检查 |

兰道新增为「牲、墼、碶、苜、谧、鹉、帼、蒺、螠、黟、𬬮」；键道新增为「牲、碶、苜、谧、鹉、帼、蒺、螠、黟」。在本次核验范围内，两组分别使规范字未获首选数由 29 降至 18、30 降至 21；这是隔离实验结果，尚未部署生产。

## 退化逐字复查

首轮逐字验证全部原最短路线及分配路线；出现异常后，再遍历异常字在冻结输入集中的全部合法路线，结果如下。这里「未找到首选」仅限已枚举的路径，不表示无法选重输入。

| 方案 | 字 | 原路径 | 实验下最短已观测路径 | 结论 |
| --- | --- | --- | --- | --- |
| 冰雪鹤道 | 螈 | wtiae | wtiaeu | +1 键 |
| 冰雪鹤道 | 髅 | lyiao | lyiaou | +1 键 |
| 冰雪鹤道 | 庑 | juoee | juoeee | +1 键 |
| 冰雪鹤道 | 氅、蝼 | xnioue、lyiaou | 未找到 | 原首选丢失 |
| 冰雪莲道 | 甍 | mliiv | mliiva | +1 键 |
| 冰雪莲道 | 黻、厣、氅 | fjiivu、ykvuia、shiouv | 未找到 | 原首选丢失 |
| 冰雪鹮道 | 炜 | peou | peoue | +1 键 |
| 冰雪鹮道 | 襞 | bkaeo | bkaeoe | +1 键 |
| 冰雪鹮道 | 黻、厣、氅、鳢 | fuiieu、lieuia、seioue、wouaia | 未找到 | 原首选丢失 |

这说明冻结候选图缺少「前缀首选决定后续后置状态」的约束：提前某个字会让原先应在该前缀出现的字延后，挤占更长码位。后续搜索应加入完整前缀链的状态验证，或撤回产生退化的分配链；不能仅凭二分图匹配宣称覆盖增加且不退化。

## 证据与复现

运行 `bun scripts/experiments/verify-single-route-allocation.ts <schema_id>`，每套独立进程串行执行。每条查询清空输入且关闭词典学习，保持逐键后置；每 1000 个原首选字用新建会话重查并断言完整结果一致，本轮均通过。实验源码不复制桌面 helper，不运行本机 Mira。原有首选复核总计 40415 项。

有异常的方案再执行 `bun scripts/experiments/check-allocation-alternatives.ts <schema_id>`，输出 `alternatives.json`；首轮 `report.json` 包含对照候选、分配路线逐键结果、全部原有字的前后码长、异常路径以及部署指纹。原始文件在 `output/single-allocation-verified/`，属于实验数据，不作为当前生产覆盖报告。

本轮未验证词语排序、学习后的用户词典、两个 CI Mira 运行时和性能预算，因此兰道、键道也仅通过本轮单字隔离检查。生产接入前仍需相应回归。此前性能修复提交 `5ac6357` 的工作流 `46900645834` 中功能与性能任务已完成，无失败任务；macOS 15 helper 任务被取消，整个工作流不能记为全绿。

## 前缀状态约束搜索

`search-single-route-allocation.ts` 在冻结候选图上枚举增广链，每个试案都把累计分配交给真实引擎逐键验证，包含原首选后置。所有已补齐字必须仍有首选；对改动码位为其原路径前缀的旧字，以及被重新分配的旧字，必须找到不长于原最短码的首选。原路径失败时会检查已有合法读音路线的等长以内前缀。失败整链回滚，继续尝试其他码位，不保留半条分配链。

引擎发现的退化字可以不在原增广链中。搜索也尝试为该字改道，最多递归修复三层；每字每轮最多枚举 2000 条主链并进行 2000 次引擎试案。一次成功后重试尚未补齐字，直到本轮搜索没有新增。这个有界过程不保证全局最优，未找到方案不等于证明无解。

搜索时在隔离目录中使用动态分配表，每次查询清空输入且不使用跨试案候选缓存。搜索完成后，将分配表冻结到独立 Lua 模块，另建部署，用 `verify-single-route-allocation.ts` 复核全部原有首选、所有分配目标和计划中提供的替代路线；显式传入计划时，任何退化或分配失败都会在保存报告后返回失败。动态搜索本身不能替代这一步冻结验证。

复现时先导出候选边，再逐方案串行搜索和验证；下例以冰雪鹤道为例，其他方案替换 `snow_hedao`：

```powershell
bun scripts/experiments/audit-single-route-allocation.ts output/single-repair-v4 --preserve-length --export-edges
bun scripts/experiments/search-single-route-allocation.ts snow_hedao
bun scripts/experiments/verify-single-route-allocation.ts snow_hedao output/single-allocation-stateful/snow_hedao/plan.json output/single-allocation-stateful-verified
bun scripts/experiments/summarize-single-allocation.ts
```

最后的汇总命令需五套方案均已完成。`output/single-allocation-stateful/` 保存试案、被拒原因、最终计划及剩余码位瓶颈；`output/single-allocation-stateful-verified/` 保存冻结映射的完整验证。`observed-graph-capacity` 表示剩余字可达的冻结候选图码位全部被占且存在字数大于码位数的闭合分量，只能证明现有候选边内不能继续增广；`engine-state-or-search-bound` 表示图上仍有空码可达，但当前搜索没有通过引擎状态约束。两者都不代表完整引擎的最终极限。

## 本轮冻结验证结果

| 方案 | 8105 字原未获首选 | 安全新增 | 剩余 | 6638 交集剩余 | 原有首选退化 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 冰雪兰道 | 29 | 11 | 18 | 8 | 0 |
| 冰雪鹤道 | 25 | 15 | 10 | 4 | 0 |
| 冰雪莲道 | 14 | 10 | 4 | 2 | 0 |
| 冰雪鹮道 | 16 | 11 | 5 | 2 | 0 |
| 冰雪键道 | 30 | 9 | 21 | 9 | 0 |

五套方案累计新增 56 个「方案—字」首选，40415 项原有首选全量复核通过，没有原有字增加码长或失去首选。四项搜索回归测试、脚本构建与格式检查通过。所有结果仍为隔离实验，未接入生产；未以本轮单字验证替代词语、学习、性能和双版本 Mira 回归。

剩余 58 项中，56 项属于冻结首页候选图的容量瓶颈；另外两项为冰雪鹮道的「檗、𬀩」，图上仍有可达空码，但试案分别受「襞、炜」的前缀状态退化限制。本轮没有触及每字 2000 次试案上限；连锁修复深度仍限制为三层，不能据此宣称全局无解。

下一轮应先补充这 56 项闭合分量的候选证据，查明首页之外是否存在有效的等长路径，再考虑扩大候选边；对「檗、𬀩」继续保留逐键状态约束。无需扩大生产候选扫描上限来执行这一步。全部读音参与的覆盖不等于常用读音加权性能，读音改道仍需单独审计。

## 首页外候选补查

`probe-single-allocation-candidates.ts <schema_id>` 从上轮剩余字的闭合冲突分量出发，枚举这些字和码位占用者的合法路径；已有首选字只允许不长于原最短码。隔离方案的 `menu/page_size` 暂设为 100，逐条比较旧观测的上屏、完整性和首选，验证扩大展示页没有改变这些结果，再保存新候选边与实际候选位置。没有旧观测的路径另行保留证据，由正常展示页下的搜索和全量验证确认。

候选探查不修改生产扫描上限。每条新增候选边仍受不跨固顶、不跨词语首位约束；原有实验前置过滤器的 100 项扫描限制也保留，最终必须通过真实逐键状态验证。`--deep-control` 只让验证器的候选存在性对照使用 100 项展示页，随后恢复原方案，再插入冻结分配并全量复核。

```powershell
bun scripts/experiments/probe-single-allocation-candidates.ts snow_liandao
bun scripts/experiments/search-single-route-allocation.ts snow_liandao output/single-allocation-expanded/snow_liandao/graph.json output/single-allocation-expanded-search
bun scripts/experiments/verify-single-route-allocation.ts snow_liandao output/single-allocation-expanded-search/snow_liandao/plan.json output/single-allocation-expanded-verified --deep-control
```

五套均完成后，用 `bun scripts/experiments/summarize-single-allocation.ts output/single-allocation-expanded-search output/single-allocation-expanded-verified output/single-allocation-expanded` 汇总。原始补查、搜索与正常展示页复核分别保存在以上三个 `output/` 目录。100 项展示也不是全部候选的穷举，不据此宣称绝对无解。

## 首页外补查结果

| 方案 | 新增候选边 | 比上轮多补齐 | 8105 字剩余 | 6638 交集剩余 | 原有首选退化 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 冰雪兰道 | 61 | 1 | 17 | 7 | 0 |
| 冰雪鹤道 | 27 | 0 | 10 | 4 | 0 |
| 冰雪莲道 | 21 | 1 | 3 | 2 | 0 |
| 冰雪鹮道 | 16 | 0 | 5 | 2 | 0 |
| 冰雪键道 | 79 | 2 | 19 | 8 | 0 |

本轮共补充 204 条已观测候选边，净增 4 个「方案—字」免选重路径，累计安全新增由 56 增至 60。全部 40415 项原有首选在正常展示页下复核通过，没有增加码长或失去首选；所有分配目标都获得首选。五套搜索均未触及每字试案数量上限。

新增为冰雪兰道「瘐」、冰雪莲道「竫」、冰雪键道「瘐、𬬮」。兰道的链为「育 ytovu → ewov；庑 whovv → whov；瘐 → ytovu」；莲道的链为「净 jeov → ecov；鹫 jeovu → jeov；疚 jeovua → jeovu；竫 → jeovua」。码长不增不代表常用读音不变，这些分配仍需读音和实际使用习惯审查。

剩余 54 项中，49 项在本轮已观测图内仍有容量瓶颈；5 项图上有可达空码但未通过本轮状态搜索，分别是兰道「𫗧」、莲道「幪」、鹮道「檗、𬀩」、键道「嵇」。后续应优先对这 5 项做更完整的状态约束分析，再对新扩展分量补充候选边。当前只补查上轮冲突分量，且每条路径最多观察 100 候选，不能宣称其余字绝对无法清零。

本轮仍为隔离实验，生产没有接入分配，也没有扩大生产扫描上限。格式检查、构建与四项搜索回归测试通过；Mira 双版本、词语排序、学习和性能仍属于生产接入前的验证范围。

## 原码位排序保护

五项有空码但失败的试案分别触发兰道「簌」、莲道「甍」、鹮道「襞、炜」、键道「笄」退化。原因是被分配到其他路径的字仍会在旧路径候选中出现；旧前缀首选变化后，它不再被后置，于是挤占后续码位。原搜索只尝试给退化字另找码位，没有表达「保留原码位，但在该处显式保护它的排序」。

`search-single-route-allocation.ts` 的第四个参数 `--guard-original` 增加这类动作：当引擎指出某个原有字退化，且它仍分配在原码位时，将该码位的原字加入前置映射，再验证整组分配。排序保护同样不得跨固顶、词语或用户词，仍受前置过滤器 100 项上限约束；它不是无条件固定首选，随后仍运行真实首选后置。排序保护失败后继续尝试改道；保护模式将连锁修复深度限制为 12 层，每字每轮 2000 次引擎试案上限保持不变。

原码位保护记录独立保存在计划的 `guards` 中，不能被「分配码位没变化」的差量计算丢掉；冻结验证器和汇总器都读取这份记录。新增加的回归测试覆盖未改码位的排序保护以及保护字后续改道。正常模式不启用这类动作。

```powershell
bun scripts/experiments/search-single-route-allocation.ts snow_liandao output/single-allocation-expanded/snow_liandao/graph.json output/single-allocation-guarded --guard-original
bun scripts/experiments/verify-single-route-allocation.ts snow_liandao output/single-allocation-guarded/snow_liandao/plan.json output/single-allocation-guarded-verified --deep-control
```

本阶段只重新搜索涉及五项问题的四套方案；冰雪鹤道沿用上一轮已验证结果。所有新分配仍先在正常展示页下全量复核，不直接接入生产。

## 原码位保护验证结果

| 方案 | 比上轮多补齐 | 8105 字剩余 | 6638 交集剩余 | 原有首选退化 |
| --- | ---: | ---: | ---: | ---: |
| 冰雪兰道 | 1 | 16 | 7 | 0 |
| 冰雪鹤道 | 0 | 10 | 4 | 0 |
| 冰雪莲道 | 1 | 2 | 2 | 0 |
| 冰雪鹮道 | 2 | 3 | 1 | 0 |
| 冰雪键道 | 1 | 18 | 7 | 0 |

本轮五项全部补齐：兰道「𫗧」、莲道「幪」、鹮道「檗、𬀩」、键道「嵇」。累计安全新增由 60 增至 65 个「方案—字」首选，剩余 49 项。四套新分配在正常展示页下复核全部 32335 项原有首选，均没有增加码长或失去首选；鹤道沿用上一轮 8080 项通过结果，复用来源记录在相应输出目录的 `reused-from.json`，不冒充本轮重跑。

四套搜索实际最多只用到一层修复，均未触及每字试案数量上限；本次收益来自显式保留原码位排序，并非扩大搜索深度。六项搜索回归测试、构建和格式检查通过。完整分配、保护目标和逐键验证在 `output/single-allocation-guarded/` 与 `output/single-allocation-guarded-verified/`。

剩余 49 项在本轮已观测图内都存在容量瓶颈；这是受限候选图内的结论，不是完整引擎无解证明。下一步应补查新增冲突分量中尚未覆盖的合法路径与候选边，优先关注莲道「囹、罨」及鹮道「㮾、桹、罨」。生产尚未接入实验分配，读音改道、词语排序、学习、双版本 Mira 和性能仍需在生产接入前验证。

## 新增分量闭包补查

探查器新增可选参数 `<已有图> <最新汇总> <输出根目录>`，允许从上一轮已补充的图继续检查新进入分量的字，不再每次从最早候选图重建。针对莲道与鹮道的五项剩余，本轮分别补查 13 字的 21 条前缀、18 字的 24 条前缀；莲道新增「捋 lli（第 7 候选）、lwi（第 76 候选）」两条等长候选边，鹮道没有新增边。

莲道「囹」通过新的连锁分配获得首选，正常展示页下全量复核 8093 项原有首选，退化为零。莲道规范字剩余由 2 降至 1，GB2312 与规范字的 6638 交集也只剩「罨」。其他四套分配不变并复用上轮验证，来源写在输出目录的 `reused-from.json`；累计安全新增为 66 项，剩余 48 项。

| 方案 | 8105 字剩余 | 6638 交集剩余 | 本轮新增 |
| --- | ---: | ---: | --- |
| 冰雪兰道 | 16 | 7 | 无，复用 |
| 冰雪鹤道 | 10 | 4 | 无，复用 |
| 冰雪莲道 | 1 | 1 | 囹 |
| 冰雪鹮道 | 3 | 1 | 无，补查未新增 |
| 冰雪键道 | 18 | 7 | 无，复用 |

`audit-single-allocation-capacity.ts` 将剩余分量的每个已枚举前缀分为图内边、增加原码长、固顶占用、未观察、未完整输入、词语首位或候选不可见等原因；出现无法解释的可见候选漏边会失败。莲道「罨」和鹮道「㮾、桹、罨」均无未观察的合规前缀，也没有不受固顶约束却因 100 项截断而不可见的目标。四个分量分别为 6 字、5 个可分配码位；除增加原最短码长的路径外，未纳入的合法前缀全部被其他固顶首选占用。

这四项在「当前已枚举合法路径、固顶保持、原有字最短码长不增加」约束下有明确的容量缺口，单纯扩大同范围候选扫描或重新排序不能全部补齐。该结论不扩展为整个输入引擎无解：路径来源若仍有遗漏，或将来允许调整固顶／原码长约束，需重新计算。下一步应先核对路径来源是否完整，再讨论是否需要改变约束。

复现示例：

```powershell
bun scripts/experiments/probe-single-allocation-candidates.ts snow_liandao output/single-allocation-expanded/snow_liandao/graph.json output/single-allocation-guarded/summary.json output/single-allocation-closure
bun scripts/experiments/search-single-route-allocation.ts snow_liandao output/single-allocation-closure/snow_liandao/graph.json output/single-allocation-closure-search --guard-original
bun scripts/experiments/verify-single-route-allocation.ts snow_liandao output/single-allocation-closure-search/snow_liandao/plan.json output/single-allocation-closure-verified --deep-control
bun scripts/experiments/audit-single-allocation-capacity.ts snow_liandao output/single-allocation-closure-search/summary.json output/single-allocation-closure/snow_liandao/graph.json output/single-allocation-closure/snow_liandao/probe.json output/single-allocation-closure/snow_liandao/capacity.json
```

本阶段六项搜索回归测试、两个新增／修改脚本的构建和格式检查通过；实验仍未接入生产。

## 单字 bench 入口与口径

`bench-single-allocation.ts <schema_id> <计划JSON或-> [输出根目录]` 对 8105 个规范字及其中 6638 个 GB2312 交集字逐字查询最短首选路径；传 `-` 测当前生产，传计划则在隔离副本注入已冻结排序及原码位保护。每字候选路径按物理键数升序查询，第一次获得完整首选即为该已枚举路径集的最短值；中途已经上屏而只剩尾段的路径拒绝。每千字用独立会话复查，跨路线共用前缀必须返回完全相同的观测。

bench 启动时从当前单字词典重新生成普通码路，并补上当前固顶和直接上屏入口，与冻结输入逐条核对；发现漏码先保存 `route-audit.json` 并失败。这个核对可以发现生成数据更新造成的输入滞后，但不是独立证明生成器覆盖引擎所有可能路径。已核查的形辅短部件补码与 `shape_completion.single` 一致，不凭空添加超出生产规则的辅码。

报告分别列覆盖数、缺字清单、缺字频次、键数直方图、已覆盖字等权均值和字频加权均值。按词典全部读音寻找最短路径，主读音随逐字记录保留；加权频次使用冻结字频表，因此不宣称为常用读音下的真实输入均值。码长是首选出现前的物理键数，大写含 Shift；不包含确认空格、候选选择或翻页，不能当作完整上屏平均击键数。缺字不赋零分，条件均值明确仅针对已覆盖字。

本轮先完成 6638 交集剩余分量的补查，再冻结分配进入 bench。原始报告及逐码观测只保存在 `output/`，不将隔离试案混入当前生产 `reports/`。

## 优先处理 6638 交集后的停止条件

本轮继续补查兰道、鹤道和键道的新冲突分量，分别新增 18、1、19 条候选边。兰道与键道各补齐「奄、𪨰、𪾢」，其中只有「奄」属于 6638 交集；三套分配均经正常展示页全量验证，原有字零退化。莲道、鹮道复用上轮已验证分配。累计安全新增由 66 增至 72 项，规范字剩余 42 项；6638 交集剩余由 20 降至 18 项。

最后一轮闭包补查对兰道 63 字／99 前缀、鹤道 51 字／59 前缀、键道 78 字／118 前缀均未新增候选边。全部已枚举合规前缀均已查询；部分分量仍有前 100 候选中不可见的目标，不能宣称完整引擎绝对无解。交集中兰道「嵇、嵝」和键道「墼、蝼」属于这种有截断边界的分量；其他 14 项的审计没有这种截断缺口，容量缺口成立于现有路径集、固定槽保持和原有字最短码长不增的约束。路径生成器仍可能存在未知遗漏，因此也不把受限结论扩展为任意规则下无解。

交集剩余分别为兰道「嵇、嵝、厣、疫、罟、闱」、鹤道「厣、疫、罟、闱」、莲道「罨」、鹮道「罨」、键道「墼、厣、疫、罟、蝼、闱」。依用户关于收益有限时开始 bench 的指示，此处冻结分配，保留缺字和审计边界，不再扩大生产扫描上限。最新搜索与验证在 `output/single-allocation-6638-search/`、`output/single-allocation-6638-verified/`；最终闭包探查与容量逐项证据在 `output/single-allocation-6638-final/`，莲道、鹮道沿用 `output/single-allocation-closure/` 的容量证据。

单字 bench 对五套道系列使用上述隔离分配，对三套拼系列使用生产规则，所有方案串行测量。共同覆盖子集与按方案覆盖子集的均值分别输出，前者用来减少因缺字集合不同造成的对比偏差。它们都不计确认空格和选重，也都允许全部词典读音；本轮不据此发布 CKT v6 公式或布局综合排名。

## 八套单字 bench 完成结果

八套各 8105 字共 64840 项逐字测量完成，当前生成码路与冻结输入核对无漏码，跨路线前缀一致性及每千字独立会话检查通过。五套道系列采用隔离分配，三套拼系列使用生产规则；以下不是当前生产综合排名。完整逐字数据、缺字、频次与指纹保存在 `output/single-bench-current/<schema_id>/bench.json`，观测在同目录 `observations.jsonl`，汇总为 `output/single-bench-current/summary.md` 与 `summary.json`。

| 方案 | 8105 缺首选 | 6638 缺首选 | 共同6629字等权均码 | 共同6629字加权均码 |
| --- | ---: | ---: | ---: | ---: |
| 冰雪兰道 | 13 | 6 | 3.9525 | 1.5303 |
| 冰雪兰拼 | 0 | 0 | 4.2302 | 1.5442 |
| 冰雪鹤道 | 10 | 4 | 3.9246 | 1.5722 |
| 冰雪鹤拼 | 0 | 0 | 4.2296 | 1.5761 |
| 冰雪莲道 | 1 | 1 | 3.8169 | 1.5369 |
| 冰雪鹮道 | 3 | 1 | 3.7562 | 1.5182 |
| 冰雪键道 | 15 | 6 | 3.9392 | 1.5430 |
| 冰雪三拼 | 0 | 0 | 4.2136 | 1.5612 |

所有均码都只计首选出现前的物理键，不含确认空格、选重或翻页，允许词典全部读音。共同6629字子集在八套间固定相同，避免缺字分母不同；按各方案实际覆盖子集计算的均值也保留在原始汇总中。冻结字频中部分剩余缺字频次为0，所以加权覆盖100%并不等于字表覆盖100%。这轮完成最短首选码轨，不据此宣称完成实际上屏平均击键数或CKT v6。
