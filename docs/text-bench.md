# 冰雪赛文评测

在仓库根目录用 [Bun](https://bun.com/docs/installation) 运行，支持 Windows、macOS 和 Linux。网页、CLI 和机器人共用 TypeScript、Rust/Wasm 和 Rust 原生求解器。需要仓库中的原始词典和映射，无需部署输入法。网页只请求本机服务。

```sh
bun install --cwd scripts
bun scripts/text-bench.ts
```

打开 <http://127.0.0.1:3939/>，填入示例或粘贴赛文，勾选方案后评测。可用 `serve --port 3940` 更换端口，或用 `just text-bench` 启动。页面按句分组，共享原文的列位置，默认显示实际连打，可切换为含段尾确认的分段核算。可导出等宽文本和完整 JSON。文本中的 `_` 表示确认空格，大写计 Shift，`[2]`、`[3]`、`[8]`、`[9]`、`[0]` 表示第二至第六候选的选择键。标点在本仓回放中用于定位。

## 本地命令

```sh
bun scripts/text-bench.ts prepare --schemes "冰雪四拼,冰雪莲道"
bun scripts/text-bench.ts run --file scripts/text-bench-example.txt --schemes "四拼,莲道"
bun scripts/text-bench.ts run --file scripts/text-bench-example.txt --schemes snow_liandao --summary --json
```

省略 `--file` 时读取 UTF-8 标准输入，省略方案时选择冰雪四拼与冰雪莲道。保留文件尾换行。内置仓库评测模块的十套冰雪方案，暂未接入冰雪一拼和外部码表。

## 限额核验词语

默认使用快速模式，静态索引叠加已核验的单字和词语。需要在本机核验新赛文时，使用带 Lua 的小狼毫 x64 `rime.dll`，用环境变量 `RIME_DLL` 指定库路径，`RIME_SHARED_DATA` 指向有 `essay.txt` 和 `opencc/` 的目录。Windows 也能自动查找安装目录。Linux 的新版库可按 `.github/workflows/text-bench-rime.yml` 用对应版本的头文件编译兼容层，指定其路径。macOS 的实时核验尚未实测。静态模式不依赖原生库。

```sh
bun scripts/text-bench.ts serve --rime-words auto
bun scripts/text-bench.ts serve --rime-words auto --prewarm 四拼,莲道
bun scripts/text-bench.ts run --file scripts/text-bench-example.txt --schemes 兰道,鹮道 --rime-words auto
```

`--rime-words` 或环境变量 `BENCH_RIME_WORDS` 取 `auto` 时按各方案的实际切分逐词核验，每方案每次请求最多 512 个不同词。也可以传 1～512 降低上限，默认 0 关闭原生核验。网页默认快速估算，可在开始评测旁切换到「按赛文核验」。API 默认按服务端预算运行，机器人要跳过实时核验可传 `"fast": true`。客户端不能增大服务端预算。

「本轮核验 / 可核验词」对应 `audit.live / audit.eligible`，分子是本次已处理的不同普通多字词数，包含命中服务缓存的词。分母再加最终切分中仍未纳入本轮核验的普通多字词。已查后被重新切分掉的词也计入分子和分母。快速模式不生成核验计划，显示「—」。一个词可以对应多条编码，同词重复出现只计一次，不同方案分别计数。

「新查 / 缓存 / 冻结词」对应 `audit.fresh / audit.cached / audit.frozen`。三者之和为 `audit.words`，包括搜索过程中参与比较但未进入最终切分的词。新查按本次送入原生进程的不同词统计，底层仍可命中编码缓存。缓存仅计服务进程中已有的实测词，冻结词来自随仓库分发的实测表。单字另列在候选详情中。快速模式不启动 DLL，会复用同一服务之前的实测结果。需要复现无内存缓存的初始估算时，使用独立的 `run --rime-words 0` 进程。

1. 先做静态切分，对选中的普通多字词去重。预算足够时全部核验，超过预算时才按风险排序。选重加 8 分，三至四位小写字母码加 4 分，三字及以上加 2 分，有多条路径加 1 分。同分优先重复次数多的词。这是分配预算的经验规则，未校准为错误概率。重复请求从同一静态基线开始选词。历史单字实验见提交 `4427e82` 和冷存批次 `20261127T202610Z-947a840-a9104d/archive/output/oracle-comparison/对比结果.md`。
2. 按方案在独立进程和临时目录中部署，空用户词典、禁学习、词语模式。取回静态索引剪掉的读音、补辅和固定码。读取首页，逐键确认首选或实际选重键能提交目标，拒绝中途上屏。用后继键 `b` 探测能否顶屏。赛文器按按键成本从低到高核验，某词已有实测首选后，同首键且多花两键及以上的编码即使省去一次确认也无法胜出，候选详情会省略这些未查路径。独立采集冻结表时仍枚举全部路径。每方案串行写入按部署和库指纹隔离的缓存。单个服务进程还保留每方案最近写入的至多 4096 个词，变更部署后须重启。
3. 用本批观测替换对应词的静态路径，空结果也会撤销原预测。按优先无选重、再比较按键数的规则重新求解整篇文本。若出现新的普通多字词，继续用剩余预算补查，直到没有新词或达到上限。即使核验比例为 100%，也不代表枚举了未选中的替代词、派生快捷键或实际上下文边界。原生库出错时返回错误。正式成绩仍须走完整按键回放。

冻结词表由 `scripts/data/text-bench-probes.json` 枚举目标，原生采集器自动枚举编码。2026-12-20 使用小狼毫 0.17.4 空库与 [Linux librime 1.17.0 核验](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/50517300495) 交叉检查五套方案的 122 个输入，首页候选和实测路径一致。本轮另用本机空白词库核验冰雪鹤道「万元」「像这样」和冰雪四拼「佣金费率」，扩展后的清单共六套方案。下载最新工作流的 `text-bench-probes` 构件并解压后，运行 `bun scripts/experiments/freeze-text-bench-words.ts <解压目录>` 生成 `scripts/data/text-bench-words.tsv`。词表是冻结快照，词典或候选规则变化后需重采。个人词库和自定义补丁不参与核验。

首次使用会按宿主机的空闲 CPU 和内存并行建库，建议机器人上线前用 `prepare` 预热。索引放在 `output/text-bench/`，每套可能占数百 MB，生成时需额外临时空间和数 GB 内存。按源码、词典和配置的大小及修改时间区分缓存，更新输入后重启服务。建库在子进程中按首键分批处理，查询时只取当前赛文的候选，不保存用户赛文。

## 并行与进度

每 400 毫秒采样各逻辑核的累计空闲时间和总时间，用差值估算空闲核数，向下取整并限制在进程可用核数以内。比如 32 个逻辑核平均空闲 25% 时，约有 8 个空闲核。已运行的任务会继续执行，系统繁忙且队列中没有运行中的任务时仍放行一个。容器或虚拟机报告的 CPU 计数可能与实际配额不同。

评测使用可复用的 CPU 线程池，建库使用独立子进程。已就绪的方案优先评测，相同索引在同一服务内只构建一次。调度器留出约 1 GiB 系统内存，建库和启动原生进程分别按每套约 7 和 2 GiB 预留。已常驻的引擎只需为本次查询预留额外内存，与评测任务一样按每套约 1/3 GiB 估算。用环境变量 `BENCH_THREADS`、`BENCH_BUILDERS` 和 `BENCH_ENGINES` 分别调低评测、建库和原生核验的并发上限。原生核验默认沿用评测并发上限。

服务首次处理长文（至少 2048 个 UTF-16 码元）或核验新词时，在内存中建立共享词典索引。长文查询先用 8 MiB 位图排除不可能命中的词，可能命中时仍查精确索引。各线程最多缓存 65536 项静态结果，切换方案索引时清空，实测记录始终优先。核验新词只发送对应词典行，无需重建原有 SQLite 库。

`serve` 为各方案复用独立的 librime 进程，空闲 3 分钟后退出。核验结束时可用内存不超过 2 GiB 就释放当前进程，启动新进程前不足 3 GiB 时从最久未用的空闲进程开始逐个释放。`run` 在本批核验结束后立即释放进程。修改词典、方案或原生库后须重启服务。

机器人可用 `--prewarm 四拼,莲道` 指定常用方案，或用 `--prewarm all` 预热十套方案。开启原生核验后才可预热，默认按需加载。服务先监听，再按资源预算后台预热，空闲内存不足 3 GiB 时跳过。当同一方案收到请求时会等待正在进行的预热。预热不提交赛文、不写入实测词，也不代替 `prepare` 建立 SQLite 索引。

赛文器、5500 字、35752 字和生产单字评测的冰雪方案共用 `output/rime-deployments/` 下的编译快照。首次仍需完整部署。按方案和输入指纹区分版本，启动时复制到私有目录，逐文件校验摘要，通过后跳过重复部署。快照缺失或校验不通过时重新部署。候选会话、用户目录和正式回放保持隔离。长文只展开语料中的词和全部占码单字，单字评测仅在编码只服务一个目标字时允许命中后提前停止翻页，获胜的选重路径仍须实按确认。

网页按完成顺序更新分数，最终回放按选中顺序排列。普通 JSON 客户端无需改动。设置请求头 `Accept: application/x-ndjson` 可逐行读取 `progress` 事件和最终 `result`，失败时收到 `error`。进度中的 `phase` 依次可能为等待索引、建库、评测、完成（`waiting`、`building`、`running`、`done`）。

## 机器人接入

同机机器人收到消息后取出纯赛文与方案列表。用 `GET /api/schemes` 获取方案的 `id` 和 `name`。向 `POST /api/bench` 发送以下 JSON，设置 `Content-Type: application/json`。

```json
{"text":"你连着做，它就连着变。","schemes":["冰雪四拼","冰雪莲道"],"summary":true}
```

遍历 `scores`，用 `name`、`ours.mean`、`xiaozhu.mean`、`selections` 回复。任一均值为 `null` 时先报告 `missing`，此时键数只覆盖已编码部分。省略 `summary` 会另外返回实际连打对齐文本（`ours` 和 `xiaozhu` 共用）、分段核算文本 `segmented` 和 `results[].sentences[].tokens`。每个词提供原文、句内 Unicode 码点起点、编码、候选序号、两种口径的确认状态及按键数。界面和接口限制为 100000 个 UTF-16 单元，队列最多八个请求，队满返回 429。服务只监听本机，不含 QQ 登录、消息收发或公网鉴权。

## 算法与范围

- 以连续汉字段为边界，按仓库规则枚举最多十二字的词，使用全词典静态权重、固顶、首选后置、直接输出、结构略码和尾字键。动态规划区分后继小写字母、直出尾字键和其他键，按缺字数、选重次数、物理总键数依次择小。物理键数相同时优先用直出尾字键，再取较少的词数。已覆盖时绝不以多选重换短码。缺字用 □ 标记。
- 在选路时判断紧随其后的标点是否能顶屏。比如冰雪鹤拼「它的位置。」可打 `tai;ycqi.`，分号顶出「它」并直出「的」，句号顶出「位置」。`dyqio` 与 `;ycqi` 同为五键。换行和文件末尾仍需确认未上屏的候选。
- 连打汉字（`continuous`）用实际汉字按键除以汉字数，词元的 `space` 与 `keys` 均指连打。历史本仓分段（`ours`）沿用这条路径，额外计入独立输入每段需要的段尾确认，词元对应 `segmentSpace` 与 `segmentKeys`。小竹估算（`xiaozhu`）加上标点等非汉字按键，再除以全文码点数，词元对应 `botSpace` 和 `botKeys`。冰雪清韵按韵母完成状态和大写标点追加条件判断。去掉开头 BOM，CRLF 和 CR 统一为 LF，每个 LF 计一个字符零键。其余非汉字按一键估算，大写字母和需要 Shift 的标点另加一键，不模拟中英文切换或特殊符号输入。
- 离线模型只在生成的候选集内求最优，未运行真实 Rime 的 Lua 过滤、学习、实际后继键探测、词长直选和完整连接词路径。历史正式成绩应使用仓库原有的真实部署评测。小竹公式来自赛文复算，未经机器人源码验证。

用 `bun test ./scripts/text-bench.test.ts ./scripts/fixed-corpus/test/benchmark-replay.test.ts` 检查选重优先、顶屏、双口径和回放对齐。


## Rust 求解核心

赛文器沿用 Bun 线程池和 SQLite 索引。5500 字、35752 字正式长文在候选核验后，把纯汉字段和词表一次交给 Rust。Rust 建前缀树匹配各位置的候选，再按实际后继首键选择路径。重复段落共用切分结果，每个段落仍单独回放。含标点的段落、需要动态回调的候选或首键过多时沿用逐句求解。TypeScript 负责候选采集、librime 调用、调度和展示。

librime 每键都取完整候选页。只用到上屏文本的回放省略候选字符串转换。同一个查询缓存内，若上次字母码预览仍有效、已有候选且没有上屏，补一个字母或确认空格可沿用当前会话。切换方案、选项或独立回放会使预览失效。核验后重新求解时，工作线程只返回所需的核验请求和统计，最终一轮再传完整分词。

单字正式评测默认用 TypeScript 增量比较新增路径，分别保留编码、连打两轨的无选重最优和全局最优。首选优先、翻页和空格规则保持不变。强制指定 Rust 后端时仍可对照同一份 `scripts/lib/bench-core.rs` 中的两轨算法。

```sh
rustup target add wasm32-unknown-unknown
just benchmark-core
just benchmark-native
bun test ./scripts/bench-core.test.ts ./scripts/text-bench.test.ts ./scripts/fixed-corpus/test/benchmark-paths.test.ts ./scripts/fixed-corpus/test/single-route-cost.test.ts
```

默认 `SNOW_BENCH_CORE=auto` 依次尝试 Wasm、本机原生库和 TypeScript。`just benchmark-core` 和 `just benchmark-native` 分别预编译前两者，可按需选择。编译产物按源码摘要缓存在 `output/bench-core/`，原生库另区分平台与架构。设为 `wasm`（兼容 `rust`）或 `native` 时，指定后端无法加载会明确报错。设为 `ts` 可作对照。批量切分为段尾预留一个首键槽，最多支持 63 种首键。逐句 Rust 求解每位置支持 64 种首键，超过时使用 TypeScript 路径。短任务的跨语言调用有开销，不能从求解器耗时推算 Rime 采集耗时。

## 词模式实测候选

`scripts/data/text-bench-observed.tsv` 记录词模式复核过的单字路径，按方案和单字替换离线估算，网页可展开查看。清韵的「笕」用 `zj;[2]`，四拼的「龛」用 `kaoiu`，部件码 `ka1reoe` 在该快照排第五。选重时每个 `{PageDown}` 和最后的选择键各计一键。候选位置随部署和学习状态可能发生变化。

刷新快照时，在具备完整资源的隔离验证环境中，为十套方案分别预热索引，再逐个执行 `bun scripts/experiments/collect-text-bench-fallbacks.ts <schema_id>`，最后执行 `bun scripts/experiments/collect-text-bench-fallbacks.ts --merge`。输入为仓库 8000 字表中的离线未覆盖项、长赛文遗漏的三个字和四拼「龛」的复核路径。先检查前 13 页，未命中时扩到 101 页，逐条回放确认。此快照只供离线赛文器使用，正式评测继续独立采集。
