# 当前简码体系下的后置字桶复筛

本轮旧复用会话的显式筛选及连续输入省键成绩已撤回。运行 `49016778015` 的冰雪鹤道 `gif ` 在小批独立／复用审计中均输出「工业区」，长批复用却输出「高峰期」；证据见 `scripts/data/connector-session-drift.json`。抽样一致不能证明长批复用可靠。原始数据保留排错，旧报告不能用于定案、合入或发布；独立功能测试结果与这些研究成绩分别处理。

本轮以 `2b7c25e7ba040115c54c2abe3d95dcacdf02b0e7` 的生产资源为基线，重新审查八套双拼的单字 `[` 与三套 21×26 大写连接。研究工具和请求保存在分支 `research/connector-buckets-current`；新字只进入实验候选池，不因本文件或生成器运行而写入生产字桶。

## 候选与输入

`scripts/data/connector-review-roles.json` 保存 148 个审阅字及明确读音。历史部分来自第八批冷存的 `output/connector-study-v2/design.json`，先核验批次总索引绑定的详细清单摘要，再核验该文件 SHA-256；来源提交未知，不以归档提交冒充实验来源。当前配置与本轮新增的补语、关系语素、构词后缀分别记录，不继承旧前置标签、旧布局或声笔参考频率。的／了保留现有尾字键。

使用 `multidomain-v1` 冻结的 18 领域 35752 字和原 5500 字对照，读取本轮四份系统词库。完整词竞争使用本词本读音的词库权重，同词同读音重复取最大值；候选对手不局限于语料里出现的词。首轮请求覆盖普通一至五码、单字至六码的首选与空格确认，以及核心一至二码的短连接。连接解析层级优先于字桶顺序，单字核心与二字核心不得混淆。

## 复现

```powershell
just connector-review-prepare --corpus <冻结corpora.json的路径> --out output/connector-review
just connector-review-check-model output/connector-review
bun test scripts/connector-review.test.ts scripts/connector-review-fixture.test.ts scripts/probe-requests.test.ts
```

初次枚举后发现三套 21×26 的部分两码核心只属于二字词声声空桶，不对应任何单字读音。完整准备器已将这类核心纳入；已有请求无需重跑，用 `--exclude-requests scripts/data/connector-review-probes.json --out output/connector-review-complete` 生成仅含缺口的增量请求，并用完整模型分析两批采集的并集。首批 863826 条、补采 11740 条，各在两个内核分别执行；零条目的方案无需重复启动。

`--corpus` 必须显式提供，按 `scripts/data/multidomain-lock.json` 核对摘要；没有语料时不能悄悄使用同名新文件。研究模型记录规范化为 UTF-8／LF 后的生产 YAML、fixed 与 Lua／TXT 指纹。准备操作只读词库、写研究输出，不部署 Rime。

请求分别冻结为 `scripts/data/connector-review-probes.json` 与 `connector-review-supplement-probes.json`，提交后通过「单字首选隔离诊断」工作流按方案运行，设置 `source=fork`、`connector_review=true`。该工作流合并两份请求，保留末尾空格，不自动追加前缀。采集器链接已核验的两个 librime，核对实际加载库的版本、路径与摘要，每键读取菜单，记录首屏、累计上屏与预编辑；原生学习关闭。本机不执行采集器或 Mira。

最初的仅末尾取菜单采集不符合逐键合同，后续复用采集又出现真实漂移，二者全部退出评分。当前采集器为每条完整请求创建、销毁独立会话，每键读取菜单；完整片段内部保留正常连续输入状态。先做独立会话正反序抽样，再将批量中的相同请求与审计逐项比较；原生驱动同时记录实际 sessionMode，禁止复用。新事实单独放在 `output/connector-review-isolated/`，不挪用旧事实填洞。

下载构件后，保持每份 observations 与其 manifest 位于同一目录：

```powershell
just connector-review-analyze --directory output/connector-review --samples output/connector-review/samples --runtime 1.17.0 --calibrate-only
just connector-review-analyze --directory output/connector-review --samples output/connector-review/samples --runtime 1.17.0
just connector-review-report output/connector-review
```

分析器要求 `per-key-menu-v1`、`sessionPolicy=isolated-per-request` 和正反序独立会话核验，拒绝旧复用数据、不同生产资源、不同内核或互相矛盾的重复采集。正式筛选前必须复现现有菜单首选及可复现的默认回退；有不一致时先修正模型，不能继续输出看似精确的选优成绩。单字与任意完整核心的默认回退分别记录，保留原候选继承的固顶标记。`--schema` 可分别处理方案；原始采集与内核结果不得混为一份。

