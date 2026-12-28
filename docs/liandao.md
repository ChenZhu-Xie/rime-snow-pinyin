# 冰雪莲道

独立鼻音与 `ê` 的原读音入口、二码「嗯」及完整编码见[特殊音节输入](marginal-syllables.md)。

![冰雪莲道](../lua/snow/keymaps/snow_liandao.svg)

冰雪莲道（`snow_liandao`）使用带调 21×21 布局 `WSX4-LOCAL-2debfa940067`。它和上一版 `3adc870fdde4` 共用发布 ID `T2121-WSX4-G8-M15-NV-QR`，请按内部 ID 区分。声调合入第二码，后续只补形笔辅。顶功、缓冲造词、部件与笔画反查、大写补韵、尾字键和候选处理沿用冰雪兰道。

## 冻结来源

取自评测仓库 `60a1935ec85d66330f411cce3b3cf85ef468ba51` 工作目录中的 `a7_CKT_R11.html`，与 `research/config/toned-2121-wsx4-nv-qr.json` 交叉核对。HTML 是本地产物，准确版本见[冻结码表和文件摘要](liandao-wsx4-source.json)。[生产配置](../config/snow-jiandao-toned-mapping.json)可离线生成。旧版迁移经过见[历史记录](liandao-wsx4-migration.md)。

普通声母 `k→S`、`p→R`，翘舌声母 `zh/ch/sh→K/P/E`，A/E/O 零声母统一用 C，W/Y 保留原键。记忆指标 lower/guard 为 `15/20`，普通声母位移 D 为 2。纯形辅序改为 `21/231/41`。在相同的默认费用下，CKT 6.1 v7 从 9.104905 降至 9.080426，CKT v5.2 从 9.203475 升至 9.247780。新版 v7 打分器的构建摘要与旧版不同，按列记录在 `scripts/data/current-ckt61-v7.json`，四档费用均按共用参考复算。两者均为模型结果，真实候选与延迟需另验。

## 带调布局

四声走上排，二、三声走中排，一声和轻声走下排。拼音先还原 `iu/ui/un` 为 `iou/uei/uen`，还原 y/w 的完整韵母及 j/q/x 的 ü；同一韵组中的韵母共用相应声调区的键，不追加独立调辅。

| 韵组 | 所含韵母 | 四声 | 二、三声 | 一声、轻声 |
| --- | --- | --- | --- | --- |
| a/er/ong/v | a、ia、ua、er、ong、iong、ü | W | S | X |
| ai/ang | ai、uai、ang、iang、uang | Y | H | N |
| an | an、ian、uan、üan | R | F | N |
| ao/eng | ao、iao、eng、ueng | E | D | C |
| e/ei/n | e、ie、üe、ei、uei、in、ün | Q | L | Z |
| en/ng/o/ou | uen、en、ing、o、io、uo、ou、iou | P | K | M |
| i | i | T | G | B |
| u | u | W | J | B |

例如「冰」`bing1→bm`、「雪」`xue3→xl`、「拼」`pin1→rz`、「测试」`ce4 shi4→cqet`。「掐」与「秋」分到 `qx` 和 `qm`，分别固顶「区」和「清」。字母 I/i 占 `xl` 第二、三位，首位为「学」。

| 占桶口径 | 旧版 3adc870f | 新版 2debfa94 |
| --- | ---: | ---: |
| 1407 个研究读音占用桶 | 426 | 429 |
| 研究读音重码桶 | 378 | 371 |
| 研究读音静态空桶 | 15 | 12 |
| 本地运行时声声空桶 | 13 | 12 |

运行时按 `vacancy.lua` 的整组低频兜底音节表判空。当前空桶为 `fg/ft/gg/gt/hg/ht/jj/qj/wg/wt/xj/yj`。旧版空桶 `rg` 现在固顶「皮」。实际音节占用桶和全部 26 个字母入口不回收为声声桶。

## 形辅、简码与候选分工

五辅按「折、横、撇、竖、点」为 `AVUIO`，对应调序 `IVUAO`，保持 `42310` 语义。纯形笔辅继续使用 `radical_jiandao.txt` 和冰雪兰道拆分词典。

| 词长 | 标准主码 | 形辅顺序 | 标准最长码 |
| --- | --- | --- | --- |
| 单字 | 声韵两码（已含调） | 本字前四辅 | 6 |
| 二字 | 两字各取声韵 | `21`，各取首辅 | 6 |
| 三字 | 三字各取声母 | `231`，各取首辅 | 6 |
| 四字 | 四字各取声母 | `41`，各取首辅 | 6 |
| 五字及以上 | 首四字小写声母＋后续大写声母 | `PL`（倒数第二字、末字），各取首辅 | N+2 |

「冰雪」为 `bmxlvo`（雪 v、冰 o）；「输入法」为 `erfuav`（入 u、法 a、输 v）；「人工智能」为 `rgknai`（能 a、人 i）。三字词最多三辅，四字词最多两辅；达到上限后继续按形辅不增长编码。

声声空桶按标准二字词辅序 `21` 的反序 `12`，先连续取第一字两辅，再连续取第二字两辅，最多六码。例如「解决」走 `jj→jju→jjua→jjuao→jjuaov`（解 ua、决 ov）。`jj` 固顶「积极」，`jju` 固顶「简介」。三键简词「解决」归属 `jov`，四码以上的声声补辅路径继续保留并让位。

