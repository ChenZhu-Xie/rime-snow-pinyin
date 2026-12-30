# Repository operating rules

## Upstream integration

- Learn the intent of each upstream change instead of copying its literal keys or code.
- When an upstream feature depends on a keyboard layout, remap its initials, finals, tones, auxiliary keys, empty slots, and candidate behavior to the equivalent semantics of this repository's current layouts.
- Before accepting an upstream encoding change, measure collisions or vacant-code usage in both layouts and add regression coverage for the locally adapted behavior.
- Keep generators, generated artifacts, documentation, and tests synchronized with every semantic migration.
- Follow [`docs/upstream-integration.md`](docs/upstream-integration.md) when upstream and fork behavior diverge. Treat the Mira/librime version as an experimental variable, first reduce the failure to one schema, one deploy, one case, and compare an exact upstream checkout with the fork before changing schema or Lua routing.
- Upstream tests provide scenarios and target characters, words, or sentences, not ready-made local input strings or candidate expectations. Re-derive every migrated test from this repository's current schema, auxiliary order, physical key mapping, vacant slots, and candidate behavior.
- Candidate tests must express the actual contract: use `cand[1]` for a required first choice, and test continued presence separately only when upstream promises it. A passing broad `page()` assertion does not prove ranking alignment.

## 冰雪兰道与冰雪兰拼

- 经典冰雪键道、冰雪三拼保留经典编码与二简先行规则。`# 630` 段包含 105 个声辅单字位和 525 个声辅辅词位，经典两套的声辅辅只选二字词，无合格候选时留空。通用资格与功能偏好修复覆盖八套双拼，并按经典实码重生成、独立验证。五套 21×21 的单字 `[` 统一使用待确认「是→上」、补辅撤销与顶屏，不接入原生学习，不接入六套现行布局的易记跨标准码让位名单，见 [docs/easy-shortcuts.md](docs/easy-shortcuts.md)。

- 两个生产方案共用冻结的 `10aaf1dda23f` 无调 21×21 布局，形辅序 `12/231/23`、调辅序 `12/213/21`，SS／SSB／SBB 联合唯一去重。来源、空桶与验证见 [docs/landao.md](docs/landao.md)；更改映射时同步固顶、简码归属、自适应「×是」、部件提示、字位导航、键位图和候选测试。

## 冰雪鹤道与冰雪鹤拼

- 两个生产方案共用冻结的 `FINAL_M2_D2_CGX`「冰雪神韵·21×26 FINAL_M2_D2_CGX · v7稳健辅序」，形辅序 `12/12/24`、调辅序 `21/12/21`。来源、空桶与验证见 [docs/hedao.md](docs/hedao.md)；更改声韵映射时同步固顶、字母桶、连字索引、简码归属、空桶提示、键位图和候选测试。

## 冰雪鹮道

- `snow_huandao` 使用冻结的 `T2126-QAZ7-M15-RP34-ER` 带调 21×26 布局，声调合入第二码；其他规则复用冰雪鹤道。来源、十韵组、空桶口径与生成验证命令见 [docs/huandao.md](docs/huandao.md)。
- 形辅序为 `21/12/42`；声声空桶按标准二字词辅序的反序逐字取两辅至六码。ABA／ABAU 与补辅沿用 21×26 混合入口，不引入 21×21 声辅字／声辅辅词；新学习库为 `snow_huandao_qaz7_m15_rp34_er`。更改映射时同步代数、字母桶、固顶、简码归属、连接索引、空桶提示、导航、键位图和候选测试。

## 冰雪蝉道

- snow_chandao 使用 T2330-COL10-M11-D1-RP75 带调 23×30 布局，按鹮道飞码结构处理大写连字和空桶，形辅序为 21/21/13。分号和斜杠参与声韵编码，逗号和句号只在有效韵位作韵，其余位置顶屏追加标点。生成与验证见 [docs/chandao.md](docs/chandao.md)。

## 冰雪莲道

- `snow_liandao` 使用冻结的 `T2121-WSX4-G8-M15-NV-QR`「WSX四列 QR列同列闭环型 2debfa94」带调 21×21 布局和纯形辅序 `21/231/41`；其余逻辑沿用冰雪兰道。声声空桶按反序 `12` 逐字取两辅至六码；SS／SSB／SBB 联合去重，三键以内按归属回收重复简词，标准四码二字词及补辅保留。来源、空桶口径和验证命令见 [docs/liandao.md](docs/liandao.md)。

## 冰雪竹道与冰雪竹拼

- 两套方案冻结 `cde16cd0e256 [C1]` 无调 23×23 布局，形辅序 `12/231/23`、调辅序 `12/213/41`。`;`、`/` 编码声韵，Shift 补韵用 `:`、`?`。改动时核对 115 个声辅字、575 个声辅辅位、空桶、字母、换辅及两套独立学习库，见 [docs/zhu.md](docs/zhu.md)。

## 冰雪柳道

- `snow_liudao` 使用冻结的 `T2323-WSX5P-G9-M14-D1`（`ec5d877c3915`）带调 23×23 布局，是冰雪莲道的扩域方案；`;`、`/` 参与声韵编码，不作「的／了」尾字直出。沿用 `AVUIO` ↔ `IVUAO`、纯形辅 `21/231/41` 和声声空桶反序 `12`，按本布局独立生成简码。Shift 符号 `:`、`?` 用于三字以上补韵；独立学习库与生成验证命令见 [docs/liudao.md](docs/liudao.md)。

## 五辅键语义

- 五套 21×21 方案的「声辅」统一为 105 个声辅单字。道系列取首位形辅，拼系列优先取一至四声，轻声键在轻声字和点起笔字间联合择优，无合格调读的槽按同键首笔补齐；冰雪兰道、冰雪兰拼、冰雪莲道先分「声辅辅」再分 SS／SSB；二字词优先，冰雪兰拼空槽允许通用三四字词按声₁调₂调₃补位，排除的／了结尾，所有三键简词唯一归属。经典两套先分二简词，再分声辅辅二字词，通用资格和功能偏好修复按经典实码重生成。一简字及声笔字在其他单字路径让位；简词仅在声声空桶四码及更长补辅路径让位，标准四码二字词及其补辅保留。少量经过审阅、稳定且高频的标点快捷入口可以让标准路径让位，名单由 `scripts/generate-easy-shortcuts.ts` 生成，见 [docs/easy-shortcuts.md](docs/easy-shortcuts.md)。生成、选词、空槽与字表见 [docs/shengbi.md](docs/shengbi.md)。