两个内核若覆盖了不同片段，先取两份报告 `excluded` 的并集保存为字符串数组，再分别用 `--exclude-segments <并集.json>` 重算，不能直接比较不同文本上的总键数。报告记录字库与语料摘要，`changedEntries` 列出全部改变的首选入口，提案探查同时包含这些入口的预览和确认请求，不能只验证收益词。

对双方局部最优不同的方案，先用 `--evaluate-proposal` 将同一提案放回两个内核重算，再显式指定汇总报告映射：`just connector-review-report <研究目录> <映射.json>`，映射格式为 `{ "snow_jiandao": { "1.17.0": "<共同提案的交叉报告.json>" } }`。不覆盖原始局部最优报告；汇总 JSON 记录实际采用的每份报告路径。经典冰雪键道本轮采用 1.13.1 的「（是、们）→（上、边）」共同提案，其 1.17.0 交叉报告在 `analysis-1.17.0-cross-113/`。

## 筛选口径与迁移边界

先做显式确认口径的短核心筛选：普通路径及连接都以真实采集的确认结果计键，Shift 和空格计入成本，首选路径优先。按完整片段重新分词求最小成本，重叠词不能重复累计收益。普通基线未完整覆盖的片段统一排除，不能靠新连接填补缺测字后虚增覆盖率。两轮逐键贪心邻域包含增删、换桶、合桶与独立默认字对照，不宣称全局最优；只有总收益为正且全部 19 组样本非退步的候选才保留。全部样本参与此门槛，5500 对照不冒称未见语料的泛化成绩。

显式确认成绩只是筛选依据，不能称为连续流净省键。正式迁移还需验证真实后继顶屏边界、单字与多字长核心、桶遮挡、选重与撤销，以及重新联合分配后的普通短码和连接归属。默认追加是独立策略，须观察无匹配时的真实核心，不能按一简名单或本字独立频率机械替换。现有 `[`「是→上」语义与大写默认字，在没有足够证据时保持原样。任何采样结果不等于任意个人词典下的行为保证。

本轮已明确允许单字 `[` 的其他后置字参与竞争，研究无需冻结「是→上」；`--review-bracket-default` 也对其独立默认字作邻域对照，未得到正收益时保留原字。首选会改变的入口必须逐一验证，不能用「旧词仍在候选中」替代首选验证。混桶可能改变用户已经记住的 `n[`、`y[` 等入口，应在最终迁移说明中明确列出。

结果、候选提案和指纹写入 `output/connector-review/`。只有完成迁移验证后才同步 `config/connector-trial.json`、连接索引、固顶和简码归属、文档及回归；不直接用研究 JSON 覆盖生产配置，也不因研究任务自动发布新附件。

## 2026-12-13 验证进度

五套 21×21 的试验提案均已通过双内核完整方案测试：冰雪兰道 `49016854817`、冰雪兰拼 `49016859402`、冰雪莲道 `49016863363`、经典冰雪键道 `49016867649`、经典冰雪三拼 `49016871773`。这些是独立 Mira 用例的功能结果，不等于重新筛选已定案或本轮性能门禁通过。

旧研究中全部改变入口、长码以及完整片段的采集也复用了会话，相关排名推断及省键成绩均不再作为生产证据。三拼与键道的部分长码不对称曾在原配置复现；新一轮仍须用独立会话确认，不能用「原有」直接免除检查。旧原件不删改，`output/connector-review-complete/RETRACTED.md` 标明撤回原因。

语料总量保持 18 领域 35752 字加原 5500 字对照，共 41252 汉字；19 组都参与筛选，不是未见语料测试。已有研究工具、候选池与词库指纹继续使用，但候选事实须重新采集。三套 21×26 的普通路径补采及旧连续回放任务已停止，防止继续生成不可定案的数据。

`prepare-connector-normal-batch.ts` 按短码优先增量查询；仅当同一个未测编码的每个目标词，都已有新一轮独立会话的真实完整上屏路径或其分词组合，且成本不高于该编码的原始键长时才裁剪。证明逐项写入 `normal-<runtime>/proof.json`；仍有任何可能改善的未测路径时不输出完整模型，也清除旧轮残留模型。在途请求只影响调度，不算已完成。每个内核独立裁剪与分析。

连续输入在固定分词后实测后继边界，并独立回放整个片段。`compare-connector-flow.ts` 要求新会话策略、与报告 SHA-256 匹配的完整回放证明、同一原文与片段集合，逐领域比较，有领域退步则失败；保留单个片段的损失，不把净收益说成每句话都更省。当前尚无新策略下可用于定案的省键结果。
