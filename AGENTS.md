# 冰雪拼音开发约定

## 通用约定

始终用中文回复。方案名称优先用全称，其次用简称，再次用完整 `schema_id`；不使用无 `snow_` 前缀的名称，引用代码或命令参数除外。

| 全称 | 简称 | schema_id |
| --- | --- | --- |
| 冰雪四拼 | 四拼 | `snow_sipin` |
| 冰雪三拼 | 三拼 | `snow_sanpin` |
| 冰雪一拼 | 一拼 | `snow_yipin` |
| 冰雪键道 | 键道 | `snow_jiandao` |
| 冰雪清韵 | 清韵 | `snow_qingyun` |
| 冰雪兰拼 | 兰拼 | `snow_lanpin` |
| 冰雪兰道 | 兰道 | `snow_landao` |
| 冰雪鹤拼 | 鹤拼 | `snow_hepin` |
| 冰雪鹤道 | 鹤道 | `snow_hedao` |
| 冰雪莲道 | 莲道 | `snow_liandao` |
| 冰雪鹮道 | 鹮道 | `snow_huandao` |

Markdown 每个段落、列表项各写一行，不按行宽硬换行；只在段落、列表项、标题、表格行、代码块之间换行。列表项的第二段空一行并缩进；代码块和 YAML 注释不受此限。

中文叙述统一使用直角引号「」，嵌套引用使用『』。代码语法的引号、输入方案实际输出的标点及其说明保留原字符。

## 目录与部署

外部方案子模块统一在 `deps/`：雾凇拼音为 `rime-ice`，英文词库为 `rime-easy-en`，部件全拼为 `rime-radical-pinyin`。首次克隆或更新依赖后运行 `git submodule update --init deps/rime-radical-pinyin`。

冰雪四拼与八套双拼的部件反查和笔画反查共用 `u` 和 `stroke` 标签。冰雪清韵用反引号和 `pinyin` 标签，并共用拼音反查。`lookup_pinyin` 显示读音。冰雪一拼不接入部件反查。

`radical_pinyin.schema.yaml`、`radical_pinyin.dict.yaml` 由子模块提供：本机软链指向原文件，发布、测试和 iCloud 同步时复制到方案目录根目录。不要手改或提交根目录副本。

```sh
bun scripts/link.ts link      # 幂等建立软链；新增文件后重跑，冲突确认后加 --force
bun scripts/link.ts unlink    # 还原成独立副本
bun scripts/link.ts sync      # 手动单向镜像到 iCloud，并重新打包
```

- Windows 优先读取 `RIME_USER_DIR`，未设置时查小狼毫注册表的 `RimeUserDir`。用户目录就是仓库时跳过同源链接。PowerShell 丢弃输出用 `$null`，禁止 `> NUL`。
- `~/.local/share/fcitx5/rime` 的 `snow_*.schema.yaml`、`snow_*.dict.yaml`、`snow_*.fixed.txt` 和 `lua/snow` 是本仓库软链，修改后只需重新部署，**不需要同步**；修改 Lua 后部署会重建状态并重新 `require`，无需重启输入法。
- iOS 元书方案位于 iCloud 的 `RimeUserData/rime-snow-pinyin`。iCloud 不跟随软链，`sync` 仅复制有变化的文件并清理已删除项；需要在 iOS 使用改动时手动运行。它还用系统 `zip` 替换 `~/Library/Mobile Documents/iCloud~com~ihsiao~apps~Hamster3/Documents/sync/rime-snow-pinyin.zip`，保留相对路径。Android 元书通过应用导入方案。
- `.gitignore` 排除的 `*.custom.yaml`、`*.userdb`、`build/`、`user.yaml`、`installation.yaml` 各自独立。保留用户数据，测试使用隔离目录。

## 开发脚本

在仓库根目录运行命令，依赖用 `bun install --cwd scripts --frozen-lockfile` 安装。脚本通过 `scripts/lib/paths.ts` 定位资源；显式传入的相对路径按调用目录解析。`generate-*` 生成数据，`export-*` 导出已有数据；公共逻辑、源数据、皮肤、实验工具分别在 `scripts/lib/`、`scripts/data/`、`scripts/skin/`、`scripts/experiments/`。

```sh
bun run --cwd scripts format          # 格式化 TypeScript 和 JSON
bun run --cwd scripts check:format    # 检查格式
bun run --cwd scripts typecheck       # 严格检查整个 scripts/，不生成 JavaScript
bun scripts/prepare-runtime-assets.ts # 从词典重建运行时索引
```

下表脚本用 `bun scripts/<脚本名>` 运行；`data/`、`lib/` 相对 `scripts/`，`output/` 为仓库根目录下被 Git 忽略的输出目录。