- 机器可读映射必须分开命名：`shapeKeysByMeaning` 始终按“折、横、撇、竖、点”排列，`toneKeysByTone` 始终按“一、二、三、四、轻”排列；禁止使用无语义的 `slotKeys`，也不要用 `auxiliaryKeys` 表示有序映射。
- 单字分配只用上游本字本读音的一字词权重，声笔系列频率仅作历史参考。一简不加功能倍率；五套21×21统一按一简→声辅→普通声韵二码分配，声辅同频按前置→自由位置→后置排序，有限位置偏好与读音边界见 `docs/fixed-vocabulary.md`。
- 单独或批量调整可顶三码／声辅辅（SBB）简词时，须通过增补 `scripts/data/general-fixed-vocabulary.txt` 与 `scripts/lib/functional-vocabulary.ts` 驱动重算，禁止手改 `snow_*.fixed.txt`；选词兼顾前置搭配、词频与标准四码避重码收益（优先缓解被高频词压在次选的词，优于标准四码本就首选且同桶无高价值二／四字词竞争的实词），排除廉价短路径组合及专名／领域词，并核对八套双拼联动影响；可用只读工具 `bun scripts/audit-sbb-candidates.ts`（`just audit-sbb`）定向或全槽排查更优候选，详见 `docs/fixed-vocabulary.md`「简词白名单增补与替换准则」。
- 两个序列必须互相映射，并满足“按折横撇竖点观察声调”为 `42310`。标准 21×26 是 `AEUIO` ↔ `IEUAO`，标准 21×21 是 `AVUIO` ↔ `IVUAO`。
- 上游 benchmark 的 `entry.tone` 是 `toneKeysByTone`。`snowshape` 的抽象符号必须通过 `scripts/lib/auxiliary-semantics-core.js` 转成物理形辅键，不能把 `entry.tone` 的字面顺序当作折横撇竖点。
- 历史方案 ID、`auxiliaryClass` 及其中的 `AEUIO`／`AVUIO` 只表示键集类别，不是有序映射；不得据此批量改名。新增或迁移映射必须通过五辅语义往返和 `42310` 回归测试。

## 分支与发布资源

`main` 保留完整研究历史、完整版 README、语料与评测；`send_prepare` 从 `send` 建立，日常改动正常追加提交，不反复 amend 或强推。`send` 面向上游 PR，保持相对上游 `main` 只有一个提交，仅在明确整理或同步发送版本时压缩 `send_prepare` 的累计改动。两条交付分支只保留运行代码、必要资源、生成器、回归测试和当前文档，辅助工具保留源码与独立算法测试，见 [docs/tools.md](docs/tools.md)。同步交付分支到 `main` 时保留研究文件、实验命令及完整 README。`README_CN.md` 由生成器同步。

主包五套、extra 十套，full 为十五套完整合并；三前端皮肤共用，不分番外，鸿蒙方案保持专用完整包。CI 向 fork 的 GitHub／Gitee 发布同一批八个 ZIP，见 [docs/release.md](docs/release.md)。本地试包指定独立输出目录，不覆盖已核验的正式 full；每次正式发布后固定保留 `output/release-packages/snow-pinyin-full.zip`，与两端附件 SHA-256 一致，不保留历史 full 包。

运行时索引通过 `bun scripts/prepare-runtime-assets.ts` 重建；`send` 的 `lua/snow/brackets/*.txt` 和 `lua/snow/connectors/*.txt` 只随安装包分发，`main` 保留原有快照。鸿蒙十款主题通过 `bun scripts/generate-skins.ts output/skins/chaoyue --backend chaoyue` 生成，结构及静态交互由回归测试验证，真机导入与操作另验，见 [docs/chaoyue-skins.md](docs/chaoyue-skins.md)。

## Releases

- Release work targets only this fork: GitHub `ChenZhu-Xie/rime-snow-pinyin` and Gitee `xie-chenzhu/rime-snow-pinyin`. Never push to `rimeinn/rime-snow-pinyin` or modify the upstream author's website repository unless the user explicitly puts it in scope.
- Before every release, fetch and inspect the upstream repository's tags.
- Always use the upstream repository's latest tag as this repository's release tag, keeping the latest tag number exactly aligned with upstream; never invent or independently increment a version number for local changes.
- Before Git operations run `git swap auto`; use the two explicit SSH remotes and verify both after pushing. Never rely on an inferred GitHub repository.
- Follow [`docs/release.md`](docs/release.md) for packaging, normal tagged releases, same-tag asset replacement without CI, Gitee API upload, and post-release verification.

## Rime integration tests

- 日常 CI 按改动及依赖范围验证，禁止为局部修复默认重跑全量。仅修改候选测试时只运行涉及方案的两个 Mira 版本；排查时进一步指定部署，保留同一部署内的学习前置步骤。纯文档不跑 Rime；不相关的性能、皮肤、生成任务应跳过。共享运行时代码、词典、映射或依赖变更须先确定受影响方案，无法可靠界定时扩大验证范围并说明原因；发布仍须通过完整功能与性能门禁。
- 日常开发和迁移不以 macOS 专属 CI 任务为完成条件。其余检查通过后无需等待 macOS 任务，也不因其排队、取消或平台专属失败单独补跑。如实报告 CI 状态，涉及共享代码的故障仍须排查。正式发布仍遵循完整门禁。
- 环境故障优先补跑失败任务，不重跑已通过任务。自动范围选择见 `scripts/ci-scope.ts`：目前覆盖纯候选测试及文档变更，其余代码变更保守走完整门禁；扩展分类须覆盖依赖与漏测回归。

- Do not run Mira locally on this machine, including native Windows, WSL, or Docker environments; they are not the verification environment for this repository's real Rime candidate tests.
- Run local static, generation, and corpus checks first, then push the branch. Run all Mira-based schema and candidate verification only through GitHub Actions after the push.

# 冰雪拼音开发约定

始终用中文回复。

## 周期冷存

- 遵循 [docs/cold-storage-policy.md](docs/cold-storage-policy.md)，使用 Git 地址映射总索引关联冷盘批次；不创建指向冷盘的目录联接或符号链接，归档原件不直接运行或覆盖。

## 方案名称

| 全称 | 简称 | schema_id |
| --- | --- | --- |
| 冰雪四拼 | 四拼 | `snow_sipin` |
| 冰雪兰拼 | 兰拼 | `snow_lanpin` |
| 冰雪一拼 | 一拼 | `snow_yipin` |
| 冰雪兰道 | 兰道 | `snow_landao` |
| 冰雪清韵 | 清韵 | `snow_qingyun` |
| 冰雪鹤道 | 鹤道 | `snow_hedao` |
| 冰雪鹤拼 | 鹤拼 | `snow_hepin` |
| 冰雪键道 | 键道 | `snow_jiandao` |
| 冰雪三拼 | 三拼 | `snow_sanpin` |
| 冰雪莲道 | 莲道 | `snow_liandao` |
| 冰雪竹道 | 竹道 | `snow_zhudao` |
| 冰雪竹拼 | 竹拼 | `snow_zhupin` |
| 冰雪柳道 | 柳道 | `snow_liudao` |
| 冰雪鹮道 | 鹮道 | `snow_huandao` |
| 冰雪蝉道 | 蝉道 | `snow_chandao` |