各级单字固顶、一简字与 105 个声辅字互不重复；数字别名跟随已有最短固顶，不能让数字汉字重复占声韵位和补辅位。声声 SS、声声辅 SSB、声辅辅 SBB 联合去重：先分 SBB 再分 SS／SSB，当前 SS 为 12 个、SSB 为 60 个、SBB 为 525 个，声辅辅采用通用二字词，未分配 0 槽。分配仍遵守通用字词白名单和频率门槛，完整表见[声笔字](shengbi.md)及[机器审计](../config/shengbi-shortcuts.json)。

一简字和声辅字在其他单字路径让出首位并保留候选。三键以内的声声简词回收属于其他简码的重复路径；更长声声补辅路径只让位并保留，普通四码二字词及其补辅继续可用。比如 `hav` 的「合法」仍可走标准 `hlfs`、`hlfsai`。用户自定义固顶仍可覆盖默认规则。首选后置会让已经在较短码首选的字词让出更长码首位，因此目标已为首选时应直接上屏。

固定编码用户词典改为 `snow_liandao_wsx4_2debfa94_sb1`；旧库保留，防止旧物理码的学习记录串入新布局。原生 `snow_pinyin` 用户词频继续沿用。

### 本版简码复核

以 `69918d9a` 的空用户词典为基线，在 librime 1.13.1 与 1.17.0 上分别探测。冰雪莲道排除可用「声辅顶一简」组合的声辅辅词，释放 11 个位置。例如「还有」可用 `hv` 顶接 `y`，`hvu` 改给「很大」。[标准四码实测](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/52250243448)中，两版均排第二的「不但、不够、不管、即使、及其、构成、很大、无限」在与原首选仍同码时，声辅辅选词分乘 1.3，继续参与同槽竞争。另有 `coo` 从「参赛」换为「爱情」。合计换词 19 个，其中「很大」同时属于前两类。新增资格只用于冰雪莲道，其他七套双拼的固顶不变。

[二码探测](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/52250908566)覆盖全部 26 个有音节但无汉字固顶的二码。将两个内核原本均为首选的 `lb 撸、lj 卤、mb 咪、nm 妞、pe 秤` 固定下来，普通声韵二码从 403 增至 408，剩余 21 个保留自然候选。其中 `fx` 的「发」已有一简，`zz` 的生僻字仅有极低权重。这里的 21 个位置不包括另作声声简词的 12 个空桶。

三码先按原有一万权重分配，再由未占短码的合格字补空位。[八千档探测](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/52250914950)的 27 个字均已自然首选，包括「配、谢、深」。另两批[旧版失去固顶的字与其他高频候选](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/52251412393)和[扩展候选](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/52251418209)共测 100 码。两版均为次选的「甜、暗、轴」中，仅「甜」达到本轮单独审阅的五千门槛，`tfu` 改为「甜」首选并保留「舔」。`cro` 和 `kkv` 仍由「案、枕」自然首选。三码固顶从 93 增至 121，数字别名不另计。

## 大写、连字、英数与反查

前三个声母后可用大写第二码补韵，例如「输入法」`eBrWfS`；已有四个小写主码后，大写声母接续下一个字。大写不计为额外主码，`rgkn` 与 `rKgXkTn` 均可用 `<` 选择「人工智能」；`sxfk` 可用 `>` 优先选择五字以上词「科学发展观」。规则见[四主码词长直选](word-length-selection.md)。

`[` 用于自适应「×是」查询：`b[`、`bw[` 的目标为「不是」，路由由新布局各读音与 `shi4→et` 的标准二字词码重建，保留真实读音约束和学习。单字 `]` 用于重复，例如 `b]` 输出「不不」；多字、多音节的 `[`／`]` 仍分别取首字／末字。`;` 和 `/` 分别顶屏并追加「的／了」。

字母继续使用辅音 `c` 列与 `x` 载体，大写第二、小写第三；数字按本字真实带调音码生成，别名不另开重复字位。英数混输以 `dlxm` 的「哆啦A梦」回归。部件反查仍用 `u`，笔画反查、拼音反查与拆分提示沿用原键及五辅含义。空输入中文模式下按 `v` 打开键位图，桌面 SVG 与移动皮肤 PNG 同源生成。

## 生成与验证

在仓库根目录运行 `just liandao` 定向更新本方案及依赖产物，`just liandao --check` 只校验。独立命令为：

```powershell
bun scripts/generate-liandao-mapping.ts --check
bun scripts/generate-jiandao-toned.ts --check
bun scripts/align-fixed-with-sipin.ts --schema=snow_liandao --check
bun scripts/generate-liandao-shortcut-owners.ts --check
bun scripts/generate-append-shi.ts --schema=snow_liandao --check
bun scripts/generate-liandao-daily-heatmap.ts --check
bun scripts/update-liandao-docs.ts --check
bun scripts/check-pinyin-dict.ts
bun run --cwd scripts test:corpus
```

候选测试为 `spec/snow_liandao.test.yaml`，按部署隔离学习状态；纯 Lua 回归为 `spec/jiandao-toned-shape.test.lua` 和 `spec/liandao-shortcuts.test.lua`。597 个二字简词的归属由固顶表与真实音形码交叉验证。真实候选仅由 GitHub Actions 在 librime 1.13.1／1.17.0 上验证。

旧布局的 Actions 验收和 5000／5500 字实测不能代表新版。当前键频图来自页面的 2149 击键日常样本。小狼毫软链安装重新部署即可。

候选索引由 `bun scripts/prepare-runtime-assets.ts` 从生产词典重建，安装包、软链、测试暂存及性能采集共用该入口。