| 脚本与参数 | 输入与用途 | 默认输出 |
| --- | --- | --- |
| `generate-pinyin-dict.ts [输出文件]` | `data/tygf-pinyin.tsv` 与 `lib/character-pinyin.ts` 中固定版本的在线大字集拼音 | `snow_pinyin.dict.yaml` |
| `check-pinyin-dict.ts` | 离线检查单字词典全部读音在十一套发布方案中的完整音节编码，异常时退出失败 | 不写文件 |
| `generate-word-dicts.ts [base ext tencent] [--output-dir 目录 或 --check]` | 雾凇子模块 `deps/rime-ice/cn_dicts/` 与当前单字词典；省略词库名时生成三份 | `snow_pinyin.*.dict.yaml`；未确定读音写入 `diff/` |
| `generate-english-dict.ts [输入文件] [输出文件]` | 默认读取 `deps/rime-easy-en/easy_en.dict.yaml` | `snow_yingpin.dict.yaml` |
| `generate-stroke-dict.ts <输入文件> [输出文件]` | 外部三列笔画 TSV，格式见「笔画与地区字形」 | `snow_bihua.dict.yaml` |
| `generate-radical-codes.ts [输出目录] [--check]` | `data/radicals.tsv`、各方案拼写规则及 `data/jiandao-shape-elements.tsv` | `lua/snow/` 的 `radical_sipin.txt`、`radical_sanpin.txt`、`radical_sanpin_classic.txt`、`radical_jiandao.txt` |
| `annotate-words.ts <词表> [输出文件]` | 每行一个词，可带后续 TSV 列；优先查现有词典，缺词时调用注音库 | `output/annotated-words.tsv` |
| `export-user-dict.ts <用户词典快照> [输出文件]` | 读取 Rime 文本快照，按使用次数排序 | `output/user-dict.tsv`（词、编码、次数三列） |
| `export-character-codes.ts [输出文件]` | 冰雪四拼单字评测码表，需联网下载大字集拼音 | `output/character-codes.tsv` |
| `export-word-codes.ts [输出目录]` | 离线模拟冰雪四拼动态码长，导出评测与大竹查询码表 | `output/word-codes/` 下的 `simulated.txt`、`dazhu.txt` |
| `generate-yipin-tests.ts [输出文件]` | 从 `data/yipin-syllables.tsv` 每组固定取首条生成音节测试 | `output/yipin-tests.yaml.snippet`；审阅后合入 spec，不覆盖功能测试 |
| `align-fixed-with-sipin.ts [--check]` | 八套双拼按各自编码重算固顶、简码归属与占桶数据 | `snow_*.fixed.txt`、`lua/snow/sound_buckets.lua` 等生成文件 |
| `generate-shenyun-hints.ts [--check]` | 21×26 三套方案的单键声声空桶提示 | `lua/snow/shenyun_hints.lua` |

先用 `bun scripts/generate-word-dicts.ts --check` 只读比较三份词库，已知重建差异见 [固顶与词典说明](docs/fixed-candidates.md)。词典和辅助码生成默认更新仓库产物，审阅时指定临时路径，例如 `bun scripts/generate-word-dicts.ts base --output-dir /tmp/snow-word-dicts`；诊断文件随输出写入 `diff/`。注音逻辑在 `lib/word-pinyin.ts`，按需初始化且不写文件；`data/word-pinyin-overrides.tsv` 修正词语读音，`data/complete-pinyin-overrides.tsv` 修正 pinyin-pro 完整词库。

### 皮肤

`bun scripts/generate-skins.ts [输出目录] [--backend hamster|trime|chaoyue|all] [--trime-toolbar-width 按键总宽度dp]` 生成九组皮肤，默认 `all`，输出到调用目录的 `output/skins/{hamster,trime,chaoyue}/`。单后端直接写入指定目录；显式选 `--backend hamster` 且不传目录时，写入 iOS 元书的 `~/Library/Mobile Documents/iCloud~com~ihsiao~apps~Hamster3/Documents/Skins/`。Android 或审阅产物应显式指定目录，如 `/tmp/snow-skins`。

布局、配色、共用类型分别在 `scripts/skin/{layouts,palette,types}.ts`；元书、同文和超越后端分别为 `hamster.ts`、`trime.ts` 和 `chaoyue.ts`。

- 元书输出 iOS、Android 共用皮肤目录、亮暗预览 `demo.png` 和 `.cskin`；图标用 `{ ios, android }` 映射，打包使用 `fflate`。`.cskin` 内必须只有一个与皮肤同名的根目录。
- 同文每组输出一份 `.trime.yaml`，复用内置 `trime.yaml` 样式、安卓键表和新版工具栏。工具栏依次为菜单、常用语、剪贴板、编辑、中文、ABC、收起；菜单靠左，其余靠右。默认七键各 50 dp、总宽 350 dp；`--trime-toolbar-width 315` 对应各 45 dp。
- 超越主题通过 `bun scripts/generate-skins.ts output/skins --backend chaoyue` 生成。执行 `bun test ./scripts/fixed-corpus/test/chaoyue-skins.test.ts` 验证结构和静态交互，真机导入和操作另验，见 [超越皮肤](docs/chaoyue-skins.md)。
- `.github/workflows/release.yml` 分别打包 `snow-pinyin-skins-hamster.zip`（目录与 `.cskin`）、`snow-pinyin-skins-trime.zip`（主题文件）和 `snow-pinyin-skins-chaoyue.zip`（超越主题）。