对话和报告里称呼方案时，优先用全称（冰雪四拼），其次用简称（四拼），再次用完整的 schema_id（`snow_sipin`）。不要用不带 `snow_` 前缀的 `sipin` 之类，除非是在引用代码或命令参数。

## Markdown 写法

`README.md` 是正文来源；Gitee 展示的 `README_CN.md` 由 `bun scripts/generate-gitee-readme.ts` 生成（`--check` 校验），不要独立编辑。生成器将脚注转成 Gitee 支持的页内链接与注释；`更新神韵README.ts` 更新正文后也会自动同步。

README 的比较表覆盖为最新生产方案；大版本布局迁移时，`reports/shenyun-comparison.md` 保留旧方案完整表组并追加新方案整组比较，JSON 同时保留历史原始快照，不能只追加一个新指标。日常重生成不重复追加。`bun scripts/generate-current-benchmark-data.ts` 同步冻结数据，`bun scripts/生成神韵对比.ts [benchmark HTML]` 更新当前整组表，省略 HTML 时离线生成，均支持 `--check`；其他采集和实验报告默认写入 `output/`，不提交旧键位图。

一个段落、一个列表项写成一行，不按最大行长度硬换行。中文段落中间的换行在渲染时会变成多余的空格，续行前的缩进也会带进排版。只在段落、列表项、标题、表格行、代码块之间换行；列表项里的第二段照常空一行并缩进。代码块和 yaml 注释不受这条约束。

中文叙述统一使用直角引号「」，嵌套引用使用『』。代码语法的引号、输入方案实际输出的标点及其说明保留原字符。

## 开发脚本

依赖安装在 `scripts/`：`bun install --cwd scripts`。以下命令在仓库根目录运行；脚本通过 `lib/paths.ts` 定位仓库资源，显式传入的相对路径按调用目录解析。`generate-*` 生成数据，`export-*` 导出已有数据；公共逻辑、源数据、皮肤生成和实验工具分别放在 `scripts/lib/`、`scripts/data/`、`scripts/skin/`、`scripts/experiments/`。

```sh
bun run --cwd scripts format          # 格式化 TypeScript 和 JSON
bun run --cwd scripts check:format    # 检查格式
```

测试、版本号和本机安装命令见下文。下表中的脚本均位于 `scripts/`，用 `bun scripts/<脚本名>` 运行；`data/` 指 `scripts/data/`，`output/` 指仓库根目录下已被 Git 忽略的输出目录。

| 脚本与参数 | 输入与用途 | 默认输出 |
| --- | --- | --- |
| `generate-pinyin-dict.ts [输出文件]` | `data/tygf-pinyin.tsv` 与 `lib/character-pinyin.ts` 中固定版本的在线大字集拼音 | `snow_pinyin.dict.yaml` |
| `check-pinyin-dict.ts` | 离线检查单字词典全部读音在十一个发布方案中的完整音节编码，异常时退出失败 | 不写文件 |
| `generate-word-dicts.ts [base ext tencent] [--output-dir 目录 | --check]` | 雾凇子模块 `deps/rime-ice/cn_dicts/` 与当前单字词典；省略词库名时生成三份 | `snow_pinyin.*.dict.yaml`；未确定读音写入 `diff/` |
| `generate-english-dict.ts [输入文件] [输出文件]` | 默认读取 `deps/rime-easy-en/easy_en.dict.yaml` | `snow_yingpin.dict.yaml` |
| `generate-stroke-dict.ts <输入文件> [输出文件]` | 外部三列笔画 TSV，格式见「笔画与地区字形」 | `snow_bihua.dict.yaml` |
| `generate-radical-codes.ts [输出目录]` | `data/radicals.tsv` 与冰雪四拼、冰雪兰拼、经典冰雪三拼各自的拼写规则 | `lua/snow/radical_sipin.txt`、`radical_sanpin.txt`、`radical_sanpin_classic.txt` |
| `annotate-words.ts <词表> [输出文件]` | 每行一个词，可带后续 TSV 列；优先查现有词典，缺词时调用注音库 | `output/annotated-words.tsv` |
| `export-user-dict.ts <用户词典快照> [输出文件]` | 读取 Rime 文本快照，按使用次数排序 | `output/user-dict.tsv`（词、编码、次数三列） |
| `export-character-codes.ts [输出文件]` | 冰雪四拼单字评测码表，需联网下载大字集拼音 | `output/character-codes.tsv` |
| `export-word-codes.ts [输出目录]` | 离线模拟冰雪四拼动态码长，导出评测与大竹查询码表 | `output/word-codes/` 下的 `simulated.txt`、`dazhu.txt` |
| `generate-yipin-tests.ts [输出文件]` | 从 `data/yipin-syllables.tsv` 每组固定取首条生成音节测试 | `output/yipin-tests.yaml.snippet`；审阅后合入 spec，不覆盖功能测试 |
| `align-fixed-with-sipin.ts [--check]` | 八套双拼单字统一按通用资格与上游本读音权重独立生成，一简不加功能倍率，其余简字保留有限功能偏好；声笔频率仅作参考，经典两套二简词先行，声辅辅最多分配 525 个二字词 | 更新八份 `snow_*.fixed.txt`；`--check` 只校验，不写文件 |
| `generate-shenyun-hints.ts [--check]` | 按当前词典、声韵映射与固顶首选生成冰雪鹤道、冰雪鹤拼、冰雪鹮道的单键声声空桶提示；词典或固顶表更新后重跑 | `lua/snow/shenyun_hints.lua`；`--check` 只校验，不写文件 |

