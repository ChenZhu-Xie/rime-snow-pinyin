# 冰雪赛文评测

在仓库根目录用 [Bun](https://bun.com/docs/installation) 运行，支持 Windows、macOS 和 Linux。网页、CLI 和机器人共用 TypeScript 求解器。需要仓库中的原始词典和映射，无需部署输入法。网页只请求本机服务。

```sh
bun install --cwd scripts
bun scripts/text-bench.ts
```

打开 <http://127.0.0.1:3939/>，填入示例或粘贴赛文，勾选方案后评测。可用 `serve --port 3940` 更换端口，或用 `just text-bench` 启动。页面按句分组，共享原文的列位置，切换口径时保留分词。可导出等宽文本和完整 JSON。文本中的 `_` 表示确认空格，大写计 Shift，`[2]`、`[3]`、`[8]`、`[9]`、`[0]` 表示第二至第六候选的选择键。标点在本仓回放中用于定位。

## 本地命令

```sh
bun scripts/text-bench.ts prepare --schemes "冰雪四拼,冰雪莲道"
bun scripts/text-bench.ts run --file scripts/text-bench-example.txt --schemes "四拼,莲道"
bun scripts/text-bench.ts run --file scripts/text-bench-example.txt --schemes snow_liandao --summary --json
```

省略 `--file` 时读取 UTF-8 标准输入，省略方案时选择冰雪四拼与冰雪莲道。保留文件尾换行。内置仓库评测模块的十套冰雪方案，暂未接入冰雪一拼和外部码表。

首次使用会按宿主机的空闲 CPU 和内存并行建库，建议机器人上线前用 `prepare` 预热。索引放在 `output/text-bench/`，每套可能占数百 MB，生成时需额外临时空间和数 GB 内存。按源码、词典和配置的大小及修改时间区分缓存，更新输入后重启服务。建库在子进程中按首键分批处理，查询时只取当前赛文的候选，不保存用户赛文。

## 并行与进度

每 400 毫秒采样各逻辑核的累计空闲时间和总时间，用差值估算空闲核数，向下取整并限制在进程可用核数以内。比如 32 个逻辑核平均空闲 25% 时，约有 8 个空闲核。已运行的任务会继续执行，系统繁忙且队列中没有运行中的任务时仍放行一个。容器或虚拟机报告的 CPU 计数可能与实际配额不同。

评测使用可复用的 CPU 线程池，建库使用独立子进程。已就绪的方案优先评测，相同索引在同一服务内只构建一次。调度器留出约 1 GiB 系统内存，额外建库任务按每套约 7 GiB 估算，并保守预留在建任务后续的内存增长。可用环境变量 `BENCH_THREADS` 和 `BENCH_BUILDERS` 分别调低评测和建库并发上限，例如两者都设为 1 时每类任务各自串行。

网页按完成顺序更新分数，最终回放按选中顺序排列。普通 JSON 客户端无需改动。设置请求头 `Accept: application/x-ndjson` 可逐行读取 `progress` 事件和最终 `result`，失败时收到 `error`。进度中的 `phase` 依次可能为等待索引、建库、评测、完成（`waiting`、`building`、`running`、`done`）。

## 机器人接入

同机机器人收到消息后取出纯赛文与方案列表。用 `GET /api/schemes` 获取方案的 `id` 和 `name`。向 `POST /api/bench` 发送以下 JSON，设置 `Content-Type: application/json`。

```json
{"text":"你连着做，它就连着变。","schemes":["冰雪四拼","冰雪莲道"],"summary":true}
```

遍历 `scores`，用 `name`、`ours.mean`、`xiaozhu.mean`、`selections` 回复。任一均值为 `null` 时先报告 `missing`，此时键数只覆盖已编码部分。省略 `summary` 会另外返回两份对齐文本 `ours`、`xiaozhu` 和 `results[].sentences[].tokens`。每个词提供原文、句内 Unicode 码点起点、编码、候选序号、两种口径的确认状态及按键数。界面和接口限制为 100000 个 UTF-16 单元，队列最多八个请求，队满返回 429。服务只监听本机，不含 QQ 登录、消息收发或公网鉴权。

## 算法与范围

- 以连续汉字段为边界，按仓库规则枚举最多十二字的词，使用全词典静态权重、固顶、首选后置、直接输出、结构略码和尾字键。动态规划对每个位置保留下一键为小写字母和其他键的两类后缀，按缺字数、选重次数、物理总键数、词数依次择小。已覆盖时绝不以多选重换短码。缺字用 □ 标记。
- 本仓码长为汉字段按键总数除以汉字数，计 Shift、选重和必要确认，段尾非即时上屏需确认。小竹估算沿用同一路径，将可由标点顶屏的确认空格扣除，加非汉字键数后除以全文码点数。冰雪清韵按韵母完成状态和大写标点追加条件判断。去掉开头 BOM，CRLF 和 CR 统一为 LF，每个 LF 计一个字符零键。其余非汉字按一键估算，大写字母和需要 Shift 的标点另加一键，不模拟中英文切换或特殊符号输入。
- 离线模型只在生成的候选集内求最优，未运行真实 Rime 的 Lua 过滤、学习、实际后继键探测、词长直选和完整连接词路径。历史正式成绩应使用仓库原有的真实部署评测。小竹公式来自赛文复算，未经机器人源码验证。

用 `bun test ./scripts/text-bench.test.ts ./scripts/fixed-corpus/test/benchmark-replay.test.ts` 检查选重优先、顶屏、双口径和回放对齐。