桌面键位图使用 `tools/keymap-helper/` 的 Rust GUI，禁止恢复 WPF；修改后运行 `cargo test`、键位图回归和实际皮肤生成。颜色核心 `scripts/vendor/keymap-link-colors.js` 为上游快照，不手改。

### 实验工具

`scripts/experiments/` 需自行提供外部语料，不参与发布；输入约定见各脚本：`generate-sanpin-shortcuts.ts <词频表> [输出文件]` 生成冰雪兰拼简词候选，默认 `output/sanpin-shortcuts.tsv`；`frequency/derive-character-frequency.ts <语料目录> [输出文件]` 推导单字剩余词频；`frequency/resegment-word-frequency.ts <语料目录> <玲珑词表> [输出文件]` 重新分词。

## 版本与发布

版本唯一来源是 `lua/snow/snow.lua` 的 `snow.version`，不要手改 YAML 版本号。生成词典也从 `scripts/version.ts` 读取版本；词典头不支持 Rime `__include`。

```sh
bun scripts/version.ts 0.3.14   # 示例，按发布标签更新 snow.lua 和全部 snow_*.schema.yaml、snow_*.dict.yaml
bun scripts/version.ts          # 查看版本
bun scripts/version.ts --check  # 检查全部 YAML 版本；可再传入发布标签核对
```

发布前检查配套文档网站的教程、公共片段、导航和示例。仅在授权范围内更新对应的网站仓库，不使用维护者个人机器上的固定路径。

- 按功能、默认配置、快捷键、词库和皮肤变更更新教程、公共片段、导航与示例；输入统计放各方案的 `advanced.md`。暂不扩写实验性的冰雪英拼和冰雪注音；按实际发布包说明主包、番外、完整版和皮肤的安装方式，预览包只用于网页演示。
- 安装、皮肤、补丁文件入口、备份等通用说明集中到 `index.md`；方案逻辑（后置、调频、固定候选、词库、辅助码和笔画来源）、专用文件及按键说明放对应教程，共用内容通过 `components/` 引用。避免增加顶层页面，不维护统一的 `shortcuts.md`。
- 行为或示例变更后，用当前版本独立部署环境重建候选框模拟缓存，并核对网页预览包版本。文档仓库必须通过格式检查、网站构建及改动页面的链接、公共引用、候选显示、交互输入检查，才算更新完成。
- 开发脚本、统计设计和维护约定留在本仓库，网站按需链接，不复制实现细节。发布必须通过功能、词典和性能门禁，并核对标签与全部版本号一致。

## 笔画与地区字形

笔画反查和冰雪四拼、冰雪三拼、冰雪兰拼、冰雪鹤拼的笔画辅助码共用生成的 `snow_bihua.dict.yaml`，不要手改。各道系和冰雪一拼的部件辅助码、冰雪清韵的形码不使用此表。

在方案的 `*.custom.yaml` 选择字形来源，重新部署即可，无需重建词典：

```yaml
patch:
  translator/shape_sources: [G, T]
```

- 标签区分大小写，多个取并集；省略或 `null` 默认 `[G]`，`[]` 只保留无标签记录，无标签记录始终可用。全部标签为 `[G, H, T, J, K, N, V, M, S, B, U]`。
- 仅影响可用笔顺与辅助码提示，不影响普通拼音候选；原表未收录的字不做辅助码过滤。独立笔画方案也支持此配置。
- 原表为三列 TSV：单字、空格分隔的 `1`～`5` 笔画、逗号分隔的标签（可空）；横竖撇点折对应 `12345`。生成器校验记录、合并同字同笔顺标签，跳过并报告空笔画，输出如 `令\t34154HNTV`。
- 更新原表后运行 `bun scripts/generate-stroke-dict.ts /path/to/strokes.tsv [输出文件]`（默认 `snow_bihua.dict.yaml`），再按下节通过 CI 验证受影响的方案。
- 棱镜先用 `xform/[A-Z]+$//` 去标签，再映射按键；查询、排序、补全交给原生 table translator。`bihua.lua` 通过 `ReverseLookup("snow_bihua")` 读取完整编码，按候选词典语言名识别笔画候选，须在反查过滤器前筛选来源并修正补全提示，避免误筛共用段标签的冰雪清韵拼音候选。

## 测试

禁止在本机、WSL、Docker 运行 Mira 或 `bun scripts/test.ts`。先做静态、生成和语料检查，推送后只通过 GitHub Actions 验证真实候选。CI 构建并核验实际 librime 1.13.1／1.17.0；资产名称不能代替运行时证明。