先用 `bun scripts/generate-word-dicts.ts --check` 只读比较三份词库，已知重建差异见[词库重建核对](docs/fixed-candidates.md#词库重建核对)。词典和辅助码生成默认更新仓库产物，审阅时可指定临时输出路径，如 `bun scripts/generate-word-dicts.ts base --output-dir /tmp/snow-word-dicts`；指定 `--output-dir` 后诊断文件也放在该目录的 `diff/`。注音逻辑集中在 `lib/word-pinyin.ts`，按需初始化且不写文件；`data/word-pinyin-overrides.tsv` 配置词语读音修正，`data/complete-pinyin-overrides.tsv` 修正 pinyin-pro 的完整词库。

### 皮肤

`bun scripts/generate-skins.ts [输出目录] [--backend hamster|trime|chaoyue|all] [--trime-toolbar-width 按键总宽度dp]` 生成九组皮肤，默认后端为 `all`，输出到调用目录的 `output/skins/hamster/`、`output/skins/trime/` 和 `output/skins/chaoyue/`。单后端输出直接放在指定目录；显式指定 `--backend hamster` 且省略输出目录时，会写入供 iOS 元书使用的 `~/Library/Mobile Documents/iCloud~com~ihsiao~apps~Hamster3/Documents/Skins/`。为 Android 生成皮肤或审阅产物时显式指定目录，例如 `bun scripts/generate-skins.ts /tmp/snow-skins`。

布局、配色和共用类型分别在 `skin/layouts.ts`、`skin/palette.ts`、`skin/types.ts`；元书输入法（iOS、Android）与同文（Android）后端分别在 `skin/hamster.ts`、`skin/trime.ts`。元书输入法输出两平台共用的皮肤目录、亮暗预览 `demo.png` 和 `.cskin`，系统图标通过 `{ ios, android }` 映射；元书与超越主题包由 `fflate` 写入 UTF-8 文件名，不依赖系统 `zip`。`.cskin` 内必须只有一个与皮肤同名的根目录。同文每组输出一份 `.trime.yaml`，复用内置 `trime.yaml` 样式和安卓键表，工具栏采用新版配置。

九份键位图由 `skin/keymaps.ts` 注入每套移动皮肤：元书上滑工具栏“中文”、同文长按“中文”进入统一选择页，点击图片返回主键盘。元书将 PNG 和同名图片描述文件复制到明暗 `resources/`，同文将 PNG 复制到发布包的 `backgrounds/`；不要把移动端 `e`／`v` 单击改成切页动作。

同文工具栏依次为菜单、常用语、剪贴板、编辑、中文、ABC、收起，默认七键各 50 dp、总宽 350 dp；菜单靠左，其余键靠右。窄屏或悬浮键盘用 `--trime-toolbar-width` 调整按键总宽度，例如 `315` 对应七键各 45 dp。CI 按输入法发布 `snow-pinyin-skins-hamster.zip`（九份 `.cskin`，本机 `--backend hamster` 仍同时生成供 iCloud 同步的展开目录）和 `snow-pinyin-skins-trime.zip`（主题文件），由 `.github/workflows/release.yml` 打包。

桌面键位图 helper 位于 `tools/keymap-helper/`，直接渲染 `lua/snow/keymaps/*.svg`，禁止恢复 PowerShell/WPF 脚本。发布工作流分别编译 Windows、macOS、Linux GUI 二进制并注入 `lua/snow/bin/`；Lua 仅在空输入、中文模式下写命令文件。修改后至少运行 helper 的 `cargo test`、键位图固定语料测试和皮肤实际生成。

声母位移 link 的颜色契约、OKLab 色差、动态求解与验证共用 benchmark 上游核心的受跟踪快照 `scripts/vendor/keymap-link-colors.js`，不得手改；本仓库只在 `scripts/lib/keymap-link-colors.ts` 适配 `Mapping`，同步和边界说明见 [`docs/keymaps.md`](docs/keymaps.md)。

### 实验工具

`scripts/experiments/` 依赖自行提供的外部语料，不参与发布：`generate-sanpin-shortcuts.ts <词频表> [输出文件]` 生成冰雪兰拼简词候选，默认写入 `output/sanpin-shortcuts.tsv`；`frequency/derive-character-frequency.ts <语料目录> [输出文件]` 推导单字剩余词频，`frequency/resegment-word-frequency.ts <语料目录> <玲珑词表> [输出文件]` 重新分词。具体输入文件约定见各脚本。

## 实际目录

外部 Rime 方案子模块统一放在 `deps/`：雾凇拼音为 `deps/rime-ice`，英文词库为 `deps/rime-easy-en`，部件全拼为 `deps/rime-radical-pinyin`。

部件全拼反查依赖子模块 `deps/rime-radical-pinyin`，首次克隆或更新依赖后运行 `git submodule update --init deps/rime-radical-pinyin`。发布、功能测试和性能测试会把其中的 `radical_pinyin.schema.yaml`、`radical_pinyin.dict.yaml` 复制到独立方案目录的根目录；不要手改或提交根目录里的副本。冰雪四拼、冰雪兰拼、冰雪兰道、冰雪键道、冰雪三拼、冰雪鹤道、冰雪鹤拼、冰雪鹮道与笔画反查共用 `u` 和 `stroke` 标签；冰雪清韵与拼音、笔画反查共用反引号和 `pinyin` 标签。`lookup_pinyin` 为这些候选显示拼音，冰雪一拼不接入反查。

`link.ts` 在 Linux 使用 `~/.local/share/fcitx5/rime`，在 Windows 优先读取 `HKCU\\Software\\Rime\\Weasel` 的 `RimeUserDir`（也可用 `RIME_USER_DIR` 覆盖）；其中的 `snow_*.schema.yaml`、`snow_*.dict.yaml`、`snow_*.fixed.txt`、`lua/snow` 都是指回本仓库的软链。若 Windows 已把仓库本身设为小狼毫用户目录，脚本跳过同源文件，只补齐子模块依赖。软链模式**没有「同步」这一步**：改哪边都是改同一份文件，`git pull` 后重新部署即可。

`link.ts` 同样管理两个 `radical_pinyin.*.yaml` 文件：本机软链直接指向子模块文件，iCloud 同步和压缩包则把它们复制到方案目录根目录。

在 Windows PowerShell 中丢弃命令输出必须重定向到 `$null`，不要沿用 CMD 的 `> NUL`。后者会在仓库根目录创建名为 `NUL` 的普通文件，使小狼毫部署器以 `0xC0000409` 崩溃；也不要把该文件加入忽略规则来掩盖问题。

```sh
bun scripts/link.ts link      # 建立软链（幂等，仓库新增文件后重跑；冲突时中止，确认后加 --force）
bun scripts/link.ts unlink    # 还原成独立副本
```

本机供 iOS 元书输入法使用的方案目录是 iCloud 里的 `RimeUserData/rime-snow-pinyin`。iCloud 不跟随软链，所以那边只能复制：`bun scripts/link.ts sync` 把同样的文件单向镜像过去，只复制内容有变化的文件，并清理仓库里已删除的文件。这一步要手动跑，改完想在 iOS 上用时再跑一次。Android 元书通过应用的方案导入入口安装，不使用这条 iCloud 同步路径。

`sync` 还会用系统 `zip` 重新打包全部同步文件，保留相对路径并替换 `~/Library/Mobile Documents/iCloud~com~ihsiao~apps~Hamster3/Documents/sync/rime-snow-pinyin.zip`。

本机私有、已被 `.gitignore` 排除的 `*.custom.yaml`、`*.userdb`、`build/`、`user.yaml`、`installation.yaml` 仍各自独立，所以在仓库里跑 mira 不会污染实际词频。

改动 lua 后重新部署即可生效：部署会重建 Lua 状态，所有模块重新 `require`，不用重启输入法。

## 版本号

版本号只写在 `lua/snow/snow.lua` 的 `snow.version` 里，不要手改 yaml。改版本时运行

```sh
bun scripts/version.ts 0.3.12   # 改写 snow.lua 和所有 snow_*.schema.yaml、snow_*.dict.yaml
bun scripts/version.ts          # 查看当前版本
```

词典生成脚本（`generate-pinyin-dict.ts`、`generate-word-dicts.ts`、`generate-english-dict.ts`、`generate-stroke-dict.ts`）也从 `scripts/version.ts` 读取同一个版本号。Rime 的 `__include` 只在方案里生效，词典头不支持，所以没法靠 yaml 本身共用一份。

## 笔画与地区字形

笔画反查和冰雪四拼、冰雪兰拼的笔画辅助码共用 `snow_bihua.dict.yaml`，由外部三列笔画表生成，不要手改。冰雪兰道、冰雪一拼的部件辅助码及冰雪清韵的形码不使用此表。

在所用方案的 `*.custom.yaml` 中选择字形来源，重新部署即可生效，无需重新生成词典：

```yaml
patch:
  translator/shape_sources: [G, T]
```

- 多个标签取并集，区分大小写；省略或设为 `null` 时默认 `[G]`，`[]` 只保留无标签记录，无标签记录始终可用。全部来源为 `[G, H, T, J, K, N, V, M, S, B, U]`。
- 配置只影响可用笔顺及辅助码提示，不影响普通拼音候选；原表未收录的字不做辅助码过滤。独立笔画方案也支持此配置。
- 更新原表后运行 `bun scripts/generate-stroke-dict.ts /path/to/strokes.tsv [输出文件]`（输出默认 `snow_bihua.dict.yaml`），再运行 `bun scripts/test.ts`。
- 输入以制表符分三列：单字、空格分隔的 `1`～`5` 笔画、逗号分隔的来源标签（可空）；横、竖、撇、点、折对应 `12345`。脚本校验记录，合并同字同笔顺的标签，跳过并报告空笔画记录。输出为「汉字 + 制表符 + 数字笔顺及连续标签」，如 `令\t34154HNTV`。
- 棱镜用 `xform/[A-Z]+$//` 去掉标签再映射按键，查询、排序、补全交给原生 table translator。`bihua.lua` 通过 `ReverseLookup("snow_bihua")` 读取完整编码，供反查和辅助码共用；filter 按候选的词典语言名识别笔画候选，须在反查过滤器之前筛选来源并修正补全提示，避免误筛冰雪清韵中共用段标签的拼音候选。

## 测试

### 按键反馈延迟

`bun scripts/benchmark-latency.ts [方案]` 使用带 librime-lua 的 `rime_api_console` 逐键测量，默认每场景 30 轮；依赖 Bun、`scripts/` 依赖、已初始化的部件子模块，以及含 `opencc/` 的共享数据目录。控制台从 PATH 查找，可用 `--console` 指定；共享数据自动尝试常见系统目录，也可用 `--shared-data` 指定。方案参数可省略 `snow_` 前缀，`--case` 接受场景名正则，`--output-dir` 指定输出目录，`--ref` 使用历史版本的方案、Lua、词典和对应子模块提交。

```sh
bun scripts/benchmark-latency.ts --ci  # 十一套方案全部场景，至少 200 轮，统一预算
bun scripts/benchmark-latency.ts jiandao --case '^dense-prefix$' --rounds 200 --max-p99-ms 50
bun scripts/check-latency.ts output/latency/report.json  # 复查已保存报告
```

- **环境与口径**：冻结源码，十一套方案串行，各场景使用独立临时目录、编译数据副本和空用户词典，不使用本机补丁或缓存；同一场景各轮共享学习结果。性能测量不能与 mira、其他基准或网站构建并行。常驻控制台每次只发一个按键事件，计时到完整候选页和只读 `print schema list` 屏障返回，包含 IPC、候选惰性生成、控制台序列化和解析，不含界面绘制、硬件、部署、断言与日志落盘；每方案另测 100 次空请求作通信开销参考，不从样本中扣除。
- **采样与预算**：首轮 `first` 与后续 `repeat` 分开，首轮不等于清空系统页缓存后的冷启动。分位数使用 nearest rank；`scripts/lib/latency-budget.ts` 的 `LATENCY_BUDGET` 要求有效反馈 P50 < 10 ms、P95 < 25 ms、P99 < 50 ms，至少 200 轮；各场景及按键位置的 P99 也须 < 50 ms，首次最大反馈 < 100 ms。不得按方案放宽、删除离群值、重跑择优，或用低耗时的并击按下、松开事件稀释分布。 CI 摘要按各项上限减去最慢实测值计算余量，低于上限的 20% 时提示关注，达到上限即失败。
- **输出与 CI**：仅写输出目录中的 `samples.jsonl`、`report.json` 和控制台日志，不回写仓库文档。按方案、场景、事件位置、按键类型、首轮／重复轮统计分位数、最大值和超过 16／50／100 ms 的次数。超时、部署或控制台失败、按键处理或 Lua 错误、首轮结果不符、预算超限均失败；超限前先保存报告。`.github/workflows/latency.yml` 固定运行环境，在 Actions 摘要展示指标和失败项，并上传原始构件；push、PR 和发布共用，发布必须同时通过功能与性能门禁。

测试位于 `spec/*.test.yaml`，由 [mira](https://github.com/rimeinn/mira) 运行。不要在本机调用 `mira` 或 `bun scripts/test.ts`；先完成本地静态、生成和语料检查并推送分支，再仅由 GitHub Actions 调用 `scripts/test.ts` 并行验证十一个发布方案。GitHub Actions 按 `config/mira-runtimes.json` 从固定提交构建 librime 1.13.1 与 1.17.0，核验进程实际版本、Lua 模块、加载库路径和不同库哈希后再运行矩阵，禁止仅按上游命名资产推断内核版本；失败时只打印失败用例，完整输出留在它给出的临时目录里。

`generate-pinyin-dict.ts` 在写文件前校验全部输入读音；`scripts/test.ts`、CI 和发布流程也会离线检查现有词典在全部十一个发布方案中的完整音节编码。各方案的正则定义在 `scripts/lib/pinyin-validation.ts`，依据 `../input` 中对应的拼写教程及经典快照：冰雪四拼为声码加一至二码韵母加调码，冰雪兰拼与冰雪三拼为声韵调三码，冰雪兰道与冰雪键道为声韵两码，冰雪鹤道与冰雪鹤拼为 21×26 声韵两码，冰雪清韵为声码加九键韵码，冰雪一拼为声介加可省略的韵基加四声标记。检查展开实际方案的拼写规则及引用，保留完整音节的 `derive` 分支，不检查 `abbrev`、简码、顶功或其他输入规则；字母伪音节不属于汉字音节，予以跳过。更新词典或拼写运算后运行 `bun scripts/check-pinyin-dict.ts`；结构异常应修正来源或运算，不应为已有异常放宽正则。

`scripts/test.ts` 为每个方案准备一份独立环境，这几步都是为了提速或者能并行，不要省掉：

- **精简的源目录**：mira 的每个 deploy 都会把整个 `source_dir`（spec 里写的是 `..`，也就是整个仓库，带 `.git`、`node_modules`、`cache`，约 1 GB）复制一遍。脚本只复制 `git ls-files -co --exclude-standard` 列出的文件，相当于 CI 的全新 checkout。本机的 `*.userdb`、`user.yaml` 自然被排除在外，不用再 `rm -rf *.userdb`。
- **`default.custom.yaml` 只留被测方案并保留测试所需的全局热键 patch**：否则每个 deploy 都要检查 `schema_list` 里的全部十一个发布方案，或因覆盖配置而让热键场景退回原生行为。这两项加起来可显著缩短部署时间且保证测试与发布配置一致。
- **独立的 `TMPDIR`**：mira 的工作目录写死为 `$TMPDIR/mira`，启动时整个删掉，两个 mira 同时跑会互相删目录然后崩溃。
- **独立的缓存副本**：`-C` 指向的 staging 目录不能共用。带 `patch` 的 deploy（冰雪兰拼、冰雪兰道的 `sentence`，冰雪四拼的 `special`）会把改过的方案编译进缓存，改了词典后几个进程还会同时重建同一份 `.bin`。脚本先把仓库的 `cache/` 复制给每个方案，跑完再把更新过的文件写回去。

- 断言里只有 `cand`（元素含 `.text`、`.comment`）、`preedit`、`commit`；`assert` 会被包进 `return (...)`，只能写表达式。
- `has()` 扫描全部候选（可达上百个），文档说「出现在首页」时用 `page()`（`page_size` 为 6）。
- **造词类用例断言 `cand[1]`，不要断言 `commit`。** 用例末尾的两个空格会把缓冲区上屏，`commit` 恒等于想造的词，不管词有没有进用户词典。
- 固定词（`snow_*.fixed.txt`）**每一类只测一例**，不要把方案文档里的清单逐条搬进测试；要验整份词表就直接比对 fixed.txt。
- 临时探查状态可写 `assert: error(...)`，消息会打进 stderr。`assert` 的值不加引号，空格后的 `#` 会被当成注释，要写成 `tostring(#cand)` 之类。

### 按部署隔离会改变状态的用例

每个 `send` 都新建输入会话，不继承上一条的输入缓冲、菜单或临时开关；依赖这些状态的按键必须写在同一条 `send` 中。同一个 `deploy` 内各 `send` 共享用户词典。动态码长会让上屏过的词迁到更短的编码上，并从原编码的首选消失（`bxouivrf` 上屏「冰雪」后，`bxoui` 的首选就不再是「冰雪」）。因此：

- 依赖原始词频的断言放在 `popping` 部署，排在所有上屏类用例之前；
- 动态码长、自动造词、缓冲造词等写用户词典的用例放进独立部署（`encoding` / `buffered` / `schema_userdb`）。

## 简拼棱镜

本地神韵布局的英数字母入口与上游保持同一结构：键道使用 `辅音+c`、`x+元音韵键`，三拼沿用同一二键基码并追加轻声键 `o`。键道和三拼共用 `snow_landao_jianpin` 棱镜。当前大字集使 `tco`、`hco`、`xko` 分别与 `tiao5`、`hua5`、`xi5` 重合，字母固顶必须保持在这些读音之前；其余 23 个三拼字母全码为空槽。

冰雪兰道和冰雪兰拼的三字及以上简拼都留在 `abc` 段，由 `table_like.jianpin` 查询；不要给冰雪兰道恢复无前缀的 `recognizer/patterns/jianpin`、`affix_segmentor@jianpin` 和 `script_translator@jianpin`，否则输入第三个声母时会重分段并产生明显延迟。

改字母规则时，要同步修改两个方案的 `speller/algebra`、共享棱镜、两个 fixed 表及其生成器。英数混输回归统一以 `dlxm` 检查「哆啦A梦」。

## lua 的三处坑

- **代理码路径必须走 `snow.prepare`，不要自己 yield。** 冰雪兰拼的 `table_like.lua` 把输入改写成代理码（`dlxm` → `dl xm`、补 `?`）再查词，librime 会把补出来的 ` ` `?` `~` 算进 quality，`snow.prepare` 负责把这部分虚高和 `_end` 一起修正回来。
- **`fini` 里不能读 `env.engine.schema`。** librime 切换方案时先换 `schema_` 再销毁旧组件，`fini` 读到的是新方案的 `schema_id`。`snow.get_db` / `release_db` 按方案名引用计数，名字要在 `init` 里记到 `env` 上（如 `env.user_dict_name`），`fini` 用记下的那个。记错名字时旧方案的 LevelDB 会一直占着 `LOCK`，表现为同步时「刚切走的那个方案」报 `Error opening db ... already held by process`。
- **`LevelDb(name)` 建的库会被 Rime 同步当成用户词典。** 键必须是 `编码 \t词` 形式（恰好一个 `\t`，前面带空格），否则快照导出时被丢掉；值必须是 `c=… d=… t=…`，否则合并时被改写成 0。合并对同一个键取 `c` 的最大值，所以要跨设备同步的计数应带上 installation_id 且只增不减，参见 `statistics.lua`。

## 输入统计（`statistics.lua`）

统计口径、设计取舍和实现细节见 [docs/statistics.md](docs/statistics.md)，改动统计逻辑前先读。其中会影响其他模块的约定：

- **以后新写的直接上屏一律调用 `snow.commit_text`**：`engine:commit_text` 不触发 `commit_notifier`，否则这次上屏的字数会漏记，它的按键也会被算进下一次上屏。
- 顶屏、略码等「触发键属于下一个词」的上屏，要在上屏**之前**设置 `snow.handover`，上屏后置回 `nil`。popping 非缓冲时 `confirm_current_selection()` 就会上屏，所以要设在 confirm 之前。
- 改动统计逻辑后按文档的「验证方法」检查两个不变式，spec 里没有统计的用例。

## lua 编码规范

`lua/snow/` 下自写的组件统一按以下写法；`calculator.lua` 的函数库部分是外来代码，不强求。

**文件结构**

- 顺序：头注释（`-- xxx处理器` + 一句说明）→ 空行 → `local snow = require "snow.snow"`（用不到 `snow` 就不 require）→ `---@class XxxEnv: Env` → 组件表 → `return`。`statistics.lua` 的头注释另外包含给用户看的用法和各量说明。
- 组件表按类型命名为 `processor` / `segmentor` / `translator` / `filter`，不用 `this`、`select` 之类；一个文件导出多个组件时（`table_like.lua`）用各自的名字，`return { a = a, ... }`。
- translator 也写成表加 `init` / `func`，不写成裸函数返回。配置（如 `lua/input`）在 `init` 里读到 `env` 上，不要在 `func` 里每次读。
- 没有内容的 `init` / `fini` 直接省略。

**命名与注解**

- `env` 的类型名为「模块名 + Env」：`FixEnv`、`UserDictEnv`、`ShapeFilterEnv`。每个 `---@param env` 标注本模块的类，没有扩展字段时用 `Env`，不借用别的模块的类。
- 参数名固定：processor 为 `(key_event, env)`，translator 为 `(input, segment, env)`，filter 为 `(translation, env)`、`tags_match(segment, env)`。
- 局部变量和字段用 snake_case。

**作用域**

- 不定义全局变量或全局函数，辅助函数一律 `local function`，需要被别处调用的挂在组件表上。所有方案共用一个 Lua 状态，全局名会互相覆盖。
- 必须让外部代码看到的名字（如计算器给 `load` 求值用的函数）放进专用环境表，`load(chunk, name, "t", env)`，不要放进 `_G`。

**生命周期**

- filter 必须写 `tags_match`，只在需要处理的段上运行（多数是 `abc`，反查类再加 `pinyin`）；不按标签而按开关或配置生效的（`unicode`、`special`）也通过 `tags_match` 判断。
- `notifier:connect` 的返回值必须存到 `env` 上并在 `fini` 里 `disconnect()`。context 跨方案存活，不断开的话每次切换方案都会多挂一份回调。
- `fini` 负责：断开连接；`snow.release_db` 释放用户词典；把 `Memory`、`ReverseLookup`、`Component.*` 等 C++ 对象置 `nil` 后 `collectgarbage()`。普通 Lua 表不用手动清。

**语法细节**

- 只有 `nil` 和 `false` 为假，`0`、空字符串和空表都为真。判空字符串用 `s == ""`，连续数组用 `#list == 0`，字典用 `next(map) == nil`；`not value` 只用来判断真假或是否缺值。
- `a and b or c` 只有在 `b` 不会为 `false` 或 `nil` 时才能代替条件表达式，否则写 `if` 分支。`0` 和 `""` 不会触发 `or` 的后备值。
- `require "x"` 不加括号；字符串用双引号，内容含 `"` 时才用单引号；行尾不加分号。
- 字符串操作用方法调用：`input:sub(1, 1)`，不写 `string.sub(input, 1, 1)`。
- `if` 条件不加多余括号。
- 2 空格缩进，不用 tab。

**类型检查**

`lua/snow/` 下自写的文件应当没有 lua-language-server 警告（编辑器里按 strict 级别检查，含 `no-unknown`）。VS Code 只分析打开过的文件，要一次查全用扩展自带的命令行：

```sh
echo '{"diagnostics.groupFileStatus":{"strict":"Any","strong":"Any"},"diagnostics.disable":["lowercase-global"]}' > "$TMPDIR/luarc.json"
~/.vscode/extensions/sumneko.lua-*/server/bin/lua-language-server --check="$PWD" \
  --configpath="$TMPDIR/luarc.json" --checklevel=Warning --logpath="$TMPDIR/luals" --check_format=json
```

末行给出总数，逐条结果在 `$TMPDIR/luals/check.json`。容易触发警告的几种写法：

- `snow.get_db` 在库被别的进程锁住时返回 `nil`，所以持有它的字段要标 `LevelDb|nil`，用之前判空。
- 下标从 0 开始的表（如 `number.lua` 的 `digits`）标 `table<integer, string>`，不要标 `string[]`：后者用 `[0]` 取值推不出类型。索引它的键也必须是 integer，`tonumber()` 返回 `number?`，不行，数字字符可以用 `s:byte(i) - 48`。
- 用字面量建的、以字符串为键的查找表（如 `{ a = "j", e = "q" }`）用变量去索引时推不出类型，要标 `---@type table<string, string>`。函数里先建空表再逐项填的局部变量同理，要标元素类型。
- 一个 `if` 的某个分支给变量赋字面量（`x = ""`），另一个分支写 `x = x:sub(1, -2)`，后者会报 `no-unknown`，加 `---@type` 也没用（LuaLS 的问题）。改成一个表达式 `x = cond and "" or x:sub(1, -2)`。

## 冰雪一拼的功能并击

功能并击最多使用三键，不要新增四键并击。`jkl`、`uio`、`m,.` 分别输入统计命令 `itj`、`itjf`、`itjh`；`jio` 等效于公共的 `Control+b`，直接切换缓冲。冰雪一拼不提供 Unicode 输入。

## processors 顺序

十一个发布方案按下表保持相对顺序，方案专属组件按注释增减。冰雪一拼的数字选择须先于 `chord_composer`，否则会先上屏首选再输入数字；带空格并击仍由并击处理器处理。

```yaml
  processors:
    - lua_processor@*snow.statistics*processor
    - ascii_composer
    - lua_processor@*snow.keymap*shortcuts     # 中文模式查看桌面快捷键表
    - lua_processor@*snow.schema_menu*processor # 仅冰雪一拼；须先于 chord_composer 接收筛选字母
    - selector                              # 仅冰雪一拼；数字选词先于并击
    - chord_composer                        # 仅冰雪一拼
    - lua_processor@*snow.shape_processor    # 冰雪清韵无
    - lua_processor@*snow.abbreviation      # 仅冰雪四拼、冰雪鹤道、冰雪鹤拼、冰雪鹮道
    - lua_processor@*snow.select_character
    - lua_processor@*snow.popping           # 冰雪一拼用 combo_popping
    - recognizer
    - lua_processor@*snow.schema_menu*processor # 除冰雪一拼外的发布方案
    - lua_processor@*snow.user_dict
    - key_binder
    - lua_processor@*snow.editor            # 仅冰雪四拼、冰雪清韵
    - speller
    - punctuator
    - selector                              # 冰雪一拼已在并击前处理
    - navigator
    - express_editor
```

### 判定规则：这个键会不会被顶功吃掉

`popping` 通过前置守卫（非 release / alt / ctrl / caps，当前段带 `abc` tag）后，**必定** `env.engine:process_key()` 从链顶重投按键并返回 `kAccepted`。所以排在 popping 之后只是晚一轮收到键。判定处理器 P 的位置：

1. P 想要的键落在本方案 `speller/popping` 某条规则的 `accept` 里 → popping 会先顶屏，P 必须排在 popping **之前**；
2. 不落在里面 → **默认排后面**；
3. 特例：P 故意只认小写、靠 popping 的大写→小写转换来触发 → 必须排在 popping **之后**。

### 硬约束

- `shape_processor` < `popping`：辅助码键在顶功的 accept 里（冰雪一拼的 `combo_popping` 在完整音节后任何小写字母都顶屏）。
- `abbreviation` < `popping`：略码用大写，排后面会收到被转成小写的键。
- `select_character` < `popping`：`[` `]` 命中「标点大写顶」。
- `popping` < `editor`：冰雪清韵的回头补码靠大写元音命中 `strategy: append` 规则后转小写重投给 editor；editor 排前面会让小写元音直接补码。
- `user_dict` < `key_binder`：固定候选的上移/下移键由 `user_dict` 优先处理，分支落空时也要返回 `kAccepted`，避免按键继续穿透到后续处理器。
- `shape_processor` < `key_binder`：冰雪四拼的 `1` 既是辅助码触发键又被绑成「定位」。
- `statistics` 排第一：它只计数，除并击的最后一次松开外都返回 `kNoop`，要在其他处理器吃掉按键之前看到每个键，包括被 `ascii_composer` 吃掉的临时西文按键（靠它们判断临时西文是否上屏，以便丢掉之前累计的按键）。全局英文和临时西文由它自己按 `ascii_mode` 跳过；popping 重投的那一次靠 `snow.redispatching` 去重。
- 冰雪一拼的 `schema_menu` < `chord_composer`：并击器会吞掉其字母表内的筛选字母和空格，选单处理器必须先接收菜单输入；其他方案仍把 `schema_menu` 放在 `recognizer` 后。
- 其余沿用 Rime 原生顺序。

拿不准的那一对不要按多数方案的现状定，补好 Mira 场景并在推送后由 GitHub Actions 验证。另外，某个功能用小写键测像是完全失效时，可能是靠大写回投在工作（如冰雪清韵的 editor），要连大写一起测。

### 验证

改动 processors 后先确定受影响方案，完成本地静态、生成和语料检查，推送分支，再确认 GitHub Actions 中两个 Mira 版本的相关方案 spec 通过；无法可靠界定影响范围时扩大验证，不为单方案局部改动默认重跑全量。本机不运行 Mira。

手工逐键探查用 `~/Public/librime` build 里的 `rime_console -i`（带 librime-lua）：把仓库 rsync 到临时目录，补上 `default.yaml`／`essay.txt` 和只含待测方案的 `default.custom.yaml`。每行一个按键，非字母键写成 `{bracketleft}`、`{Control+bracketleft}`；输出的 `comp. : [{abc,jianpin}dejx=>得奖]` 会显示当前段的 tag。

## segmentors / translators / filters 顺序

```yaml
  segmentors:
    - ascii_segmentor
    - matcher
    - abc_segmentor
    - affix_segmentor@stroke              # 冰雪一拼、冰雪清韵无
    - affix_segmentor@pinyin              # 冰雪一拼无
    - punct_segmentor
    - fallback_segmentor

  translators:
    - punct_translator
    - <主翻译器>                           # script_translator；冰雪兰拼用 *snow.table_like*t12
    - <方案专属副翻译器>                    # 冰雪兰道、冰雪清韵的 script_translator@<方案>、
                                          # 冰雪兰拼的 *snow.table_like*jianpin
    - table_translator@stroke             # 冰雪一拼无
    - table_translator@radical            # 冰雪一拼无；与笔画共用反查入口
    - script_translator@pinyin            # 冰雪一拼无
    - lua_translator@*snow.buffered       # 冰雪清韵、冰雪一拼除外；两者只用 Control+b
    - lua_translator@*snow.datetime       # 冰雪一拼无
    - lua_translator@*snow.statistics*translator
    - lua_translator@*snow.number         # 冰雪一拼无
    - lua_translator@*snow.unicode*translator # 冰雪一拼无
    - lua_translator@*snow.calculator     # 以下冰雪一拼均无
    - history_translator

  filters:
    - lua_filter@*snow.placeholder        # 冰雪一拼无
    - lua_filter@*snow.bihua              # 冰雪一拼无；按词典语言名筛选笔画，须在反查过滤器之前
    - lua_filter@*snow.enforce            # 仅冰雪兰道
    - reverse_lookup_filter@lookup_pinyin # 冰雪一拼无
    - reverse_lookup_filter@lookup_<方案>  # 冰雪一拼、冰雪清韵无
    - lua_filter@*snow.fix
    - lua_filter@*snow.shape_filter       # 冰雪清韵用 *snow.qingyun 占这个位置
    - lua_filter@*snow.short_character    # 仅五套 21×21，位于 learned_priority 之后
    - lua_filter@*snow.postpone           # 冰雪一拼无
    - uniquifier                          # 冰雪清韵无
    - simplifier                          # 冰雪清韵无
    - lua_filter@*snow.hint               # 冰雪四拼用 *snow.special；冰雪一拼、冰雪清韵无
    - lua_filter@*snow.unicode*filter
```

**改 preedit 的 filter 必须排在 `uniquifier` 之前**（如 `shape_filter` 的辅助码提示）：合并后的 `UniquifiedCandidate::preedit()` 恒返回首个被合并候选的 preedit，写在包装器上的会被丢弃。`comment` 不受影响。

## 一致性自查

改完任一段落后跑一遍，四个段落都应为 0。它只报「两个组件在不同方案里前后相反」，不报缺组件（多数是刻意的）；冰雪一拼前置的数字选择是明确例外，不参与跨方案 selector 顺序比较。

```sh
python3 - <<'PY'
import re, itertools
S = ["snow_sipin", "snow_lanpin", "snow_yipin", "snow_landao", "snow_qingyun"]
for sec in ("processors", "segmentors", "translators", "filters"):
    L = {}
    for s in S:
        m = re.search(r"(?m)^  %s:\n((?:    - .*\n)+)" % sec, open(s + ".schema.yaml").read())
        L[s] = [l.strip()[2:] for l in m.group(1).rstrip("\n").split("\n")]
        if sec == "processors" and s == "snow_yipin":
            L[s].remove("selector")
    allc = sorted({c for v in L.values() for c in v})
    bad = [(a, b) for a, b in itertools.combinations(allc, 2)
           if any(a in v and b in v and v.index(a) < v.index(b) for v in L.values())
           and any(a in v and b in v and v.index(b) < v.index(a) for v in L.values())]
    print(sec, len(bad), bad)
PY
```
