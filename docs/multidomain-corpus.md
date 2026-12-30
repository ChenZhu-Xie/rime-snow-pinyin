# 多领域长文语料 v1

本批已下载并冻结：35752 汉字、18 个领域、390 个独立原始条目。它是均衡主题与文体的研究测试集，不是实际日常输入频率的随机样本。十个内部方案的完整采集、独立逐段回放与 CKT v6 领域敏感性分析结果见 [多领域实测与敏感性分析](multidomain-ckt-v6-evidence.md)。

## 文件与复现

仓库根目录下 `output/multidomain-v1/texts/` 是按领域分开的可读正文；`corpora.json` 是正式输入，包含原文、原始条目 ID、原文偏移、来源家族、文体、简化字文本及每个汉字段的所属文档。`raw/` 是固定版本下载件，`originals.json` 保留入选条目的完整上下文，`audit.json` 保存统计与重复检查。以上研究载荷由 VerySync 原生同步，不把第三方语料正文提交到 Git。

Git 中的 `scripts/data/multidomain-sources.json` 固定下载地址、版本和原始文件 SHA-256；`scripts/data/multidomain-lock.json` 固定正式语料 SHA-256。原 `output/append-generalization/corpora.json` 及旧批次保持原身份。

```powershell
# 首次复现需要 Python 的 regex，以及既有 opencc-js@1.0.5。
python scripts/experiments/prepare-multidomain-corpus.py --download
python scripts/experiments/freeze-multidomain-corpus.py
bun scripts/experiments/benchmark-multidomain.ts --check output/ckt-v6-multidomain-v1
```

`--resample` 只供本地研究时复用候选池，不是下载后的首次复现入口。冻结脚本会更新锁文件，正式评测前应确认它与 Git 版本一致；不允许为了接纳变化后的正文擅自重写已有批次的 scope。

## 人工质量保证的范围

这些来源的人工工作不同，不能统称「所有正文均由专家逐句审校」。本次额外进行了确定性格式检查、领域关键词与文体限制、去重和助手抽样审阅，并记录了剔除规则；没有声称本次聘请人工逐篇复审，也没有由模型改写或生成正文。

| 来源家族 | 汉字 | 上游人工工作及局限 |
| --- | ---: | --- |
| NaturalConv | 6900 | 人工采集的主题驱动多轮对话；有话题种子，不是随机私人聊天记录。官方旧下载入口已跳转，采用 Hugging Face 固定版本镜像并保留许可。 |
| LCSTS | 6856 | 只取验证集人工相关性评分为 5 的正文，不取摘要。该评分针对摘要与正文的关联，不是全文事实核验。 |
| C³ | 6491 | 汉语考试中的人工命题对话与混合文体正文；存在教学语言和考试材料偏向，不使用题目选项填充。 |
| CSL | 5749 | 按中文核心期刊目录筛选的中文论文摘要，作者撰写、期刊编辑出版；自然标注而非逐篇新增人工标注，专业术语较多。 |
| CrossWOZ | 3987 | 人工 Wizard-of-Oz 任务对话，用于出行和餐饮；北京地点和服务问答较集中，不冒充自由闲聊。 |
| CMRC 2018／Wikipedia | 3576 | 专家在百科段落上标注问答，取正文而不是问题；人工问答标注不等于全面纠正文风与百科错误。同篇文章最多入选一次。 |
| JEC-QA／AGIEval | 1984 | 司法考试法律情景题干；来源于人工命题，属于考试案例而非现行法条说明，不包含可能错误的选择项。 |
| DuReader | 209 | 仅用人工答案字段，排除检索网页与 `fake_answers`；不是医疗或办事建议的事实验证来源。 |