按依赖范围选择验证；文档不跑 Rime，仅改候选测试只跑涉及方案和双内核。共享变更无法界定影响时扩大范围并说明原因；失败只补跑对应任务。发布通过完整功能和性能门禁。

日常开发和迁移不以 macOS 专属 CI 任务为完成条件。其余检查通过后无需等待 macOS 任务，也不因其排队、取消或平台专属失败单独补跑。如实报告 CI 状态，涉及共享代码的故障仍须排查。正式发布仍遵循完整门禁。

功能测试在 `spec/*.test.yaml`，由 CI 中的 `scripts/test.ts` 调用 Mira。失败只打印失败用例，完整日志见输出中的临时目录。性能测试由独立工作流执行。

```sh
bun scripts/check-pinyin-dict.ts     # 修改词典或拼写运算后离线检查音节编码
bun run --cwd scripts test:corpus    # 校验生成数据并运行固定语料测试
bun scripts/generate-gitee-readme.ts --check
```

### 音节校验与测试环境

`generate-pinyin-dict.ts` 写入前校验输入读音；`test.ts`、CI 和发布流程离线检查现有词典的十一套方案完整音节编码。`scripts/lib/pinyin-validation.ts` 依据 `../input` 的教程定义规则：四拼为声码＋1～2 韵码＋调码，三拼和兰拼为声韵调，键道、兰道、鹤道、鹤拼为声韵，莲道、鹮道将声调合入第二码，清韵为声码＋九键韵码，一拼为声介＋可省韵基＋四声标记。检查展开实际拼写规则与引用，保留完整音节的 `derive` 分支，跳过 `abbrev`、简码、顶功及字母伪音节；异常应修正来源或运算，不得放宽正则。

`test.ts` 的以下隔离措施不得省略：

- 精简源目录：只复制 `git ls-files -co --exclude-standard` 文件，排除本机词频等私有文件，避免 mira 每次复制整个仓库。
- 每方案的 `default.custom.yaml` 只启用被测方案，保留必要的全局热键补丁，避免部署全部方案。
- 每个 mira 独立 `TMPDIR`：它启动时会删除固定的 `$TMPDIR/mira`，共享目录会互相破坏。
- 每方案独立编译缓存，先复制 `cache/`，结束后写回更新文件。带 patch 的部署会改写方案缓存，词典重建也会竞争。

排查时先缩小到一个方案、一个部署、一个用例，保留该部署内必要的学习前置步骤。对照上游与本分支的实际布局、候选顺序和内核版本，按 [上游集成说明](docs/upstream-integration.md) 复核。

### 用例约束

- 断言只可用 `cand`（元素含 `.text`、`.comment`）、`preedit`、`commit`；`assert` 被包进 `return (...)`，只能写表达式。临时探查可用 `error(...)`；未加引号的值中，空格后的 `#` 会成为 YAML 注释，改用 `tostring(#cand)` 等写法。
- `has()` 扫全部候选；断言首页时用 `page()`（`page_size` 为 6）。要求首选时直接断言 `cand[1].text`。固定词每类只测一例，整表校验直接比对 `snow_*.fixed.txt`，不照搬教程清单。
- **造词断言 `cand[1]`，不要断言 `commit`**：末尾两个空格会把缓冲内容上屏，无法据此判断是否入库。
- 同一 `deploy` 的各 `send` 共享用户词典，输入缓冲、菜单和临时开关只在同一个 `send` 内继承。原始词频断言放 `popping` 且排在上屏用例之前；动态码长、自动造词、缓冲造词等写词典用例放独立部署（`encoding` / `buffered` / `schema_userdb`）。例如上屏「冰雪」后，它会迁到短码，原码首选随之变化。

### 按键反馈延迟

`bun scripts/benchmark-latency.ts [方案]` 用带 librime-lua 的 `rime_api_console` 测量，默认每场景 30 轮；依赖 Bun、`scripts/` 依赖及已初始化的部件子模块。控制台从 PATH 查找，可用 `--console` 指定。用例在 `scripts/data/latency-cases.ts`，覆盖查词、反查、补码、翻页、退格、顶屏、缓冲造词和连续输入；冰雪一拼发送完整按下／松开事件，首轮校验首页候选或上屏结果。

```sh
bun scripts/benchmark-latency.ts --ci  # 十一套方案全部场景，至少 200 轮，统一预算
bun scripts/benchmark-latency.ts jiandao --case '^dense-prefix$' --rounds 200 --max-p99-ms 50
bun scripts/check-latency.ts output/latency/report.json  # 复查已保存报告
```

方案参数可省 `snow_` 前缀；`--case` 为场景正则；`--output-dir` 默认调用目录的 `output/latency/`，同名文件覆盖；`--ref` 测历史版本，源码和子模块按该引用取，驱动与用例仍用当前代码。共享数据目录须包含 `opencc/`，可用 `--shared-data` 指定。

- **环境与口径**：冻结源码，十一套方案串行，各场景独立临时目录、编译副本和空用户词典，不用本机补丁或缓存；同场景各轮共享学习结果。不能与 mira、其他基准或网站构建并行。常驻控制台每次只发一键，计时到完整候选页和只读 `print schema list` 屏障返回，包含 IPC、候选惰性生成、控制台序列化和解析，不含界面、硬件、部署、断言与落盘；另测 100 次空请求作参考，不扣除开销。
- **采样**：首轮 `first` 与后续 `repeat` 分开，首轮不等于清空系统页缓存后的冷启动。分位数用 nearest rank；30 轮时每位置 29 个重复样本，发布至少 200 轮时每位置至少 199 个。
- **统一预算**：`scripts/lib/latency-budget.ts` 的 `LATENCY_BUDGET` 要求有效反馈 P50 < 10 ms、P95 < 25 ms、P99 < 50 ms；各场景及按键位置 P99 < 50 ms，首次最大反馈 < 100 ms。顺序方案计全部事件，一拼计并击末次松开和非并击操作。不得按方案放宽、删除离群值、重跑择优，或用低耗时按下／松开事件稀释分布。
- **输出与 CI**：仅写输出目录的 `samples.jsonl`、`report.json` 和控制台日志，不回写文档。按方案、场景、位置、按键类型、首轮／重复轮统计分位数、最大值和超过 16/50/100 ms 的次数。超时、部署或控制台失败、按键处理或 Lua 错误、首轮结果不符、预算超限均失败，超限前先保存报告。`.github/workflows/latency.yml` 固定运行环境，在 Actions 摘要展示指标和失败项，缺报告时提示查看日志，并上传原始构件；push、PR、发布共用，`release.yml` 必须通过 `needs: [functional, latency, keymap-helper, chaoyue]` 等待全部发布门禁成功。CI 摘要显示各项上限与最慢实测值的差，余量低于上限的 20% 时提示关注，达到上限即失败。

## Lua 开发

适用于 `lua/snow/` 自写组件；`calculator.lua` 的外来函数库不强求。

### 结构与语法

- 文件顺序：头注释（`-- xxx处理器`＋一句说明）→ 按需 `local snow = require "snow.snow"` → `---@class XxxEnv: Env` → 组件表 → `return`，各部分空行分隔。`statistics.lua` 头注释另含用户用法和各量说明。
- 组件表用 `processor` / `segmentor` / `translator` / `filter`，不用 `this`、`select`；多组件分别命名并 `return { a = a, ... }`。translator 也用表＋`init` / `func`；配置在 `init` 读入 `env`，空 `init` / `fini` 省略。
- `env` 类型用本模块名＋`Env`（如 `ShapeFilterEnv`），所有 `---@param env` 引用本模块类，无扩展字段则用 `Env`；不借用其他模块的类。局部变量和字段用 snake_case。
- 参数固定为 processor `(key_event, env)`、translator `(input, segment, env)`、filter `(translation, env)` 和 `tags_match(segment, env)`。
- 不定义全局变量／函数；辅助函数用 `local function`，外部需要的挂组件表。所有方案共用 Lua 状态；动态求值用专用环境表 `load(chunk, name, "t", env)`，不写 `_G`。
- 2 空格缩进，无 tab、行尾分号和多余条件括号；`require "x"` 不加括号。字符串默认双引号，含 `"` 时才用单引号；字符串操作用 `input:sub(...)` 等方法调用。
- 只有 `nil`、`false` 为假；空字符串、0、空表均为真。分别用 `s == ""`、`#list == 0`、`next(map) == nil` 判空，`not value` 仅判断真假或缺值。`a and b or c` 仅在 `b` 不为 `false` / `nil` 时可作条件表达式，否则写 `if`。

### 生命周期

- filter 必须用 `tags_match` 限定段（通常 `abc`，反查再加 `pinyin`）；按开关／配置生效的 `unicode`、`special` 也在这里判断。
- `notifier:connect` 结果存入 `env`，`fini` 必须 `disconnect()`，避免跨方案累积回调。
- `fini` 调用 `snow.release_db` 释放词典，将 `Memory`、`ReverseLookup`、`Component.*` 等 C++ 对象置 `nil` 后 `collectgarbage()`；普通 Lua 表无需手动清空。

### lua 的三处坑

- **代理码查询必须走 `snow.prepare`，不要自行 yield**：`table_like.lua` 补入的空格、`?`、`~` 会虚增 quality，`snow.prepare` 同时修正 quality 和 `_end`。
- **`fini` 不可读 `env.engine.schema`**：切换时它已指向新方案。`snow.get_db` / `release_db` 按方案名引用计数，须在 `init` 把名字存入 `env`，`fini` 使用保存值；否则旧库 `LOCK` 无法释放，同步报 `already held by process`。
- **`LevelDb(name)` 会被 Rime 当用户词典同步**：键须为 `编码 \t词`（编码后有空格，恰好一个 `\t`），值须为 `c=… d=… t=…`；错误格式会被丢弃或归零。合并取同键 `c` 的最大值，跨设备计数应含 installation_id 且只增不减，见 `statistics.lua`。