来源说明：[C³ 论文](https://arxiv.org/abs/1904.09679)、[NaturalConv 论文](https://arxiv.org/abs/2103.02548)、[LCSTS 发布机构](https://icrc.hitsz.edu.cn/info/1037/1141.htm)、[CSL 官方仓库](https://github.com/ydli-ai/CSL)、[CrossWOZ 官方仓库](https://github.com/thu-coai/CrossWOZ)、[CMRC 2018 论文](https://aclanthology.org/D19-1600/)、[JEC-QA 官方仓库](https://github.com/thunlp/jec-qa)、[AGIEval 数据镜像](https://github.com/ruixiangcui/AGIEval)、[DuReader 官方仓库](https://github.com/baidu/DuReader)。C³ 与 NaturalConv 明确限非商业研究；其他来源按各自发布条件使用，不把代码许可证自动视为所有底层文本的统一许可。

## 分层与约束

| 领域 | 汉字 | 独立条目 |
| --- | ---: | ---: |
| 日常交流与情绪 | 1976 | 22 |
| 生活办事与问答 | 1987 | 23 |
| 工作协作与事务 | 2000 | 21 |
| 购物消费 | 1975 | 21 |
| 旅行交通 | 2007 | 21 |
| 学习教育 | 1977 | 22 |
| 科技数码软件 | 2002 | 20 |
| 财经经营 | 2008 | 23 |
| 社会公共事务 | 1953 | 22 |
| 体育运动 | 1959 | 20 |
| 影视音乐文化 | 2018 | 22 |
| 叙事与故事 | 1988 | 21 |
| 历史人文 | 1999 | 21 |
| 自然科学地理 | 1995 | 21 |
| 健康医疗 | 1970 | 21 |
| 法律案例与规则 | 1984 | 25 |
| 居家住房维护 | 1974 | 23 |
| 饮食餐饮 | 1980 | 21 |

每条贡献 60～120 汉字，取原文连续完整句子或对话轮次。固定种子按哈希取样；来源优先级按文体适合性预先制定，不读取任何方案编码或成绩。NaturalConv 同一话题原文下的多个对话不重复取样。每个来源家族不超过 20%，当前最大 19.30%。没有酒店评论，也没有以标题填充正文。

原文始终保留；输入仅通过 OpenCC 1.0.5 的 tw→cn 转换简化字，共 8 条发生变化，汉字数不变。随后按非汉字断开，连续汉字段最长 80 字，沿用旧长文口径；原文中的英文、数字、标点不计入本轮纯汉字成绩。

归一化汉字五字片段 Jaccard 超过 0.25 的样本不允许冻结；最终内部及相对旧 5500／36235 字均无超过 0.15 的条目对。此结论只针对该近重复诊断，不代表语义、常用搭配或共享新闻事件完全不重复，也不等于跨来源独立性。

相对最初设计的明确限制：健康与科技中包含学术摘要，法律是考试案例，餐饮与旅行偏服务对话，叙事来自考试正文。未使用专门的翻译平行语料，但百科等文本的原生语言未逐条确认，因此不能宣称已经严格证明翻译比例低于 10%。领域标签存在交叉；抽样不是现实输入占比估计，后续需要按领域和文体做敏感性分析。

## 多域评测入口

在评测机的仓库根目录运行 `pwsh -NoProfile -File scripts/experiments/run-multidomain.ps1`。当前默认最多并行三个工作进程，结果写入 `output/ckt-v6-multidomain-v2/`。默认按 `config/benchmark-schemes.json` 运行十四套冰雪方案，另包括声笔小鹤和使用静态码表的小鹤音形。十五套 Rime 方案需独立回放，冰雪一拼尚未接入。用 `-Schemes` 显式指定范围，汇总只包含本轮实际选择且通过回放的方案，定向命令见[辅助工具](tools.md)。下文十方案批次是历史记录；当前源码和布局发生变化后须使用新输出目录，不能把当前结果标为历史布局复现。

引擎依次查找 `RIME_DLL`、仓库下的 `output/bench-transfer/engine/rime.dll` 和小狼毫安装记录。共享数据优先使用 `RIME_SHARED_DATA`，省略时使用 DLL 同目录下的 `data/`。请确认该目录含 `essay.txt`，并确保数据与引擎版本匹配。显式路径无效时会在采集前停止，避免误用另一套安装。相对路径以启动目录为准。

## 十方案运行与结果使用

复现原十方案串行批次时显式指定范围、并发数和输出目录。已有结果的输入指纹发生变化时请另选目录。

```powershell
pwsh -NoProfile -File scripts/experiments/run-multidomain.ps1 -Parallelism 1 -OutputBase output/ckt-v6-multidomain-v1 -Schemes "sipin,oc21-shape,oc21-tone,qingyun,rc26-shape,rc26-tone,liandao,huandao,classic-shape,classic-tone"
```

输出 `output/ckt-v6-multidomain-v1/`，只运行冰雪四拼、冰雪兰道、冰雪兰拼、冰雪清韵、冰雪鹤道、冰雪鹤拼、冰雪莲道、冰雪鹮道、冰雪键道、冰雪三拼。计算口径保持先最少选重再最少按键，计实际边界、末段确认、选重与翻页；使用同一枚举算法，不宣称穷尽所有可能路径。长文保持词模式；此前单字清韵的单字模式要求不套用到长文。

每方案完成后执行独立全文片段重放，汇总前验证十份重放结果、语料身份、路径片段及覆盖。缺测必须单列，不能直接把不等覆盖的均码排名解释成优劣。保存每领域的覆盖、选重、按键与一至四字及五字以上词数，分别报告领域宏平均和全文合并均值。CKT v6 的候选比例需要留一领域和文体敏感性检查；本批不预设 3:4:2:1 必然正确。

64 GiB 机器首轮先用串行入口验证隔离与内存峰值后，可按方案独立并行两路运行；`progress.json` 记录串行调度器的当前采集 PID、工作集和采样峰值，进度日志保存于各方案 stdout。十个方案实测单进程工作集峰值不超过 `2 GiB`，整批 `output/ckt-v6-multidomain-v1/`（含 `cache`、`compiled` 与全部明细）实际占用约 `1.21 GiB`（在 5～10 GiB 预留范围内）。

Git 管代码与哈希，VerySync 管语料及运行载荷。同步须同时包含新语料目录、新批次的 `cache`／`compiled`、和转移引擎；`.verysyncignore` 已将全局 `(?d)cache` 收窄为根目录 `(?d)/cache` 与旧批次缓存，以保持新批次 `output/ckt-v6-multidomain-v1/cache` 的原生 VerySync 双向同步。未确认同步完整时先运行 `--check`，不能用旧语料替代缺失的新语料。