### 输入统计

修改前先读 [docs/statistics.md](docs/statistics.md)，修改后按其「验证方法」检查两个不变式；spec 不含统计用例。

- 新写的直接上屏一律调用 `snow.commit_text`；`engine:commit_text` 不触发 `commit_notifier`，会漏记字数并把按键带入下一次上屏。
- 顶屏、略码等「触发键属于下一词」的上屏，须在上屏前设 `snow.handover`，上屏后恢复 `nil`。非缓冲 popping 的 `confirm_current_selection()` 即上屏，必须在 confirm 前设置。

### 类型检查

自写 Lua 须无 lua-language-server 的 strict 警告，含 `no-unknown`。VS Code 只检查打开过的文件。以下示例适用于安装了 LuaLS 的 POSIX shell，在临时目录中保存全量检查结果。

```sh
check_dir="$(mktemp -d)"
echo '{"diagnostics.groupFileStatus":{"strict":"Any","strong":"Any"},"diagnostics.disable":["lowercase-global"]}' > "$check_dir/luarc.json"
lua-language-server --check="$PWD" \
  --configpath="$check_dir/luarc.json" --checklevel=Warning --logpath="$check_dir/luals" --check_format=json
```

末行给总数，详情在 `$check_dir/luals/check.json`。常见类型陷阱如下。

- `snow.get_db` 锁冲突时可返回 `nil`，持有字段标 `LevelDb|nil`，使用前判空。
- 0 起始索引表标 `table<integer, string>`，不用 `string[]`；索引须为 integer，数字字符用 `s:byte(i) - 48`，不要用返回 `number?` 的 `tonumber()`。
- 动态字符串键表用 `---@type table<string, string>` 标注，含字面量表及先建空表再填充的情况。
- 分支分别赋字面量和 `x:sub(...)` 可能触发 LuaLS 的 `no-unknown`，加注解也无效；改成 `x = cond and "" or x:sub(1, -2)`。

## 方案专用约束

### 简拼棱镜

冰雪键道和冰雪三拼共用 `snow_jiandao_jianpin`，两者英数字母的声母必须一致：辅音为该字母，元音为 `x`，三拼只在键道字母码后补轻声 `o`。不可让棱镜同时兼容两套声母，否则会改变简拼候选归属。修改字母规则时保持一致或拆棱镜，并同步修改棱镜 algebra 和 `snow_sanpin.fixed.txt` 的「字母」段。

冰雪兰道和冰雪兰拼共用 `snow_landao_jianpin`。改动前分别核对两套布局的实际字母码和候选，不跨布局照搬按键。

### 冰雪一拼的功能并击

功能并击最多三键，不新增四键并击。`jkl`、`uio`、`m,.` 分别输入 `itj`、`itjf`、`itjh`；`jio` 与 `Control+b` 均切换缓冲，再次操作关闭。不提供 Unicode 码点输入，候选 Unicode 注释仍可用 `Control+q` 切换。

### 布局与五辅键
- 冰雪兰道、冰雪兰拼：冻结 `10aaf1dda23f` 无调 21×21，形辅序 `12/231/23`、调辅序 `12/213/21`，见 [docs/landao.md](docs/landao.md)。
- 冰雪鹤道、冰雪鹤拼：冻结 `FINAL_M2_D2_CGX` 无调 21×26，形辅序 `12/12/24`、调辅序 `21/12/21`，见 [docs/hedao.md](docs/hedao.md)。
- 冰雪莲道：冻结 `T2121-WSX4-G8-M15-NV-QR` 带调 21×21，形辅序 `21/231/14`，见 [docs/liandao.md](docs/liandao.md)。
- 冰雪鹮道：冻结 `T2126-QAZ7-M15-RP34-ER` 带调 21×26，形辅序 `21/12/42`，见 [docs/huandao.md](docs/huandao.md)。
- 经典冰雪键道、冰雪三拼保留经典实码、二简先行。固顶表的「# 630」是历史段名，包含 105 个声辅单字和 525 个声辅辅槽，二字词按资格分配，允许留空。通用资格及功能偏好覆盖八套双拼，须按各自编码独立生成。
- `shapeKeysByMeaning` 按「折横撇竖点」，`toneKeysByTone` 按「一二三四轻」，禁止无语义的 `slotKeys`。21×26 为 `AEUIO ↔ IEUAO`，21×21 为 `AVUIO ↔ IVUAO`，必须通过 `42310` 与往返回归。抽象形辅用 `scripts/lib/auxiliary-semantics-core.js` 转换。
- 五套 21×21 按一简→105 个声辅字→普通声韵二码分配，一简不加功能倍率，单字只用本字本读音权重，见 [docs/fixed-vocabulary.md](docs/fixed-vocabulary.md)。三键简词唯一归属，标准四码二字词及其补辅保留。单字 `[` 使用待确认「是→上」、补辅撤销及顶屏，不接原生学习；易记入口边界见 [docs/easy-shortcuts.md](docs/easy-shortcuts.md)。

改映射时同步代数、固顶、简码归属、字母数字、空桶提示、连接索引、部件提示、导航、键位图和候选测试。上游功能先理解语义，再按本地布局重推，遵循 [docs/upstream-integration.md](docs/upstream-integration.md)。

经典两套的声母飞键和双韵拼写都参与占桶。只有低频兜底读音时保留简词首选和单字候选，拼系按 `1` 可筛单字部首。声声补辅、字位导航与退格边界见 [单字固顶选字原则](docs/fixed-candidates.md)。修改后同步校验 `lua/snow/sound_buckets.lua`，不得手改生成表。
## 组件顺序

十一套方案的共有组件遵守相同的相对顺序，明确列出的例外由回归测试单独验证。以下四段以冰雪四拼的完整 `engine` 为例，其他方案按各自的组件和继承关系核对。

### processors 顺序

```yaml
  processors:
    - lua_processor@*snow.statistics*processor
    - lua_processor@*snow.schema_menu*mode_guard
    - ascii_composer
    - lua_processor@*snow.keymap*shortcuts
    - lua_processor@*snow.shape_processor
    - lua_processor@*snow.abbreviation
    - lua_processor@*snow.select_character
    - lua_processor@*snow.popping
    - recognizer
    - lua_processor@*snow.schema_menu*processor
    - lua_processor@*snow.keymap
    - lua_processor@*snow.code_navigator
    - lua_processor@*snow.user_dict
    - lua_processor@*snow.history*processor
    - lua_processor@*snow.ascii_guard
    - key_binder
    - lua_processor@*snow.editor
    - speller
    - punctuator
    - selector
    - navigator
    - express_editor
```

`popping` 通过前置守卫（非 release / alt / ctrl / caps，当前段带 `abc`）并命中顶屏规则后，会调用 `env.engine:process_key()` 从链顶重投并返回 `kAccepted`。处理器需要的键命中本方案 `speller/popping` 的 `accept` 时，通常须放在 popping 前；否则默认放后。若故意靠大写转小写重投触发，则必须放后。

| 必须满足 | 原因 |
| --- | --- |
| `statistics` 第一 | 看到被其他组件吃掉的每个键；除并击末次松开外返回 `kNoop`，按 `ascii_mode` 跳过全局／临时西文，靠 `snow.redispatching` 去重 |
| `schema_menu*mode_guard` < `ascii_composer` | 单击绑定中西文切换的 Shift 时先清理选单内部编码，组合键和实际模式切换交给原生处理器 |
| `shape_processor` < `popping`、`key_binder` | 五套 21×21 和冰雪四拼按此顺序。冰雪一拼对应 `combo_popping`。辅助码键可触发顶屏；四拼 `1` 还被绑为定位；一拼完整音节后任何小写字母都会顶屏 |
| `abbreviation` < `popping` | 大写略码不能先被转成小写 |
| `select_character` < `popping` | `[`、`]` 命中标点大写顶 |
| `popping` < `recognizer` | 顶屏规则先处理普通编码，避免识别器提前截获按键 |
| `popping` < `editor` | 清韵靠大写元音的 `strategy: append` 转小写重投补码，放前会让小写元音直接补码 |
| `user_dict` < `key_binder` | `Control+bracketleft` 可能被后续绑定解释为 Escape；上移／下移分支落空也须返回 `kAccepted`，防止清空整句 |

- 十一套方案的 `code_navigator` 均在 `recognizer` 之后，紧邻 `user_dict` 之前。八套双拼的 `select_word_length` 在 `select_character` 后、`popping` 前。
- 冰雪一拼按 `keymap*shortcuts` → `schema_menu*processor` → `selector` → `chord_composer` 处理候选和并击，保留 `select_character` 与 `user_dict`，使用 `combo_popping`。改动须验证选词键和完整的并击按下、松开序列。
- 21×26 三套方案先处理主码，`shape_processor` 位于 `user_dict` 与 `history*processor` 之间。冰雪鹤拼的导航须为有对应单字的部首入口放行。

疑似失效的小写功能须连大写一起测。检查重投、段标签和导航前后候选时，使用隔离的 CI 部署。特殊键用 `{bracketleft}`、`{Control+bracketleft}` 等写法。
### segmentors / translators / filters 顺序

```yaml
  segmentors:
    - ascii_segmentor
    - matcher
    - abc_segmentor
    - affix_segmentor@schema_menu
    - affix_segmentor@stroke
    - affix_segmentor@pinyin
    - punct_segmentor
    - fallback_segmentor
  translators:
    - punct_translator
    - lua_translator@*snow.schema_menu*translator
    - script_translator
    - table_translator@stroke
    - table_translator@radical
    - script_translator@pinyin
    - lua_translator@*snow.buffered
    - lua_translator@*snow.datetime
    - lua_translator@*snow.statistics*translator
    - lua_translator@*snow.number
    - lua_translator@*snow.unicode*translator
    - lua_translator@*snow.calculator
    - lua_translator@*snow.history*translator
  filters:
    - lua_filter@*snow.placeholder
    - lua_filter@*snow.bihua
    - reverse_lookup_filter@lookup_pinyin
    - reverse_lookup_filter@lookup_sipin
    - lua_filter@*snow.fix
    - lua_filter@*snow.shape_filter
    - lua_filter@*snow.single_auxiliary_priority
    - lua_filter@*snow.postpone
    - uniquifier
    - simplifier
    - lua_filter@*snow.special
    - lua_filter@*snow.unicode*filter
```

- 分段时先匹配专用入口。冰雪一拼没有笔画和拼音反查段，冰雪清韵用 `pinyin` 段共用反查。
- 翻译时按方案选择主翻译器和简拼路径。21×21 的声辅辅候选由 `sbb_candidates` 处理，21×26 共用 `snow_shenyun_common.yaml` 的 `shenyun` 翻译器。冰雪一拼只保留标点、方案菜单、主翻译器和统计翻译器。
- 过滤时 `bihua` 在反查过滤器前。冰雪四拼和冰雪一拼的 `uniquifier` 紧邻 `simplifier` 之前，八套双拼先简化再去重。冰雪清韵用 `qingyun` 处理形码，不接这两个组件。
- 21×26 的两个 `shortcut_priority` 分别处理基础候选和连接结果，保持 `shortcut_priority` → `postpone` → `connector*filter` → `shortcut_priority`，不要合并。
改 preedit 的 filter 必须在 `uniquifier` 前：`UniquifiedCandidate::preedit()` 恒返回首个被合并候选的 preedit，包装器上的修改会丢失；`comment` 不受影响。

### 一致性自查

修改任一组件段落后，在仓库根目录运行以下检查。它读取完整 YAML、解析根级继承、逐对核对共有组件的相对顺序，并检查上述例外的位置。若引入 `engine` 补丁，先扩展检查以解析补丁后的实际顺序。组件缺席与否仍需结合方案功能测试核实。

```sh
bun test scripts/fixed-corpus/test/scheme-regressions.test.ts
```

## 交付分支与发布资源

以下约定用于本 fork 的交付工作。
`main` 保留完整研究历史、原 README、语料和评测报告。`send_prepare` 是日常开发分支，从 `send` 建立，后续改动正常追加提交，不为保持单提交而反复 amend 或强推。`send` 是面向上游 PR 的发送分支，保持相对上游 `main` 只有一个提交；仅在明确整理或同步发送版本时，将 `send_prepare` 的累计改动压缩更新到 `send`，不因日常开发自动改写它。两条分支只保留运行代码、方案、必要资源、生成器、回归测试及当前使用文档；辅助工具保留源码与独立算法测试，使用说明见 `docs/tools.md`；语料、探针大数据、生成报告、缓存和编译产物留在 `main` 或外部输入目录，不改写本仓库 `main`。

冻结布局码表与公共词典是生产输入，继续跟踪；`lua/snow/brackets/*.txt`、`lua/snow/connectors/*.txt` 从词典重建，只随安装包分发。临时产物放在被忽略的 `output/`，不要重新提交研究数据。

README 以上游正文为底，补充番外方案及叠加安装说明。`README_CN.md` 由 `bun scripts/generate-gitee-readme.ts` 生成，不单独编辑。更改语义时同步生成器、产物、文档和测试。`justfile` 提供定向生成任务。
主包五套、extra 六套，full 合并十一套可独立安装，皮肤按元书、同文、超越三个前端分包，鸿蒙方案保持完整专用包；CI 向 fork 的 GitHub/Gitee 发布同一批八个 ZIP，见 [docs/release.md](docs/release.md)。版本只通过 `scripts/version.ts` 修改，沿用上游最新标签。每次推送前执行 `git swap auto`，仅推送 fork 的显式 GitHub/Gitee SSH 地址，验证两端提交一致；未经授权不向上游推送、创建 PR 或发布。

每次发布或补传完整版后，本地固定保留 `output/release-packages/snow-pinyin-full.zip` 一份，须与两端正式附件的 SHA-256 一致；新包核验成功后替换旧包并清理本次临时副本，不保留历史 full 包。CI 发布后也须下载并完成这一步，不能以 CI 工作区或构件留存代替本地文件。

正式发布前获取并核对上游最新标签。只发布到本 fork，不改动上游仓库或作者的网站。试包指定独立输出目录，避免覆盖已核验的正式包。

```sh
bun test ./scripts/package-release.test.ts ./scripts/package-chaoyue.test.ts ./scripts/publish-gitee-release.test.ts ./scripts/workflows.test.ts
bun scripts/package-release.ts --output-dir=output/package-review
```
