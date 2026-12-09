<!-- 由 bun scripts/generate-gitee-readme.ts 从 README.md 生成，请修改源文件。 -->

# [冰雪拼音](https://input.tansongchen.com)

> 优雅、高效、个性化的中文输入体验

[简体中文](#简体中文) · [English](#english) · [繁體中文](#繁體中文) · [下载 Release](https://gitee.com/xie-chenzhu/rime-snow-pinyin/releases/latest)

<a id="简体中文"></a>
## 简体中文

配方： ℞ **snow-pinyin**

开发脚本与维护约定见 [AGENTS.md](AGENTS.md)。

六套现行双拼使用四份冻结布局：无调 21×21 的冰雪兰道／冰雪兰拼（10aaf1dda23f）、无调 21×26 的冰雪鹤道／冰雪鹤拼（FINAL_M2_D2_CGX），以及带调[冰雪莲道](docs/liandao.md)（T2121-WSX4-G8-M15-NV-QR）与[冰雪鹮道](docs/huandao.md)（T2126-QAZ7-M15-RP34-ER）。布局、辅序、键位图与 benchmark 已按当前生产配置更新，历史结果在 reports 中保留并追加对照。

[冰雪拼音](https://input.tansongchen.com)是一系列以普通话拼音为基础的中文输入方案。它们充分利用汉字的字音信息来实现自然优雅的编码；它们使用先进的离散优化技术和顶功技术来设计，使得编码十分高效；它们配备了智能算法，通过学习用户的语言习惯来个性化输入体验。

[冰雪拼音](https://input.tansongchen.com)的发布列表包括[冰雪四拼](https://input.tansongchen.com/snow4/)、[冰雪兰拼](https://input.tansongchen.com/snow3/)、[冰雪一拼](https://input.tansongchen.com/snow1/)、[冰雪兰道](https://input.tansongchen.com/snow-jiandao/)、[冰雪清韵](https://input.tansongchen.com/snow-qingyun/)、[冰雪鹤道](snow_hedao.schema.yaml)、[冰雪鹤拼](snow_hepin.schema.yaml)，以及[冰雪鹮道](docs/huandao.md)、[冰雪莲道](docs/liandao.md)和经典的[冰雪键道](snow_jiandao.schema.yaml)和[冰雪三拼](snow_sanpin.schema.yaml)。您可以阅读[冰雪奇缘](https://input.tansongchen.com/snow.html)来概览各个方案，了解它们的设计理念及优缺点。您还可以点击上述各个方案的链接以进一步了解并选择适合您的输入方案。

六套双拼顶功方案覆盖四份布局：冰雪兰道／冰雪兰拼共用 10aaf1dda23f 21×21，冰雪鹤道／冰雪鹤拼共用 FINAL_M2_D2_CGX 21×26（M=40、无飞键、无音节重码、无 630），每组分别用形辅、调辅；冰雪莲道、冰雪鹮道分别使用带调 21×21、21×26，主码已含调，后置为纯形辅。schema_id 保持兼容。

双拼迁移前最后一个完整版本 `3658e22` 的冰雪键道与冰雪三拼已作为[经典 benchmark 快照](scripts/data/legacy-schemes/3658e22/README.md)纳入仓库，包含当时的 schema、fixed 表和影响动态码长、首选后置、辅码过滤及顶功的 Lua 合同；两者也以独立 schema_id 进入发布列表，与现行方案共享系统词典及对应的现有用户词典，并可按同一模型独立复算。

经典发布版只保留迁移前声韵布局，不冻结旧功能：冰雪键道与冰雪兰道共用辅序 `12/231/24`，冰雪三拼与冰雪兰拼共用辅序 `12/213/23`；AA/AAB 动态空桶、三字及以上简拼大写补韵、630、字母、临时数字、生僻字补空及上游通用修复均按经典音码重新迁移，详见[上游迁移审计](reports/经典键道三拼上游迁移审计.md)。

发布页面同时提供同文（Android）的 `.trime.yaml` 皮肤包和元书（iOS、Android）的 `.cskin` 皮肤包；皮肤需与输入方案分别安装，布局预览、选择与导入说明见[手机皮肤](https://input.tansongchen.com/#手机皮肤)。触屏布局暂不提供冰雪一拼专用的并击键盘。

九个需要记忆布局的方案内置[键位图](docs/keymaps.md)：桌面端在空输入时以独立的 `e`／`v` 切换 SVG 浮窗；本项目的元书皮肤上滑工具栏“中文”、同文主题长按“中文”即可进入九方案 PNG 键位图页。桌面浮窗由无控制台的跨平台常驻 helper 显示，不再启动 PowerShell。

### 反查入口

以下引导键均为小写。拼音反查输入普通话全拼；笔画码按“横、竖、撇、点、折”的顺序列出；部件反查连续输入各部件的全拼，不加分隔符。反查码末尾可选加 `'` 结束当前反查段。

| 方案 | 拼音反查 | 笔画反查 | 部件全拼反查 |
| --- | --- | --- | --- |
| 冰雪四拼 | `a`＋全拼 | `u`＋`eiuoa` | `u`＋连续部件全拼 |
| 冰雪兰拼、冰雪三拼 | `a`＋全拼 | `u`＋`ivuao` | `u`＋连续部件全拼 |
| 冰雪兰道、冰雪莲道、冰雪键道 | `a`＋全拼 | `u`＋`viuoa` | `u`＋连续部件全拼 |
| 冰雪鹤道、冰雪鹤拼、冰雪鹮道 | `a`＋全拼 | `u`＋`eiuoa` | `u`＋连续部件全拼 |
| 冰雪清韵 | 反引号＋全拼 | 反引号＋`eiuoa` | 反引号＋连续部件全拼 |
| 冰雪一拼 | 不提供 | 不提供 | 不提供 |

例如，部件“王＋炎”连续写成 `wangyan`，在冰雪四拼、冰雪兰拼、冰雪兰道、冰雪键道、冰雪三拼、冰雪鹤道、冰雪鹤拼中输入 `uwangyan` 可查“琰”；冰雪清韵输入 `` `wangyan``。候选注释显示目标字拼音，如 `yan3`。上述以 `a` 引导的方案可输入 `ashi` 按拼音反查“是”；`ueiuoa` 是使用 `eiuoa` 笔画序方案的“横竖撇点折”反查。冰雪清韵对应输入 `` `shi`` 与 `` `eiuoa``。

部件词库来自 [rime-radical-pinyin](https://github.com/mirtlecn/rime-radical-pinyin)，发布包已包含所需文件。直接把源码仓库作为 Rime 用户目录时，先初始化子模块并运行 `bun scripts/link.ts link`，再重新部署以生成部件词典。

### FINAL_M2_D2_CGX 21×26 双拼

冰雪鹤道（[`snow_hedao`](snow_hedao.schema.yaml)）与冰雪鹤拼（[`snow_hepin`](snow_hepin.schema.yaml)）现共用 [FINAL_M2_D2_CGX 21×26 布局](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json)，仓库标识为 `FINAL_M2_D2_CGX`，来源冻结、迁移审计与验证步骤见 [FINAL_M2_D2_CGX 布局说明](docs/hedao.md)。布局在 [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 上无音节重码，M-R2 `40`，全声母／字母声母／传统声母／韵母乱序度 A/I/D/V `7/4/2/2`；按 21×26 原生四码封顶、跨词长联合候选池与 `soft-page-fill-v2` 计分，方案专属稳健结果为 CKT v5.1 `9.10183758460684`、CKT v5.2 `9.105623130577985`、CKT 6.1 v7 `8.81458596404546`。

五辅语义保持“折横撇竖点→`AEUIO`、一二三四轻→`IEUAO`”，按形义序观察声调仍为 `42310`。冰雪鹤道的二／三／四字词形辅序为 `12/12/24`，冰雪鹤拼的调辅序为 `21/12/21`；记号表示从各字位依次取辅码，运行规则以方案文件为准。

**声母—韵母映射**

![FINAL_M2_D2_CGX 21×26 双拼声韵键盘图](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**日常八场景文稿纯双拼键频图（含标点）**

![FINAL_M2_D2_CGX 21×26 双拼纯双拼键频图](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

键频图由 benchmark 页面内置的 `r9MacroHeat` 从现行布局直接导出，使用 2149 击键的日常八场景文稿，只统计纯双拼与文稿标点，不含五辅键、空格和选重。

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**十一场景 5500 字最优路径全按键键频图**

按当前最优路径统计全部实际按键，包含辅码、Space、Shift、标点、词长直选与选重；每键显示次数及占总按键的百分比，颜色按本图最高键频归一化。第十篇与独立赛文按两个场景计入。

**冰雪鹤道（RC26-39a5bfdc045342cd 21×26）** · 9615 键；Space 395、Shift 158、选重 0。

![冰雪鹤道（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼（RC26-39a5bfdc045342cd 21×26）** · 9684 键；Space 374、Shift 168、选重 0。

![冰雪鹤拼（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-tone-5500-keyboard-heat.svg)

[十二方案完整热力图](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始键频数据](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### 声韵编码规则

声母及零声母载体使用下列首键：

| 声母／载体 | 首键 | 声母／载体 | 首键 | 声母／载体 | 首键 |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `P` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `K` | `h` | `H` | `j` | `J` |
| `q` | `F` | `x` | `Y` | `zh` | `Q` |
| `ch` | `X` | `sh` | `V` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `J` | `E` | `J` | `O` | `J` |
| `W` | `Y` | `Y` | `W` | `YU` | `W` |

韵母使用下列次键；`v/van/ve/vn` 表示 ü 系：

| 韵母 | 次键 | 韵母 | 次键 | 韵母 | 次键 |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `A` | `ai` | `X` | `an` | `O` |
| `ang` | `N` | `ao` | `L` | `e` | `H` |
| `ei` | `C` | `en` | `D` | `eng` | `J` |
| `er` | `C` | `i` | `I` | `ia` | `B` |
| `ian` | `S` | `iang` | `G` | `iao` | `Z` |
| `ie` | `W` | `in` | `F` | `ing` | `E` |
| `iong` | `M` | `iu` | `Q` | `o` | `K` |
| `ong` | `M` | `ou` | `Y` | `u` | `U` |
| `ua` | `S` | `uai` | `E` | `uan` | `R` |
| `uang` | `G` | `ui` | `P` | `un` | `T` |
| `uo` | `K` | `v` | `P` | `van` | `R` |
| `ve` | `V` | `vn` | `T` |  |  |

- [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 的 399 个音节全部拥有唯一双拼码；静态 21×26 键域有 147 个空码。按当前系统词典的实际占用口径运行时有 142 个 `AU` 空码，其中 132 个为 `AA`、10 个为 `AB`。
- 单字主码为 `AU`。继续输入声母可进入 `AUA/AAA` 等词语路由，辅码只在相应阶段追加；二／三／四字词的方案专属辅序以上文 `12/12/24` 与 `21/12/21` 为准。
- 冰雪鹤道的形辅键为 `A/E/U/I/O = 折/横/撇/竖/点`；冰雪鹤拼的调辅键为 `I/E/U/A/O = 一/二/三/四/轻`。空码补字只查询系统词典，不受个人词频影响。

#### 英数入口

两个 21×26 方案共用同一套字母入口。21 个辅音字母通常使用“字母原键 + `n`”，其中 `D/X/Y` 分别使用 `db/xk/yj`；五个元音字母使用 `x` 载体。入口只借用已有汉字候选的占用桶，不消耗空码；原汉字保持首选，大写、小写字母固定为第 2、3 候选。下表的“原首选”由当前冻结词典与映射计算，完整审计数据见 [字母桶配置](config/shenyun-21x26-letter-buckets.json)。

| 字母 | 输入码 | 原首选 | 字母 | 输入码 | 原首选 |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | 囊 |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | 嗲 | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | 桑 |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 养 |
| K | `kn` | 扛 | X | `xk` | 戳 |
| L | `ln` | 狼 | Y | `yj` | 嗡 |
| M | `mn` | 忙 | Z | `zn` | 脏 |

三套 21×26 方案的 0～10 数字固顶别名均已启用。优先复用对应汉字数字已有的最短固顶码；没有三码以内固顶时，使用该字的主码加第一形辅／调辅。已有汉字首选与字母第 2、3 位保持不变，数字追加在其后；不占用声声空桶。

| 数字 | 冰雪鹤道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `le` | `le` | `li` |
| 一／1 | `wie` | `wii` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `s` | `s` | `cm` |
| 四／4 | `si` | `si` | `cfi` |
| 五／5 | `yu` | `yu` | `wy` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qv` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jq` | `jq` | `jt` |
| 十／10 | `viu` | `vie` | `sru` |

字母和数字均不侵占 `ABA` 的 `21×5×21=2205` 个状态，既有 `AAB`、`AAAB` 路由也保持不变。

三套 21×26 方案共用 [SBS 声辅声混合入口](docs/sbs.md)：二字词按「声₁韵₁声₂」在三码即可选词；三字词按「声₁辅₂声₃」进入，辅序统一为 `2123`；第四键为声母时转入四字词「声₁辅₂声₃声₄」，辅序统一为 `214`。新增词语与相同输入的二字词混排，最多六码；重复字位取下一形辅，冰雪鹤拼则在声调后取首笔。标准入口继续沿用原辅序。

### 10aaf1dda23f 21×21 双拼

冰雪兰道（`snow_landao`）与冰雪兰拼（`snow_lanpin`）现共用 [10aaf1dda23f 21×21 布局](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json)，仓库标识为 `10aaf1dda23f`，来源冻结、迁移审计与验证步骤见 [10aaf1dda23f 布局说明](docs/landao.md)。布局沿用与冰雪莲道同源的 WSX4 声母底盘，指标为 M-R2 `41`、全声母／字母声母／传统声母／韵母乱序度 A/I/D/V `5/2/2/5`；按传统 21×21 原生路由与方案专属稳健辅序计分，CKT v5.1 `9.578674234023433`、CKT v5.2 `9.579657693775648`、CKT 6.1 v7 `9.48758658795866`。

五辅语义保持「折横撇竖点→`AVUIO`、一二三四轻→`IVUAO`」，按形义序观察声调同为 `42310`。冰雪兰道的二／三／四字词形辅序为 `12/231/23`，冰雪兰拼的调辅序为 `12/213/21`；三字词保留完整三辅键路由，二字词与四字词共享四码主码候选竞争池。

**声母—韵母映射**

![10aaf1dda23f 21×21 双拼声韵键盘图](docs/shenyun-10aaf1dda23f-keyboard.svg)

**日常八场景文稿纯双拼键频图（含标点）**

![10aaf1dda23f 21×21 双拼纯双拼键频图](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

键频图由 benchmark 页面内置的 `r9MacroHeat` 从现行布局直接导出，使用 2149 击键的日常八场景文稿，只统计纯双拼与文稿标点，不含五辅键、空格和选重。

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**十一场景 5500 字最优路径全按键键频图**

按当前最优路径统计全部实际按键，包含辅码、Space、Shift、标点、词长直选与选重；每键显示次数及占总按键的百分比，颜色按本图最高键频归一化。第十篇与独立赛文按两个场景计入。

**旧布局实测：** 以下两图属于 UED-3158ce08b5bc；当前 10aaf1dda23f 尚待 GitHub Actions 采集候选并重测 5000／5500 字，旧键数不作当前生产成绩。

**冰雪兰道（UED-3158ce08b5bc 21×21）** · 9404 键；Space 343、Shift 259、选重 0。

![冰雪兰道（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼（UED-3158ce08b5bc 21×21）** · 9471 键；Space 365、Shift 271、选重 0。

![冰雪兰拼（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-tone-5500-keyboard-heat.svg)

[十二方案完整热力图](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始键频数据](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### 声韵编码规则

声母及零声母载体使用下列首键：

| 声母／载体 | 首键 | 声母／载体 | 首键 | 声母／载体 | 首键 |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `C` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `S` | `h` | `H` | `j` | `J` |
| `q` | `Q` | `x` | `X` | `zh` | `K` |
| `ch` | `P` | `sh` | `E` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `R` | `E` | `R` | `O` | `R` |
| `W` | `W` | `Y` | `Y` | `YU` | `Y` |

韵母使用下列次键；`v/van/ve/vn` 表示 ü 系：

| 韵母 | 次键 | 韵母 | 次键 | 韵母 | 次键 |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `S` | `ai` | `K` | `an` | `N` |
| `ang` | `M` | `ao` | `Z` | `e` | `D` |
| `ei` | `Y` | `en` | `L` | `eng` | `T` |
| `er` | `Y` | `i` | `F` | `ia` | `D` |
| `ian` | `L` | `iang` | `M` | `iao` | `Q` |
| `ie` | `C` | `in` | `B` | `ing` | `P` |
| `iong` | `E` | `iu` | `G` | `o` | `G` |
| `ong` | `E` | `ou` | `W` | `u` | `H` |
| `ua` | `C` | `uai` | `P` | `uan` | `B` |
| `uang` | `Q` | `ui` | `R` | `un` | `X` |
| `uo` | `J` | `v` | `R` | `van` | `T` |
| `ve` | `K` | `vn` | `H` |  |  |

- [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 形成 355 个唯一码和 43 个重码桶（含三音节桶 `CL`），静态键域有 86 个空码；按当前系统词典的实际占用口径运行时有 83 个 `AA` 空码，包含保留码 `qz`、`zq`。
- 冰雪兰道使用形辅键 `A/V/U/I/O = 折/横/撇/竖/点`，冰雪兰拼使用调辅键 `I/V/U/A/O = 一/二/三/四/轻`；`j/q/x` 后的 ü 系按 `v/van/ve/vn` 统一编码。
- 两个方案均启用 105 个声辅单字与 `SS/SSB/SBB` 联合唯一去重简词（空槽不强填，各路径三键内简码字词交集为空）；大写补韵、动态空桶和多字词辅码按各方案文件中的现行规则运行。

#### 英数入口

冰雪兰道与冰雪兰拼共用字母基码：21 个辅音字母使用“字母原键 + `c`”，五个元音使用 `A=xw、I=xl、O=xd、U=xh、V=xg`。冰雪兰道直接使用基码，原汉字保持首选，大写、小写字母为第 2、3 候选；冰雪兰拼在基码后追加轻声键 `o`，大写、小写字母为第 1、2 候选。即使字母码与真实音节重合，固定候选顺序也保持不变。

数字与对应汉字共用码位；存在汉字候选时数字追加在其后，不占用额外空码。

| 数字 | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `y` | `y` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `whv` | `whu` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### 带调双拼：冰雪莲道与冰雪鹮道

冰雪莲道沿用冰雪兰道的主码路由、630 与大写补韵；冰雪鹮道沿用冰雪鹤道的四码顶、三键简拼与候选处理。两者都把声调融入第二码，随后只补键道形辅；二、三声同区，一声、轻声同区，并非五声各自完全分离。单字最多四辅，标准一至四字词最长六码。声声空桶按各自标准二字词辅序的反序，逐字取两辅至六码。

| 属性 | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | `snow_huandao` | `snow_liandao` |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| 宿主键域 | 21×26 | 21×21 |
| 声调位置 | 第二码内，不追加独立调辅 | 第二码内，不追加独立调辅 |
| 形辅序（二／三／四字） | `21/12/42` | `21/231/14` |
| 形义序（折横撇竖点） | `AEUIO` | `AVUIO` |
| 研究音节／占用桶／静态空桶 | 1407 / 515 / 31 | 1407 / 426 / 15 |
| 运行时可用声声空桶 | 29 | 13 |
| 记忆下限／守门 M-T1 | 15 / 19[1](#readme-note-zh-benchmark-toned) | 15 / 20[1](#readme-note-zh-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.104905 |
| CKT v5.2 | 8.637805[2](#readme-note-zh-benchmark-v52) | 9.203475[2](#readme-note-zh-benchmark-v52) |
| 键位图 | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**日常八场景连续双拼键频图（含标点）**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

直接读取 benchmark 中同一篇 2149 击键日常文稿的带调主码键频；声调已合入第二码，不另计调键。不含后置形辅、空格与选重。

<!-- benchmark-heatmaps:liandao -->

**十一场景 5500 字最优路径全按键键频图**

按当前最优路径统计全部实际按键，包含辅码、Space、Shift、标点、词长直选与选重；每键显示次数及占总按键的百分比，颜色按本图最高键频归一化。第十篇与独立赛文按两个场景计入。

**旧布局实测：** 本图属于 CR-REF；当前 WSX 布局尚待 GitHub Actions 采集候选并重测 5000／5500 字，不将旧键数作为当前生产成绩。

**冰雪莲道（CR-REF-7e650f7a4c 21×21 带调）** · 9437 键；Space 341、Shift 301、选重 0。

![冰雪莲道（CR-REF-7e650f7a4c 21×21 带调） · 5500](docs/benchmark-liandao-5500-keyboard-heat.svg)

[十二方案完整热力图](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始键频数据](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

声母／零声母、输入示例、字母占用桶、固顶同码和运行时空桶规则见[冰雪莲道](docs/liandao.md)。研究音节域的静态空码与运行时声声空桶使用不同词典和口径，不能互相替代。配置是生成来源。

| 韵母组 | 4 声 | 2/3 声 | 1/5 声 |
| --- | --- | --- | --- |
| a / ia / iou / ou / ua | `W` | `S` | `X` |
| ao / eng / er / iao / ueng / v | `E` | `D` | `C` |
| i | `T` | `G` | `B` |
| ai / ang / iang / uai / uang | `Y` | `H` | `N` |
| en / in / ing / io / iong / o / ong / uen / uo / vn | `Q` | `K` | `M` |
| e / ei / ie / uei / ve | `P` | `L` | `Z` |
| u | `W` | `J` | `B` |
| an / ian / uan / van | `R` | `F` | `N` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**日常八场景连续双拼键频图（含标点）**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

直接读取 benchmark 中同一篇 2149 击键日常文稿的带调主码键频；声调已合入第二码，不另计调键。不含后置形辅、空格与选重。

<!-- benchmark-heatmaps:huandao -->

**十一场景 5500 字最优路径全按键键频图**

按当前最优路径统计全部实际按键，包含辅码、Space、Shift、标点、词长直选与选重；每键显示次数及占总按键的百分比，颜色按本图最高键频归一化。第十篇与独立赛文按两个场景计入。

**旧布局实测：** 本图属于 R2；当前 RP34-ER 尚待 GitHub Actions 采集候选并重测 5000／5500 字，旧键数不作当前生产成绩。

**冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调）** · 9598 键；Space 387、Shift 177、选重 0。

![冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调） · 5500](docs/benchmark-huandao-5500-keyboard-heat.svg)

[十二方案完整热力图](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始键频数据](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

声母／零声母、输入示例、字母占用桶、固顶同码和运行时空桶规则见[冰雪鹮道](docs/huandao.md)。研究音节域的静态空码与运行时声声空桶使用不同词典和口径，不能互相替代。配置是生成来源。

| 韵母组 | 2/3 声 | 4 声 | 1/5 声 |
| --- | --- | --- | --- |
| a / er / ia / iong / ong / ua | `Q` | `A` | `Z` |
| ao / iao | `W` | `S` | `X` |
| ang / iang / uang | `E` | `D` | `C` |
| i | `R` | `F` | `V` |
| iou / ou | `T` | `G` | `B` |
| u | `Y` | `H` | `N` |
| an / ian / uan / van | `U` | `J` | `M` |
| en / ing / io / o / uen / uo / v | `I` | `K` | `N` |
| e / ei / eng / ie / uei / ueng / ve | `O` | `L` | `M` |
| ai / in / uai / vn | `P` | `H` | `B` |

### 固顶、空桶与逐级简码

普通声辅辅、声声、声声辅简词保留标准二字词路径的首选资格；ABA 沿用词频、学习和动态后置，不额外安排人工首选归属。仅少量高频、易记且输出稳定的标点快捷入口可以跨路径让位，逐码清单见[易记入口](docs/easy-shortcuts.md)，规则边界见[短路径归属](docs/shortcut-ownership.md)。

- 冰雪鹤道、冰雪鹤拼的现行 fixed 表各含 21 个一级简码、340 个二码单字、102／109 个二简词和 26 个字母入口；二简词只占不与单字音节冲突的码位，两个方案没有 630 区。
- 冰雪鹤道另有 114 个三级单字固顶，冰雪鹮道另有 97 个，均为两码主码加第一形辅，与短码固定单字不重复；先筛选通用字与当前读音权重门槛，再按有限偏好排序，四拼短码只作同分参考，见[选字原则](docs/fixed-candidates.md)。
- 冰雪兰道、冰雪兰拼现含 413／414 个二码单字、82 个二简词、206／197 个声声辅简词，630 区均含 105 个声辅单字与 525 个声辅辅词（冰雪兰道全为二字词，冰雪兰拼含两个多字补位）；各路径简码字词完全去重、交集为空，空槽不强填。
- 冰雪兰道、冰雪兰拼及对应经典方案的大写字母用于三字及以上简拼补韵：前三字可写成 `A[U]A[U]A[U]`，第四字起只取声母；已有四个小写声母后，大写字母恢复为下一字声母。

### 现行双拼与原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) benchmark

下表使用当前四份生产布局的冻结数据，并以原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 作为外部参照。

无调除首道外评星；全部方案比较金牌；除首道外全部方案按排名标蓝色菱形（含无调与带调）。并列及可比性见表后图例和脚注。

| 指标 | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26 | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21 | FINAL_M2_D2_CGX 21×26 | 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) | 何为好 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M-R2 记忆项 | **15 / 19 (M-T1)**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **15 / 20 (M-T1)**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **40** ★★ | **41** ★ | 44 | 51 | 越低越好 |
| 全声母／字母声母／传统声母／韵母乱序度 A/I/D/V | 5 / 2 / 2 / 5[1](#readme-note-zh-benchmark-toned) | 5 / 2 / 2 / 5[1](#readme-note-zh-benchmark-toned) | **7 / 4 / 2 / 2** ★★ 🔷 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A、I 为诊断；仍按 D+V 越低越好 |
| 飞键成分（声母／零声母组／韵母） | **0 / 0 / 0**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **0 / 0 / 0**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | 越少越好 |
| [FA-1](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 逻辑审计 | **100.000000**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **100.000000**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | 97.708694 | 99.763391 | 越高越一致 |
| [LU-v1r](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 逻辑均匀度 | 75.121291[1](#readme-note-zh-benchmark-toned) | 74.831736[1](#readme-note-zh-benchmark-toned) | **83.486154** ★★ 🔷 🥇 | **79.385336** ★ 🔹 | 78.897555 | 83.107434 | 越高越统一 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 唯一码／唯一率 | **515 / 36.603%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **426 / 30.277%**[1](#readme-note-zh-benchmark-toned) 🔹 | **399 / 100.000%** ★★ | 355 / 88.972% | **372 / 93.233%** ★ | 399 / 100.000% | 越高越好 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 重码桶 | 402[1](#readme-note-zh-benchmark-toned) | 378[1](#readme-note-zh-benchmark-toned) | **0** ★★ 🔷 🥇 | 43 | **27** ★ 🔹 | 0 🥇 | 越低越好 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 受影响音节／占比 | 1294 / 91.969%[1](#readme-note-zh-benchmark-toned) | 1359 / 96.588%[1](#readme-note-zh-benchmark-toned) | **0 / 0.000%** ★★ 🔷 🥇 | 87 / 21.805% | **54 / 13.534%** ★ 🔹 | 0 / 0.000% 🥇 | 越低越好 |
| 频率加权 S2 miss | 15.943%[1](#readme-note-zh-benchmark-toned) | 18.020%[1](#readme-note-zh-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | 2.068% | **0.929%** ★ 🔹 | 0.000% 🥇 | 越低越好 |
| S2 补全平均码长 | 2.998938[1](#readme-note-zh-benchmark-toned) | 3.041963[1](#readme-note-zh-benchmark-toned) | **2.000000** ★★ 🔷 🥇 | 2.097424 | **2.072546** ★ 🔹 | 2.000000 🥇 | 越低越好 |
| S2 补全中心时间（ms） | 203.165[1](#readme-note-zh-benchmark-toned) | 209.892[1](#readme-note-zh-benchmark-toned) | **69.451** ★★ 🔷 🥇 | **89.817** ★ 🔹 | 90.257 | 79.890 | 越低越好 |
| S2 异键同指率 | 7.255%[1](#readme-note-zh-benchmark-toned) | 7.653%[1](#readme-note-zh-benchmark-toned) | **4.642%** ★★ 🔷 🥇 | **5.989%** ★ 🔹 | 11.638% | 11.343% | 越低越好 |
| 综合补全 [CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) | **8.577115**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.923912**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.589625** ★★ | **9.685188** ★ | 10.000000 | 9.461105 | 越低越好 |
| 综合补全 [CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) | **8.683308**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 9.238595[1](#readme-note-zh-benchmark-toned) | **9.080591** ★★ 🔹 | **9.576771** ★ | 10.000000 | 9.184607 | 越低越好 |
| 综合补全 CKT v5 | **8.616889**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 9.206413[1](#readme-note-zh-benchmark-toned) | **9.092312** ★★ 🔹 | **9.578674** ★ | 10.000000 | 9.195422 | 越低越好 |
| 综合补全 CKT v5.1 | **8.625747**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 9.201277[1](#readme-note-zh-benchmark-toned) | **9.101838** ★★ 🔹 | **9.578674** ★ | 9.999357 | 9.202834 | 越低越好 |
| [A7E-v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系综当量 | 10.836324[1](#readme-note-zh-benchmark-toned) | 10.987518[1](#readme-note-zh-benchmark-toned) | **10.621373** ★★ 🔷 | —[3](#readme-note-zh-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | 越低越好 |
| [A7E-v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系综当量 | 10.882708[1](#readme-note-zh-benchmark-toned) | 11.046503[1](#readme-note-zh-benchmark-toned) | **10.684496** ★★ 🔷 | —[3](#readme-note-zh-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | 越低越好 |
| [A7E-v5](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系综当量 | **10.034586**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 10.419670[1](#readme-note-zh-benchmark-toned) | **10.315249** ★★ 🔹 | **11.108142** ★ | 11.478960 | 11.091225 | 越低越好 |
| [A7E-v6-CW150](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) | **8.358413**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.695485**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.368877** ★★ | **9.830891** ★ | 10.000000 | 9.589632 | 越低越好 |
| 八轨综合选重率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | **0.609%** ★★ 🔷 | **1.230%** ★ 🔹 | 1.532% | 0.572% 🥇 | 越低越好 |
| 八轨第一辅键率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | **20.616%** ★★ 🔷 | **24.796%** ★ 🔹 | 26.413% | 19.746% 🥇 | 越低越好 |
| 八轨第二辅键率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | **4.387%** ★★ 🔷 | **6.310%** ★ 🔹 | 7.201% | 4.158% 🥇 | 越低越好 |
| 日常左右手负载／左手占比 | **1099:1050 / 51.140%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 1281:868 / 59.609%[1](#readme-note-zh-benchmark-toned) | **997:1152 / 46.394%** ★ | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ 🔹 | 1004:1145 / 46.719% | 越接近 50% 越平衡 |
| 日常同手率 | 46.347%[1](#readme-note-zh-benchmark-toned) | 49.232%[1](#readme-note-zh-benchmark-toned) | **39.739%** ★★ 🔷 🥇 | 47.929% | **45.882%** ★ 🔹 | 45.416% | 越低越好；非独立速度结论 |
| 日常平均有效距离 | 0.725059[1](#readme-note-zh-benchmark-toned) | 0.806019[1](#readme-note-zh-benchmark-toned) | **0.685068** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | 越低越好 |
| 20 合同 QAZ 左小指组峰值 | **12.539%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **15.488%**[1](#readme-note-zh-benchmark-toned) 🔹 | 17.637% | **16.786%** ★★ | **17.160%** ★ | 16.661% | 越低越好 |
| 20 合同 P 区右小指组峰值 | 3.355%[1](#readme-note-zh-benchmark-toned) | 4.516%[1](#readme-note-zh-benchmark-toned) | **3.150%** ★ 🔹 | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | 越低越好 |
| 20 合同最大单指峰值 | **28.218%**[1](#readme-note-zh-benchmark-toned) 🔹 | **25.279%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 35.359% | **28.705%** ★★ | **29.531%** ★ | 29.271% | 越低越好 |
| 日常纯双拼移动手分数（含标点） | 126.615[1](#readme-note-zh-benchmark-toned) | 113.116[1](#readme-note-zh-benchmark-toned) | **136.979** ★ 🔹 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | 越高越好 |
| S2 主键区占比 | 41.966%[1](#readme-note-zh-benchmark-toned) | 40.977%[1](#readme-note-zh-benchmark-toned) | 40.342% | **51.374%** ★★ 🔷 🥇 | **49.001%** ★ 🔹 | 36.600% | 越高越好 |
| 20 合同 TYB 双食指组峰值 | **12.779%**[1](#readme-note-zh-benchmark-toned) 🔷 | 17.811%[1](#readme-note-zh-benchmark-toned) | **12.840%** ★★ 🔹 | 14.902% | **14.733%** ★ | 12.358% 🥇 | 越低越好 |
| 20 合同主键区下限 | 27.713%[1](#readme-note-zh-benchmark-toned) | 26.826%[1](#readme-note-zh-benchmark-toned) | 29.717% | **34.748%** ★★ 🔷 🥇 | **30.815%** ★ 🔹 | 24.243% | 越高越好 |
| 音节域大小（无调／带调） | 1407[1](#readme-note-zh-benchmark-toned) | 1407[1](#readme-note-zh-benchmark-toned) | 399 | 399 | 399 | 399 | 观察分布，不单独判优 |
| 静态空码（399／1407 音节域） | 31[1](#readme-note-zh-benchmark-toned) | 15[1](#readme-note-zh-benchmark-toned) | **147** ★★ 🔷 | **86** ★ 🔹 | 69 | 277 🥇 | 越高越好 |
| 综合补全 CKT 6.1 v7 | **8.321061**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 9.104905[1](#readme-note-zh-benchmark-toned) | **8.814586** ★★ 🔹 | **9.487587** ★ | 10.000000 | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×2 | **7.862209**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 8.874152[1](#readme-note-zh-benchmark-toned) | **8.659377** ★★ 🔹 | **9.480619** ★ | 10.000000 | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×3 | **7.563570**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 8.717146[1](#readme-note-zh-benchmark-toned) | **8.585231** ★★ 🔹 | **9.481779** ★ | 10.000000 | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×5 | **7.185562**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.513791**[1](#readme-note-zh-benchmark-toned) 🔹 | **8.518130** ★★ | **9.489765** ★ | 10.000000 | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 综合补全 CKT v5.2[2](#readme-note-zh-benchmark-v52) | **8.637805**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 9.203475[1](#readme-note-zh-benchmark-toned) | **9.105623** ★★ 🔹 | **9.579658** ★ | 10.000000 | 9.208870 | 越低越好 |
| CKT v5.2 认知成本 ×2 | **8.246902**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.949147**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.045474** ★★ | **9.556647** ★ | 10.000000 | 9.120877 | 越低越好 |
| CKT v5.2 认知成本 ×3 | **7.983877**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.765617**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.028431** ★★ | **9.542242** ★ | 10.000000 | 9.082275 | 越低越好 |
| CKT v5.2 认知成本 ×5 | **7.634934**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **8.516281**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.023525** ★★ | **9.525817** ★ | 10.000000 | 9.048291 | 越低越好 |
| v5.2 加权运动耗时（ms） | **339.680**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 344.850[1](#readme-note-zh-benchmark-toned) | **340.210** ★★ 🔹 | **346.820** ★ | 358.648 | 344.268 | 越低越好 |
| v5.2 加权认知耗时（ms） | **55.632**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 82.723[1](#readme-note-zh-benchmark-toned) | **78.809** ★★ 🔹 | **98.764** ★ | 107.694 | 75.256 | 越低越好 |
| v5.2 加权有效耗时（ms） | **395.312**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 427.573[1](#readme-note-zh-benchmark-toned) | **419.019** ★★ 🔹 | **445.584** ★ | 466.343 | 419.524 | 越低越好 |
| v5.2 第一辅键率 | **15.788%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 21.725%[1](#readme-note-zh-benchmark-toned) | **20.616%** ★★ 🔹 | **24.796%** ★ | 26.413% | 19.746% | 越低越好 |
| v5.2 第二辅键率 | **2.352%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 4.719%[1](#readme-note-zh-benchmark-toned) | **4.350%** ★★ 🔹 | **6.209%** ★ | 7.087% | 4.116% | 越低越好 |
| v5.2 第三辅键率 | **0.000%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 0.668%[1](#readme-note-zh-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | **0.814%** ★ | 1.060% | 0.000% 🥇 | 越低越好 |
| v5.2 终局选重率 | **0.184%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **0.209%**[1](#readme-note-zh-benchmark-toned) 🔹 | **0.589%** ★ | **0.499%** ★★ | 0.604% | 0.553% | 越低越好 |
| v5.2 平均扫描排除候选数 | **0.002133**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **0.002551**[1](#readme-note-zh-benchmark-toned) 🔹 | **0.007462** ★ | **0.006245** ★★ | 0.007673 | 0.007006 | 越低越好 |
| v5.2 平均翻页次数 | **0.000000**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 0.000007[1](#readme-note-zh-benchmark-toned) | 0.000012 | **0.000006** ★★ 🔹 | **0.000011** ★ | 0.000009 | 越低越好 |
| v5.2 平均编码按键数 | **3.762088**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **3.771123**[1](#readme-note-zh-benchmark-toned) 🔹 | **3.836429** ★ | **3.818193** ★★ | 3.845605 | 3.816075 | 越低越好 |
| v5.2 单倍成本点最优（非生产辅序） | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| v5.2 加倍成本点最优（非生产辅序） | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 未重选辅序[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| v5.2 终局主键区占比 | 41.602%[1](#readme-note-zh-benchmark-toned) | 40.387%[1](#readme-note-zh-benchmark-toned) | 38.208% | **44.043%** ★ 🔹 | **44.760%** ★★ 🔷 🥇 | 36.394% | 越高越好 |
| v5.2 终局上排占比 | 33.776%[1](#readme-note-zh-benchmark-toned) | 36.155%[1](#readme-note-zh-benchmark-toned) | 39.611% | 33.274% | 32.858% | 40.950% | 观察分布，不单独判优 |
| v5.2 终局下排占比 | 24.622%[1](#readme-note-zh-benchmark-toned) | 23.458%[1](#readme-note-zh-benchmark-toned) | 22.180% | 22.684% | 22.382% | 22.656% | 观察分布，不单独判优 |
| v5.2 终局左小指负载 | **8.407%**[1](#readme-note-zh-benchmark-toned) 🔹 | **7.801%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 10.236% | **8.522%** ★★ | **9.785%** ★ | 8.520% | 越低越好 |
| v5.2 终局右小指负载 | 3.139%[1](#readme-note-zh-benchmark-toned) | 3.822%[1](#readme-note-zh-benchmark-toned) | **2.507%** ★ 🔹 | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | 越低越好 |
| v5.2 终局最大单指负载 | 27.387%[1](#readme-note-zh-benchmark-toned) | **24.561%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 27.985% | **25.631%** ★★ 🔹 | **26.453%** ★ | 27.032% | 越低越好 |
| v5.2 终局左手占比 | **52.407%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 57.458%[1](#readme-note-zh-benchmark-toned) | **53.831%** ★★ 🔹 | **57.412%** ★ | 57.638% | 53.750% | 越接近 50% 越平衡 |
| v5.2 终局异键同指率 | 10.000%[1](#readme-note-zh-benchmark-toned) | 9.790%[1](#readme-note-zh-benchmark-toned) | **8.956%** ★★ 🔷 🥇 | **9.551%** ★ 🔹 | 10.536% | 10.581% | 越低越好 |
| v5.2 终局同指率 | 13.693%[1](#readme-note-zh-benchmark-toned) | 13.766%[1](#readme-note-zh-benchmark-toned) | **12.635%** ★★ 🔷 🥇 | **13.506%** ★ 🔹 | 16.442% | 15.933% | 越低越好 |
| v5.2 终局同手率 | 48.691%[1](#readme-note-zh-benchmark-toned) | 48.447%[1](#readme-note-zh-benchmark-toned) | **43.210%** ★★ 🔷 🥇 | **47.071%** ★ 🔹 | 49.134% | 47.045% | 越低越好 |
| v5.2 终局交替率 | 51.309%[1](#readme-note-zh-benchmark-toned) | 51.553%[1](#readme-note-zh-benchmark-toned) | **56.790%** ★★ 🔷 🥇 | **52.929%** ★ 🔹 | 50.866% | 52.955% | 越高越好 |
| 带调原生四轨主键区下限 | **35.628%**[1](#readme-note-zh-benchmark-toned) 🔹 | **37.645%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 越高越好 |
| 带调原生四轨左小指峰值 | **10.461%**[1](#readme-note-zh-benchmark-toned) 🔹 | **9.049%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 带调原生四轨右小指峰值 | **3.393%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | **4.359%**[1](#readme-note-zh-benchmark-toned) 🔹 | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 带调原生四轨最大单指峰值 | **27.837%**[1](#readme-note-zh-benchmark-toned) 🔹 | **26.146%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 带调原生四轨 TYB 峰值 | **15.503%**[1](#readme-note-zh-benchmark-toned) 🔹 | **15.446%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 不适用[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 四码五截面平均跨词长受影响率 | **4.555%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 7.013%[1](#readme-note-zh-benchmark-toned) | **5.251%** ★★ 🔹 | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |
| 四码五截面平均跨词长首选损失率 | **1.334%**[1](#readme-note-zh-benchmark-toned) 🔷 🥇 | 2.137%[1](#readme-note-zh-benchmark-toned) | **1.821%** ★★ 🔹 | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | —[3](#readme-note-zh-benchmark-missing) | 越低越好 |

★★／★：仅在本表全部无调方案中评价，[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 除外，分别标记第一／第二名；🔷／🔹：比较本表除[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 外的全部方案，分别标记第一／第二名，无调与带调均可获标；🥇：比较本表所有有效数值的方案（含首道与带调）。三个范围独立，可同时标记；并列采用竞赛排名，缺测／不适用不参评，分布说明项不判优。跨合同排名比较所列模型值，边界见脚注。

CKT 6.1 v7 采用已修正的五轨模型（含五字以上词），按键域冻结 q；每一费用倍率下经典键道／三拼的主分均值为 10，无调布局列为形、调两成员最终主分的算术平均。[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 缺少同口径 v7 数据，显示「—」。CKT 5.2 沿用原四轨及各模式归一化，两代分数不作差；方案成员值与五轨成本见 reports 的本轮新方案详细表。

<a id="readme-note-zh-benchmark-toned"></a>

**[1]** 带调列为页面原列公式的带调适配：声调在双拼主码内贡献，后置只有纯形笔辅；无调列是形辅／调辅两个成员的八轨系综，带调 v5～v5.2 是形辅四轨，词长权重均为 1:3:1:1。数值可以观察任务成本与取舍，不能作为相同编码合同下的布局或辅码消融排名。记忆项为 M-T1 下限／守门，与 M-R2 定义不同；A/I/D/V 均按实际键集是否为同名字母单键统计：D 计 18 个传统单字母声母，I 再纳入 W/Y，A 再纳入 A/E/O；带调 V 计任一合法声调的普通元音偏移。A/I 仅诊断，仍按 D+V 排名。[Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 对应列在带调方案中改用实际 1407 带调音节，『唯一码』指占用码位而非无碰撞音节数，分母与碰撞数不能直接横比。FA/LU、S2、A7E 与 20 合同负载均使用页面的带调适配；主码已包含的声调不重复击键，S2 补全使用各自五键枚举后缀，时间列的带调值为页面 sound.upperMs。[CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)/v4 使用页面 τ=600、首辅=300、次辅=300 ms 的适配八轨，v5 以后使用原生纯形四轨；20 合同负载与原生四轨终局负载分别列示。

<a id="readme-note-zh-benchmark-missing"></a>

**[3]** 当前 v5.2 默认、×2／×3／×5、分轨耗时、前三辅率、选重及终局负载已覆盖全部六列：四个无调布局使用同一冻结语料和错误模型复算，两套带调布局使用其原生形辅四轨。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 的 v5.2 行是页面参考辅序（形 12/213/24、调 12/213/23）。『不适用』表示不存在该生产合同（例如无调方案的带调原生四轨属性）；『未重选辅序』表示未另外搜索该方案的成本点最优值，不能用生产稳健辅序分数代填；其余『—』为来源未发布的审计量。以上均不等于 0，不参评。

<a id="readme-note-zh-benchmark-v52"></a>

**[2]** CKT v5.2 保留 v5.1 的主码、辅序、候选池及词长权重，对长码采用分块成功／错误成本；认知成本 ×2／×3／×5 时同时缩放候选与同模式 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 参考的全部认知项，保留运动项及生产辅序，再逐轨取四次幂均值。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) v5.2 归一化为 10；不是实际用户输入速度或 5000 字实测码长。

#### 完整测评报告

当前生产布局与外部基线的可复算比较见 [当前布局比较报告](reports/shenyun-comparison.md#current-layout-f8bc97276c76)。

当前校正后的测评：[5500 字十二方案与 11 个场景回放](reports/十一场景_5500字_当前十二方案对比评测.md)、[原 5000 字十二方案](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)。

### 快捷键

以下集中列出方案层快捷键；公共编辑与翻页键由各方案继承，历史和方案固定词等功能只在加载相应模块的方案中出现。

#### 候选选择与翻页

| 功能 | 快捷键 |
| --- | --- |
| 确认当前高亮候选 | `Space` |
| 四主码阶段选择四字词首选 | `Shift+,`，即 `<`／《 |
| 四主码阶段按词长优先选择 | `Shift+.`，即 `>`／》；21×21 为五字及以上优先、二字兜底，21×26 为三字优先、五字及以上兜底 |
| 选择当前页第 2～6 候选 | `2 / 3 / 8 / 9 / 0` |
| 上移/下移一个候选 | `Up` / `Down`，或 `Ctrl+K` / `Ctrl+J` |
| 上移/下移两个候选 | `Ctrl+H` / `Ctrl+L` |
| 下一页 | `Tab`、`Ctrl+,` 或 `Page_Down` |
| 上一页 | `Ctrl+M` 或 `Page_Up`；翻页后也可用 `Shift+Tab` |

上述词长直选适用于八套双拼方案，补韵大写不计主码、补辅后仍可用；续写第五字后恢复书名号。21×26 同时支持四声母长词补全与大写续写长词，编码与完整边界见[四主码词长直选](docs/word-length-selection.md)。

#### 输入码编辑与定位

带标签的候选补码提示采用「标签[编码]」：如 `形₁₂[ai]`、`调₂₁[uo]`，下标表示取辅字位，`/` 分隔可选编码。声声二字词另标「声声」，如 `声声·形₁₁₂₂[uo]`；补辅用尽后仍保留「声声」。输入栏里的 `形[ai]` 表示已输入的辅码。显示语义与小狼毫间距设置见[候选注释](docs/candidate-comments.md)。

| 功能 | 快捷键 |
| --- | --- |
| 光标左移/右移一位 | `Left` / `Right` |
| 光标移到输入码开头/末尾 | `Home` / `End`，或 `Ctrl+N` / `Ctrl+E` |
| 从输入码开头右移两位 | `Ctrl+P`（`Home → Right → Right`） |
| 输入码物理左移/右移一位并在边界循环 | `Ctrl+Y` / `Ctrl+O` |
| 上一个/下一个逻辑字位或音节 | `Ctrl+U` / `Ctrl+I` |
| 定位或推进到第 1～4 字位/输入末尾 | `1 / 4 / 5 / 6 / 7` |
| 撤销最近一次选词，否则删除光标前一个输入码 | `BackSpace` |
| 回退一个音节 | `Ctrl+BackSpace` |
| 删除光标后的输入码 | `Delete` 或 `Ctrl+D` |
| 清空当前输入 | `Escape` |
| 以词定字：上屏当前多字候选的首字/末字 | `[` / `]` |
| 单字候选重复上屏 | `]` |
| 单音节编码：按标准词语排序选择匹配的「×是」二字词上屏；无匹配时仍给单字追加「是」 | `[` |

`Ctrl+U`／`Ctrl+I` 适用于全部十一个冰雪方案：冰雪四拼、冰雪清韵、冰雪一拼按原生音节边界移动，八套双拼方案按逻辑字位移动。移动到词中某个音节后，可选择截至该位置的候选，再继续处理剩余输入。冰雪一拼在整句模式和带空格追加的多音节词中均可使用。

#### 上屏方式

| 功能 | 快捷键 |
| --- | --- |
| 上屏原始输入码 | `Enter` |
| 上屏转换后的脚本文本 | `Ctrl+Enter` |
| 上屏当前候选的注释 | `Ctrl+Shift+Enter` |
| 上屏当前首选并切换中/西文 | 单击左/右 `Shift`；右 `Shift` 与上游相同，左 `Shift` 相比上游由行内临时英文改为此功能，因而多了一个首选上屏入口 |

#### 输入模式与方案开关

| 功能 | 快捷键 |
| --- | --- |
| 切换结束/缓冲 | 所有方案用 `Ctrl+B`；除冰雪清韵、冰雪一拼外，也可输入 `o` 后选择「开启缓冲」或「关闭缓冲」；冰雪一拼的 `jio` 并击等效于 `Ctrl+B` |
| 可筛选方案菜单 | `F4` 或 `Ctrl+反引号`；输入 `ld` 同时显示冰雪兰道和冰雪莲道，输入 `dtld` 单独定位冰雪莲道，输入 `hd` 同时显示冰雪鹤道和冰雪鹮道，输入 `dthd` 单独定位冰雪鹮道。仅允许切换当前 `schema_list` 中已启用并部署的方案；未启用的方案仍显示名称与提示，旧编译文件不会使其重新可选 |
| 原生方案选单 | `Ctrl+Shift+反引号`；将 `snow_schema_menu_default_patch.yaml` 合并到 `default.custom.yaml` 后重新部署，同时兼容 `grave` 和小狼毫传入的 `asciitilde` |
| 切换到下一个输入方案 | `Ctrl+Shift+1` |
| 切换中/西文 | `Ctrl+Shift+2` |
| 切换半角/全角 | `Ctrl+Shift+3` |
| 切换简体/繁体 | `Ctrl+Shift+4` |
| 切换中文/西文标点 | `Ctrl+Shift+5` |
| 显示/隐藏拆分提示 | `Ctrl+S`（冰雪兰道、冰雪键道、冰雪清韵） |

#### 历史、删词与方案固定词

| 功能 | 快捷键 |
| --- | --- |
| 在历史面板选择第 2～6 项 | `Ctrl+2/3/8/9/0` |
| 删除高亮的普通 Rime 用户词 | `Ctrl+Delete` |
| 固定/取消固定当前候选 | `Ctrl+/` |
| 开始手动加词；再次按下完成添加 | 所有方案使用 `Ctrl+.`；进入后方案状态显示「加词中」，过程中可按 `Escape` 取消 |
| 将已固定候选上移/下移一位 | `Ctrl+[` / `Ctrl+]` |
| 重置当前编码下的方案固定候选 | `Ctrl+\` |

十一套方案的单字候选统一用 `]` 重复、`[` 追加「是」；多字、多音节时仍用 `[`／`]` 分别取首字／末字。冰雪鹤道、冰雪鹤拼、冰雪鹮道开启「大写连接」时，合法单字核心的 `[` 进入可撤销的「是→上」待确认连接，`]` 仍重复单字，详见 [大写连接](docs/connector-trial.md)。

`[` 的自适应查询支持单音节的完整编码及声母、韵母前缀；只比较以「是」结尾的二字词，其他词的置顶不会成为输出。匹配词保留标准词码上的学习、置顶与首选后置顺序；不完整音节涉及多条词码时，每条先取首个匹配词，再优先比较匹配词的置顶、学习权重与候选质量。已有选词片段、反查及形辅输入沿用以词定字。详见 [自适应「×是」查询](docs/adaptive-append-shi.md)。

普通 Rime 用户词和方案固定词是两套机制：前者使用 `Ctrl+Delete` 删除；通过 `Ctrl+.` 手动加入的方案固定词，选中后使用 `Ctrl+/` 取消或禁用。静态 YAML 词典中的正式词条不能通过快捷键删除。

手动加词是两段式操作：先输入以后用于查询新词的目标编码并按 `Ctrl+.`，再正常输入且上屏新词的全部文字，最后再次按 `Ctrl+.` 保存；第一下不是把当前候选直接加入词典，最后一段文字也须先上屏。

#### 方案专属编码键（含大写）

这些键属于编码规则而非 `Ctrl` 类快捷键，但会直接影响前四码内大写字母的含义，故与快捷键并列说明。

| 方案 | 大写字母在前四码附近的含义 |
| --- | --- |
| 冰雪四拼 | 保留结构略码：候选少于四字、当前输入尚未达到四个连续小写码时，`A/D/L/B/F/R/U/K/J/P/N/G/E/T/Y/I/O/W/Q` 等键可直接生成叠词或插字结构；达到四个小写码后，大写声母转为继续编码。实验性 `Alt+A` 复用大写 `A` 的完整重复功能，例如 `wg` 后按 `Alt+A` 输出「这个这个」；仅当前端实际传入该按键时有效，普通小狼毫尚不能保证支持，见 [Windows 左 Alt 调查记录](docs/windows-alt-shortcuts.md)。 |
| 冰雪兰拼 | 不作结构略码。前三个声母后的大写字母用于补该字韵母；第四字起只取声母，已有四个小写声母后，大写字母作为下一字声母继续编码。 |
| 冰雪兰道 | 与冰雪兰拼相同：大写用于三字及以上简拼补韵，不作结构略码。 |
| 冰雪三拼 | 与冰雪兰拼功能相同，但按经典双拼布局解释大写韵键。 |
| 冰雪键道 | 与冰雪兰道功能相同，但按经典双拼布局解释大写韵键。 |
| 冰雪清韵 | 不作结构略码。大写声母或韵键用于四码后的继续编码及回头补码，随后按对应小写编码处理。 |

### 研究报告与审计资料

以下报告对应当前生产配置；[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段)、声笔小鹤与小鹤音形仅作为外部对照。

- [当前四布局／六生产双拼方案比较](reports/shenyun-comparison.md#current-layout-f8bc97276c76)：生产辅序、五辅语义、CKT v5.2 与 CKT 6.1 v7、逐轨耗时与键位负载；[原始 JSON](reports/shenyun-comparison.json)、[v7 冻结原始统计](scripts/data/current-ckt61-v7.json)。
- [当前十二方案 5500 字评测](reports/十一场景_5500字_当前十二方案对比评测.md)：十篇文稿与独立赛文共十一场景，包含实际按键热力图；[原始 JSON](reports/5500字_当前十二方案最优切分实测结果.json)、[逐场景回放](reports/十一场景_5500字_当前十二方案逐键对齐回放/)。
- [当前十二方案 5000 字评测](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)：十篇文稿的最优切分、字词比例与选重；[原始 JSON](reports/5000字_当前十二方案最优切分实测结果.json)。
- [经典键道、三拼上游迁移审计](reports/经典键道三拼上游迁移审计.md)：仍在发布的两套经典布局如何接入当前功能与候选合同。

### 关于词库的说明

[冰雪拼音](https://input.tansongchen.com)词库收词范围与[雾凇拼音](https://github.com/iDvel/rime-ice)相同。其特点为：

1. 大词库：与[雾凇拼音](https://github.com/iDvel/rime-ice)共享 180 万词库
2. 持续更新：上游[雾凇拼音](https://github.com/iDvel/rime-ice)更新后，本仓库也会随之更新
3. 单字读音遵循《通用规范汉字字典》规范
4. 词语读音尽可能使用单字已有的读音，便于自动造词。这意味着
    - 不考虑因弱化产生的轻声，如「知识」为 `zhī shí`，不为 `zhī shi`
    - 不考虑连读变调，如「一个」为 `yī gè`，不为 `yí gè`
    - 部分专有名词中的专用音允许例外，例如「冒顿」可以是 `mò dú`

---

<a id="english"></a>
## English

Recipe: ℞ **snow-pinyin**

[Snow Pinyin](https://input.tansongchen.com) is a family of Mandarin-based Chinese input methods. It combines phonetic information, discrete optimization, top-up coding, and adaptive learning for natural, efficient, and personalized input. The release includes [Snow Four-Code](https://input.tansongchen.com/snow4/), [冰雪兰拼](https://input.tansongchen.com/snow3/), [Snow One-Code](https://input.tansongchen.com/snow1/), [冰雪兰道](https://input.tansongchen.com/snow-jiandao/), [Snow Qingyun](https://input.tansongchen.com/snow-qingyun/), [冰雪鹤道](snow_hedao.schema.yaml), [冰雪鹤拼](snow_hepin.schema.yaml), and the classic [冰雪键道](snow_jiandao.schema.yaml) and [冰雪三拼](snow_sanpin.schema.yaml).

### FINAL_M2_D2_CGX 21×26 double pinyin

冰雪鹤道 ([`snow_hedao`](snow_hedao.schema.yaml)) and 冰雪鹤拼 ([`snow_hepin`](snow_hepin.schema.yaml)) now share the [FINAL_M2_D2_CGX 21×26 layout](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json), identified in this repository as `FINAL_M2_D2_CGX`. It has no [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) syllable collisions, M-R2 `40`, and all/written/traditional-initial/final disorder A/I/D/V `7/4/2/2`. Under the native 21×26 four-code-top contract, cross-length candidate pool, and `soft-page-fill-v2`, its scheme-specific robust score is CKT v5.1 `9.10183758460684`, CKT v5.2 `9.105623130577985`, and CKT 6.1 v7 `8.81458596404546`.

The five auxiliary semantics remain bend/horizontal/left-falling/vertical/dot→`AEUIO` and tones 1/2/3/4/neutral→`IEUAO`, yielding `42310` in shape-meaning order. 冰雪鹤道 uses shape order `12/12/24` and 冰雪鹤拼 uses tone order `21/12/21` for two-/three-/four-character words.

**Initial–final mapping**

![FINAL_M2_D2_CGX 21×26 initial/final keyboard map](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**Pure-double-pinyin key-frequency map over the daily eight-scenario corpus (punctuation included)**

![FINAL_M2_D2_CGX 21×26 pure-double-pinyin key-frequency map](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

The map is exported directly from the current layout through the benchmark page's built-in `r9MacroHeat`. It uses the 2,149-keystroke daily eight-scenario corpus and includes only double-pinyin keys and corpus punctuation, excluding auxiliaries, spaces, and candidate selection.

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**All-key frequency maps over eleven scenarios and 5,500 Chinese characters**

Actual optimal-path keystrokes include auxiliaries, Space, Shift, punctuation and selection. Each key shows its count and share of all keystrokes; colors are normalized within each map. Article 10 is also counted as the standalone scenario.

**冰雪鹤道（RC26-39a5bfdc045342cd 21×26）** · 9615 keys; Space 395, Shift 158, selections 0.

![冰雪鹤道（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼（RC26-39a5bfdc045342cd 21×26）** · 9684 keys; Space 374, Shift 168, selections 0.

![冰雪鹤拼（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-tone-5500-keyboard-heat.svg)

[All twelve schemes](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [Raw key counts](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### Initial and final coding rules

Initials and zero-initial carriers use these first keys:

| Initial/carrier | First key | Initial/carrier | First key | Initial/carrier | First key |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `P` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `K` | `h` | `H` | `j` | `J` |
| `q` | `F` | `x` | `Y` | `zh` | `Q` |
| `ch` | `X` | `sh` | `V` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `J` | `E` | `J` | `O` | `J` |
| `W` | `Y` | `Y` | `W` | `YU` | `W` |

Finals use these second keys; `v/van/ve/vn` denote the ü series:

| Final | Second key | Final | Second key | Final | Second key |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `A` | `ai` | `X` | `an` | `O` |
| `ang` | `N` | `ao` | `L` | `e` | `H` |
| `ei` | `C` | `en` | `D` | `eng` | `J` |
| `er` | `C` | `i` | `I` | `ia` | `B` |
| `ian` | `S` | `iang` | `G` | `iao` | `Z` |
| `ie` | `W` | `in` | `F` | `ing` | `E` |
| `iong` | `M` | `iu` | `Q` | `o` | `K` |
| `ong` | `M` | `ou` | `Y` | `u` | `U` |
| `ua` | `S` | `uai` | `E` | `uan` | `R` |
| `uang` | `G` | `ui` | `P` | `un` | `T` |
| `uo` | `K` | `v` | `P` | `van` | `R` |
| `ve` | `V` | `vn` | `T` |  |  |

- All 399 [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) syllables have unique double-pinyin codes. The static 21×26 domain has 147 vacant codes; under the current system-dictionary occupancy rule, 142 `AU` codes are vacant at runtime, comprising 132 `AA` and 10 `AB` codes.
- A single-character main code is `AU`. Further initials enter word routes such as `AUA/AAA`, and auxiliaries are appended only at the applicable stage; the scheme-specific two-/three-/four-character orders are `12/12/24` and `21/12/21` above.
- 冰雪鹤道 maps shape auxiliaries as `A/E/U/I/O = bend/horizontal/left-falling/vertical/dot`; 冰雪鹤拼 maps tone auxiliaries as `I/E/U/A/O = 1/2/3/4/neutral`. Vacant-code fallback queries system dictionaries only and is unaffected by personal frequency.

#### Letter and number entry

Both 21×26 schemes share one letter-entry map. The 21 consonant letters normally use their own key plus `n`; `D/X/Y` instead use `db/xk/yj`. The five vowels use the `x` carrier. These entries reuse occupied Han-character buckets and consume no vacant codes: the existing Han candidate stays first, with uppercase and lowercase in positions 2 and 3. “Original first” below is calculated from the current frozen dictionaries and mapping; see the complete [letter-bucket configuration](config/shenyun-21x26-letter-buckets.json).

| Letter | Input | Original first | Letter | Input | Original first |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | 囊 |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | 嗲 | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | 桑 |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 养 |
| K | `kn` | 扛 | X | `xk` | 戳 |
| L | `ln` | 狼 | Y | `yj` | 嗡 |
| M | `mn` | 忙 | Z | `zn` | 脏 |

All three 21×26 schemes enable fixed numeral aliases from 0 through 10. They reuse the corresponding Han numeral’s shortest fixed code, or its main code plus the first shape or tone auxiliary when no fixed code of at most three keys exists. Existing Han first choices and letter positions 2 and 3 stay in place; digits follow them. No vacant initial-pair bucket is consumed.

| Number | 冰雪鹤道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `le` | `le` | `li` |
| 一／1 | `wie` | `wii` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `s` | `s` | `cm` |
| 四／4 | `si` | `si` | `cfi` |
| 五／5 | `yu` | `yu` | `wy` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qv` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jq` | `jq` | `jt` |
| 十／10 | `viu` | `vie` | `sru` |

Neither the letters nor the numbers consume the `21×5×21=2205` `ABA` states; the existing `AAB` and `AAAB` routes are also preserved.

All three 21×26 schemes share the [SBS mixed entry](docs/sbs.md): two-character words can be selected after the first full syllable and the second initial; three-character words use first initial, second-character auxiliary, third initial, with auxiliary order `2123`. A fourth initial switches to four-character words with order `214`. These candidates compete with two-character words at the same input, up to six keys. Repeated character positions take the next shape auxiliary, or the first stroke after the tone in 冰雪鹤拼. Standard routes retain their own auxiliary orders.

### 10aaf1dda23f 21×21 double pinyin

冰雪兰道 (`snow_landao`) and 冰雪兰拼 (`snow_lanpin`) now share the [10aaf1dda23f 21×21 layout](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json), identified as `10aaf1dda23f`. It shares the WSX4 initial base with 冰雪莲道, with M-R2 `41` and all/written/traditional-initial/final disorder A/I/D/V `5/2/2/5`; its traditional native 21×21 routing with scheme-specific robust auxiliary orders scores CKT v5.1 `9.578674234023433`, CKT v5.2 `9.579657693775648`, and CKT 6.1 v7 `9.48758658795866`.

The five auxiliary semantics remain bend/horizontal/left-falling/vertical/dot→`AVUIO` and tones 1/2/3/4/neutral→`IVUAO`, again yielding `42310`. 冰雪兰道 uses shape order `12/231/23`, while 冰雪兰拼 uses tone order `12/213/21`; three-character words retain the complete three-auxiliary route.

**Initial–final mapping**

![10aaf1dda23f 21×21 initial/final keyboard map](docs/shenyun-10aaf1dda23f-keyboard.svg)

**Pure-double-pinyin key-frequency map over the daily eight-scenario corpus (punctuation included)**

![10aaf1dda23f 21×21 pure-double-pinyin key-frequency map](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

The map is exported directly from the current layout through the benchmark page's built-in `r9MacroHeat`. It uses the 2,149-keystroke daily eight-scenario corpus and includes only double-pinyin keys and corpus punctuation, excluding auxiliaries, spaces, and candidate selection.

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**All-key frequency maps over eleven scenarios and 5,500 Chinese characters**

Actual optimal-path keystrokes include auxiliaries, Space, Shift, punctuation and selection. Each key shows its count and share of all keystrokes; colors are normalized within each map. Article 10 is also counted as the standalone scenario.

**Previous-layout measurements:** these two maps belong to UED-3158ce08b5bc; 10aaf1dda23f awaits candidate collection and 5,000/5,500-character remeasurement in GitHub Actions. Old key counts are not current-production results.

**冰雪兰道（UED-3158ce08b5bc 21×21）** · 9404 keys; Space 343, Shift 259, selections 0.

![冰雪兰道（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼（UED-3158ce08b5bc 21×21）** · 9471 keys; Space 365, Shift 271, selections 0.

![冰雪兰拼（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-tone-5500-keyboard-heat.svg)

[All twelve schemes](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [Raw key counts](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### Initial and final coding rules

Initials and zero-initial carriers use these first keys:

| Initial/carrier | First key | Initial/carrier | First key | Initial/carrier | First key |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `C` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `S` | `h` | `H` | `j` | `J` |
| `q` | `Q` | `x` | `X` | `zh` | `K` |
| `ch` | `P` | `sh` | `E` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `R` | `E` | `R` | `O` | `R` |
| `W` | `W` | `Y` | `Y` | `YU` | `Y` |

Finals use these second keys; `v/van/ve/vn` denote the ü series:

| Final | Second key | Final | Second key | Final | Second key |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `S` | `ai` | `K` | `an` | `N` |
| `ang` | `M` | `ao` | `Z` | `e` | `D` |
| `ei` | `Y` | `en` | `L` | `eng` | `T` |
| `er` | `Y` | `i` | `F` | `ia` | `D` |
| `ian` | `L` | `iang` | `M` | `iao` | `Q` |
| `ie` | `C` | `in` | `B` | `ing` | `P` |
| `iong` | `E` | `iu` | `G` | `o` | `G` |
| `ong` | `E` | `ou` | `W` | `u` | `H` |
| `ua` | `C` | `uai` | `P` | `uan` | `B` |
| `uang` | `Q` | `ui` | `R` | `un` | `X` |
| `uo` | `J` | `v` | `R` | `van` | `T` |
| `ve` | `K` | `vn` | `H` |  |  |

- [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) forms 355 unique codes and 43 collision buckets (including the 3-way `CL` bucket). The static domain has 86 vacant codes; the current system-dictionary occupancy rule leaves 83 runtime-vacant `AA` codes, including reserved `qz` and `zq`.
- 冰雪兰道 maps shape auxiliaries as `A/V/U/I/O = bend/horizontal/left-falling/vertical/dot`; 冰雪兰拼 maps tone auxiliaries as `I/V/U/A/O = 1/2/3/4/neutral`. The ü series after `j/q/x` is normalized to `v/van/ve/vn`.
- Both schemes use 105 single-character initial+auxiliary shortcuts and jointly deduplicated `SS/SSB/SBB` two-character shortcuts with zero overlap across shortcut routes (vacant slots are left empty rather than force-filled). Uppercase final completion, dynamic vacant buckets, and multi-character auxiliary routes follow the current rules in each schema.

#### Letter and number entry

冰雪兰道 and 冰雪兰拼 share the same letter base codes. The 21 consonants use their own key plus `c`; the five vowels use `A=xw, I=xl, O=xd, U=xh, V=xg`. 冰雪兰道 uses each base code directly, keeping the original Han candidate first and uppercase/lowercase in positions 2/3. 冰雪兰拼 appends neutral-tone key `o`, with uppercase/lowercase in positions 1/2. The fixed order remains intact even when a letter code overlaps a real syllable.

Numbers share the codes of their corresponding Han numerals. When Han candidates exist, the digit follows them instead of consuming a separate vacant code.

| Number | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `y` | `y` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `whv` | `whu` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### Tone-in-main double pinyin: 冰雪莲道 and 冰雪鹮道

冰雪莲道 inherits 冰雪兰道's routing, 630 shortcuts and uppercase final completion; 冰雪鹮道 inherits 冰雪鹤道's four-code-top routing, three-key abbreviations and candidate behavior. Both encode tone in key 2 and append only KeyTao shape auxiliaries. Tones 2/3 share a region, as do 1/neutral. Single characters allow up to four auxiliaries and standard one-to-four-character codes stop at six. Vacant initial pairs take two auxiliaries per character in the reverse of the standard two-character order.

| Property | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | `snow_huandao` | `snow_liandao` |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| Host capacity | 21×26 | 21×21 |
| Tone position | Inside key 2; no independent tone auxiliary | Inside key 2; no independent tone auxiliary |
| Shape order (2/3/4 characters) | `21/12/42` | `21/231/14` |
| Shape keys (bend/horizontal/left-falling/vertical/dot) | `AEUIO` | `AVUIO` |
| Research syllables / occupied / vacant | 1407 / 515 / 31 | 1407 / 426 / 15 |
| Runtime vacant initial pairs | 29 | 13 |
| M-T1 lower / guard | 15 / 19[1](#readme-note-en-benchmark-toned) | 15 / 20[1](#readme-note-en-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.104905 |
| CKT v5.2 | 8.637805[2](#readme-note-en-benchmark-v52) | 9.203475[2](#readme-note-en-benchmark-v52) |
| Keyboard map | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**Continuous double-pinyin key frequencies (daily corpus, punctuation included)**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

The same frozen 2,149-keystroke daily corpus is used. Tone is embedded in the two-key main code; no independent tone key is counted. Shape auxiliaries, spaces and candidate selection are excluded.

<!-- benchmark-heatmaps:liandao -->

**All-key frequency maps over eleven scenarios and 5,500 Chinese characters**

Actual optimal-path keystrokes include auxiliaries, Space, Shift, punctuation and selection. Each key shows its count and share of all keystrokes; colors are normalized within each map. Article 10 is also counted as the standalone scenario.

**Previous-layout measurements:** this map belongs to CR-REF; the current WSX layout awaits candidate collection and 5,000/5,500-character remeasurement in GitHub Actions. Its old key count is not a current-production result.

**冰雪莲道（CR-REF-7e650f7a4c 21×21 带调）** · 9437 keys; Space 341, Shift 301, selections 0.

![冰雪莲道（CR-REF-7e650f7a4c 21×21 带调） · 5500](docs/benchmark-liandao-5500-keyboard-heat.svg)

[All twelve schemes](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [Raw key counts](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

Initial/carrier mapping, examples, occupied letter buckets, shortcut collisions and runtime vacancy rules: [冰雪莲道](docs/liandao.md). Research inventory vacancies and runtime initial-pair vacancies use different dictionaries and scopes. The configuration is the generation source.

| Final group | Tone 4 | Tone 2/3 | Tone 1/5 |
| --- | --- | --- | --- |
| a / ia / iou / ou / ua | `W` | `S` | `X` |
| ao / eng / er / iao / ueng / v | `E` | `D` | `C` |
| i | `T` | `G` | `B` |
| ai / ang / iang / uai / uang | `Y` | `H` | `N` |
| en / in / ing / io / iong / o / ong / uen / uo / vn | `Q` | `K` | `M` |
| e / ei / ie / uei / ve | `P` | `L` | `Z` |
| u | `W` | `J` | `B` |
| an / ian / uan / van | `R` | `F` | `N` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**Continuous double-pinyin key frequencies (daily corpus, punctuation included)**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

The same frozen 2,149-keystroke daily corpus is used. Tone is embedded in the two-key main code; no independent tone key is counted. Shape auxiliaries, spaces and candidate selection are excluded.

<!-- benchmark-heatmaps:huandao -->

**All-key frequency maps over eleven scenarios and 5,500 Chinese characters**

Actual optimal-path keystrokes include auxiliaries, Space, Shift, punctuation and selection. Each key shows its count and share of all keystrokes; colors are normalized within each map. Article 10 is also counted as the standalone scenario.

**Previous-layout measurements:** this map belongs to the R2 layout. RP34-ER awaits candidate collection and 5,000/5,500-character remeasurement in GitHub Actions; the old key count is not its production result.

**冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调）** · 9598 keys; Space 387, Shift 177, selections 0.

![冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调） · 5500](docs/benchmark-huandao-5500-keyboard-heat.svg)

[All twelve schemes](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [Raw key counts](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

Initial/carrier mapping, examples, occupied letter buckets, shortcut collisions and runtime vacancy rules: [冰雪鹮道](docs/huandao.md). Research inventory vacancies and runtime initial-pair vacancies use different dictionaries and scopes. The configuration is the generation source.

| Final group | Tone 2/3 | Tone 4 | Tone 1/5 |
| --- | --- | --- | --- |
| a / er / ia / iong / ong / ua | `Q` | `A` | `Z` |
| ao / iao | `W` | `S` | `X` |
| ang / iang / uang | `E` | `D` | `C` |
| i | `R` | `F` | `V` |
| iou / ou | `T` | `G` | `B` |
| u | `Y` | `H` | `N` |
| an / ian / uan / van | `U` | `J` | `M` |
| en / ing / io / o / uen / uo / v | `I` | `K` | `N` |
| e / ei / eng / ie / uei / ueng / ve | `O` | `L` | `M` |
| ai / in / uai / vn | `P` | `H` | `B` |

### Fixed candidates, vacant buckets, and staged abbreviations

- Each current 冰雪鹤道/冰雪鹤拼 fixed table contains 21 one-key abbreviations, 340 two-key characters, 102/109 two-key word abbreviations, and 26 letter entries. Word abbreviations use only codes that do not collide with single-character syllables; neither scheme has a 630 section.
- 冰雪鹤道 additionally fixes 114 characters at three keys, and 冰雪鹮道 fixes 97. Each uses the two-key main code plus the first shape auxiliary, without repeating shorter fixed characters. Selection applies the general-use character filter and a current-reading weight threshold, then limited preference scoring; 四拼 short codes only break ties; see the [selection policy](docs/fixed-candidates.md).
- 冰雪兰道 and 冰雪兰拼 currently hold 413/414 two-key characters, 82 two-key word abbreviations, and 206/197 `SSB` word abbreviations; each 630 section comprises 105 single-character shortcuts and 505/507 `SBB` word shortcuts, with strictly disjoint shortcut sets across all routes.
- In 冰雪兰道, 冰雪兰拼, and their classic counterparts, uppercase letters complete finals only in three-or-more-character jianpin: the first three characters may use `A[U]A[U]A[U]`, later characters use initials only, and uppercase reverts to a following initial after four lowercase initials.

### Current double-pinyin layouts versus KeyTao [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) and Shoudao [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段)

This table uses frozen data for the four current production layouts, with KeyTao [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) and Shoudao [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) as external controls.

Stars rank untoned layouts except [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段); gold medals compare all layouts. Blue diamonds mark first/second among all layouts except [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段), both untoned and toned. See the legend and comparability footnotes.

| Metric | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26 | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21 | FINAL_M2_D2_CGX 21×26 | 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) | Better |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M-R2 memory items | **15 / 19 (M-T1)**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **15 / 20 (M-T1)**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **40** ★★ | **41** ★ | 44 | 51 | Lower |
| All/written/traditional-initial/final disorder A/I/D/V | 5 / 2 / 2 / 5[1](#readme-note-en-benchmark-toned) | 5 / 2 / 2 / 5[1](#readme-note-en-benchmark-toned) | **7 / 4 / 2 / 2** ★★ 🔷 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A/I diagnostic; ranking remains lower D+V |
| Flying-key components (initials/zero-initial groups/finals) | **0 / 0 / 0**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **0 / 0 / 0**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | Lower |
| [FA-1](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) logic audit | **100.000000**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **100.000000**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | 97.708694 | 99.763391 | Higher |
| [LU-v1r](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) logic uniformity | 75.121291[1](#readme-note-en-benchmark-toned) | 74.831736[1](#readme-note-en-benchmark-toned) | **83.486154** ★★ 🔷 🥇 | **79.385336** ★ 🔹 | 78.897555 | 83.107434 | Higher |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) unique codes/rate | **515 / 36.603%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **426 / 30.277%**[1](#readme-note-en-benchmark-toned) 🔹 | **399 / 100.000%** ★★ | 355 / 88.972% | **372 / 93.233%** ★ | 399 / 100.000% | Higher |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) collision buckets | 402[1](#readme-note-en-benchmark-toned) | 378[1](#readme-note-en-benchmark-toned) | **0** ★★ 🔷 🥇 | 43 | **27** ★ 🔹 | 0 🥇 | Lower |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) affected syllables/rate | 1294 / 91.969%[1](#readme-note-en-benchmark-toned) | 1359 / 96.588%[1](#readme-note-en-benchmark-toned) | **0 / 0.000%** ★★ 🔷 🥇 | 87 / 21.805% | **54 / 13.534%** ★ 🔹 | 0 / 0.000% 🥇 | Lower |
| Frequency-weighted S2 miss | 15.943%[1](#readme-note-en-benchmark-toned) | 18.020%[1](#readme-note-en-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | 2.068% | **0.929%** ★ 🔹 | 0.000% 🥇 | Lower |
| S2 completion mean code length | 2.998938[1](#readme-note-en-benchmark-toned) | 3.041963[1](#readme-note-en-benchmark-toned) | **2.000000** ★★ 🔷 🥇 | 2.097424 | **2.072546** ★ 🔹 | 2.000000 🥇 | Lower |
| S2 completion center time (ms) | 203.165[1](#readme-note-en-benchmark-toned) | 209.892[1](#readme-note-en-benchmark-toned) | **69.451** ★★ 🔷 🥇 | **89.817** ★ 🔹 | 90.257 | 79.890 | Lower |
| S2 different-key same-finger rate | 7.255%[1](#readme-note-en-benchmark-toned) | 7.653%[1](#readme-note-en-benchmark-toned) | **4.642%** ★★ 🔷 🥇 | **5.989%** ★ 🔹 | 11.638% | 11.343% | Lower |
| [CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) completion | **8.577115**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.923912**[1](#readme-note-en-benchmark-toned) 🔹 | **9.589625** ★★ | **9.685188** ★ | 10.000000 | 9.461105 | Lower |
| [CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) completion | **8.683308**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 9.238595[1](#readme-note-en-benchmark-toned) | **9.080591** ★★ 🔹 | **9.576771** ★ | 10.000000 | 9.184607 | Lower |
| CKT v5 completion | **8.616889**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 9.206413[1](#readme-note-en-benchmark-toned) | **9.092312** ★★ 🔹 | **9.578674** ★ | 10.000000 | 9.195422 | Lower |
| CKT v5.1 completion | **8.625747**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 9.201277[1](#readme-note-en-benchmark-toned) | **9.101838** ★★ 🔹 | **9.578674** ★ | 9.999357 | 9.202834 | Lower |
| [A7E-v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) ensemble equivalent | 10.836324[1](#readme-note-en-benchmark-toned) | 10.987518[1](#readme-note-en-benchmark-toned) | **10.621373** ★★ 🔷 | —[3](#readme-note-en-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | Lower |
| [A7E-v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) ensemble equivalent | 10.882708[1](#readme-note-en-benchmark-toned) | 11.046503[1](#readme-note-en-benchmark-toned) | **10.684496** ★★ 🔷 | —[3](#readme-note-en-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | Lower |
| [A7E-v5](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) ensemble equivalent | **10.034586**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 10.419670[1](#readme-note-en-benchmark-toned) | **10.315249** ★★ 🔹 | **11.108142** ★ | 11.478960 | 11.091225 | Lower |
| [A7E-v6-CW150](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) | **8.358413**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.695485**[1](#readme-note-en-benchmark-toned) 🔹 | **9.368877** ★★ | **9.830891** ★ | 10.000000 | 9.589632 | Lower |
| Eight-track aggregate selection rate ([CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | **0.609%** ★★ 🔷 | **1.230%** ★ 🔹 | 1.532% | 0.572% 🥇 | Lower |
| Eight-track first-auxiliary rate ([CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | **20.616%** ★★ 🔷 | **24.796%** ★ 🔹 | 26.413% | 19.746% 🥇 | Lower |
| Eight-track second-auxiliary rate ([CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | **4.387%** ★★ 🔷 | **6.310%** ★ 🔹 | 7.201% | 4.158% 🥇 | Lower |
| Daily left/right load and left share | **1099:1050 / 51.140%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 1281:868 / 59.609%[1](#readme-note-en-benchmark-toned) | **997:1152 / 46.394%** ★ | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ 🔹 | 1004:1145 / 46.719% | Closer to 50% |
| Daily same-hand rate | 46.347%[1](#readme-note-en-benchmark-toned) | 49.232%[1](#readme-note-en-benchmark-toned) | **39.739%** ★★ 🔷 🥇 | 47.929% | **45.882%** ★ 🔹 | 45.416% | Lower; not a standalone speed claim |
| Daily mean effective distance | 0.725059[1](#readme-note-en-benchmark-toned) | 0.806019[1](#readme-note-en-benchmark-toned) | **0.685068** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | Lower |
| 20-contract QAZ left-pinky peak | **12.539%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **15.488%**[1](#readme-note-en-benchmark-toned) 🔹 | 17.637% | **16.786%** ★★ | **17.160%** ★ | 16.661% | Lower |
| 20-contract P-area right-pinky peak | 3.355%[1](#readme-note-en-benchmark-toned) | 4.516%[1](#readme-note-en-benchmark-toned) | **3.150%** ★ 🔹 | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | Lower |
| 20-contract maximum single-finger peak | **28.218%**[1](#readme-note-en-benchmark-toned) 🔹 | **25.279%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 35.359% | **28.705%** ★★ | **29.531%** ★ | 29.271% | Lower |
| Daily pure-double-pinyin moving-hand score (punctuation included) | 126.615[1](#readme-note-en-benchmark-toned) | 113.116[1](#readme-note-en-benchmark-toned) | **136.979** ★ 🔹 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | Higher |
| S2 home-zone share | 41.966%[1](#readme-note-en-benchmark-toned) | 40.977%[1](#readme-note-en-benchmark-toned) | 40.342% | **51.374%** ★★ 🔷 🥇 | **49.001%** ★ 🔹 | 36.600% | Higher |
| 20-contract TYB index-finger peak | **12.779%**[1](#readme-note-en-benchmark-toned) 🔷 | 17.811%[1](#readme-note-en-benchmark-toned) | **12.840%** ★★ 🔹 | 14.902% | **14.733%** ★ | 12.358% 🥇 | Lower |
| 20-contract home-zone floor | 27.713%[1](#readme-note-en-benchmark-toned) | 26.826%[1](#readme-note-en-benchmark-toned) | 29.717% | **34.748%** ★★ 🔷 🥇 | **30.815%** ★ 🔹 | 24.243% | Higher |
| Inventory size (untoned / toned) | 1407[1](#readme-note-en-benchmark-toned) | 1407[1](#readme-note-en-benchmark-toned) | 399 | 399 | 399 | 399 | Distribution only |
| Static vacancies (399 / 1407 inventory) | 31[1](#readme-note-en-benchmark-toned) | 15[1](#readme-note-en-benchmark-toned) | **147** ★★ 🔷 | **86** ★ 🔹 | 69 | 277 🥇 | Higher |
| CKT 6.1 v7 completion | **8.321061**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 9.104905[1](#readme-note-en-benchmark-toned) | **8.814586** ★★ 🔹 | **9.487587** ★ | 10.000000 | —[3](#readme-note-en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×2 | **7.862209**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 8.874152[1](#readme-note-en-benchmark-toned) | **8.659377** ★★ 🔹 | **9.480619** ★ | 10.000000 | —[3](#readme-note-en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×3 | **7.563570**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 8.717146[1](#readme-note-en-benchmark-toned) | **8.585231** ★★ 🔹 | **9.481779** ★ | 10.000000 | —[3](#readme-note-en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×5 | **7.185562**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.513791**[1](#readme-note-en-benchmark-toned) 🔹 | **8.518130** ★★ | **9.489765** ★ | 10.000000 | —[3](#readme-note-en-benchmark-missing) | Lower |
| CKT v5.2 completion[2](#readme-note-en-benchmark-v52) | **8.637805**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 9.203475[1](#readme-note-en-benchmark-toned) | **9.105623** ★★ 🔹 | **9.579658** ★ | 10.000000 | 9.208870 | Lower |
| CKT v5.2 cognitive costs ×2 | **8.246902**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.949147**[1](#readme-note-en-benchmark-toned) 🔹 | **9.045474** ★★ | **9.556647** ★ | 10.000000 | 9.120877 | Lower |
| CKT v5.2 cognitive costs ×3 | **7.983877**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.765617**[1](#readme-note-en-benchmark-toned) 🔹 | **9.028431** ★★ | **9.542242** ★ | 10.000000 | 9.082275 | Lower |
| CKT v5.2 cognitive costs ×5 | **7.634934**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **8.516281**[1](#readme-note-en-benchmark-toned) 🔹 | **9.023525** ★★ | **9.525817** ★ | 10.000000 | 9.048291 | Lower |
| v5.2 weighted motor time (ms) | **339.680**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 344.850[1](#readme-note-en-benchmark-toned) | **340.210** ★★ 🔹 | **346.820** ★ | 358.648 | 344.268 | Lower |
| v5.2 weighted cognitive time (ms) | **55.632**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 82.723[1](#readme-note-en-benchmark-toned) | **78.809** ★★ 🔹 | **98.764** ★ | 107.694 | 75.256 | Lower |
| v5.2 weighted effective time (ms) | **395.312**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 427.573[1](#readme-note-en-benchmark-toned) | **419.019** ★★ 🔹 | **445.584** ★ | 466.343 | 419.524 | Lower |
| v5.2 first auxiliary rate | **15.788%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 21.725%[1](#readme-note-en-benchmark-toned) | **20.616%** ★★ 🔹 | **24.796%** ★ | 26.413% | 19.746% | Lower |
| v5.2 second auxiliary rate | **2.352%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 4.719%[1](#readme-note-en-benchmark-toned) | **4.350%** ★★ 🔹 | **6.209%** ★ | 7.087% | 4.116% | Lower |
| v5.2 third auxiliary rate | **0.000%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 0.668%[1](#readme-note-en-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | **0.814%** ★ | 1.060% | 0.000% 🥇 | Lower |
| v5.2 terminal selection rate | **0.184%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **0.209%**[1](#readme-note-en-benchmark-toned) 🔹 | **0.589%** ★ | **0.499%** ★★ | 0.604% | 0.553% | Lower |
| v5.2 mean rejected candidates | **0.002133**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **0.002551**[1](#readme-note-en-benchmark-toned) 🔹 | **0.007462** ★ | **0.006245** ★★ | 0.007673 | 0.007006 | Lower |
| v5.2 mean page actions | **0.000000**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 0.000007[1](#readme-note-en-benchmark-toned) | 0.000012 | **0.000006** ★★ 🔹 | **0.000011** ★ | 0.000009 | Lower |
| v5.2 mean code keys | **3.762088**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **3.771123**[1](#readme-note-en-benchmark-toned) 🔹 | **3.836429** ★ | **3.818193** ★★ | 3.845605 | 3.816075 | Lower |
| v5.2 point optimum ×1 (not production) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Lower |
| v5.2 point optimum ×2 (not production) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Policy search not repeated[3](#readme-note-en-benchmark-missing) | Lower |
| v5.2 terminal home-row share | 41.602%[1](#readme-note-en-benchmark-toned) | 40.387%[1](#readme-note-en-benchmark-toned) | 38.208% | **44.043%** ★ 🔹 | **44.760%** ★★ 🔷 🥇 | 36.394% | Higher |
| v5.2 terminal upper-row share | 33.776%[1](#readme-note-en-benchmark-toned) | 36.155%[1](#readme-note-en-benchmark-toned) | 39.611% | 33.274% | 32.858% | 40.950% | Distribution only |
| v5.2 terminal lower-row share | 24.622%[1](#readme-note-en-benchmark-toned) | 23.458%[1](#readme-note-en-benchmark-toned) | 22.180% | 22.684% | 22.382% | 22.656% | Distribution only |
| v5.2 terminal left-pinky load | **8.407%**[1](#readme-note-en-benchmark-toned) 🔹 | **7.801%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 10.236% | **8.522%** ★★ | **9.785%** ★ | 8.520% | Lower |
| v5.2 terminal right-pinky load | 3.139%[1](#readme-note-en-benchmark-toned) | 3.822%[1](#readme-note-en-benchmark-toned) | **2.507%** ★ 🔹 | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | Lower |
| v5.2 terminal maximum finger load | 27.387%[1](#readme-note-en-benchmark-toned) | **24.561%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 27.985% | **25.631%** ★★ 🔹 | **26.453%** ★ | 27.032% | Lower |
| v5.2 terminal left-hand share | **52.407%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 57.458%[1](#readme-note-en-benchmark-toned) | **53.831%** ★★ 🔹 | **57.412%** ★ | 57.638% | 53.750% | Closer to 50% |
| v5.2 terminal different-key same-finger rate | 10.000%[1](#readme-note-en-benchmark-toned) | 9.790%[1](#readme-note-en-benchmark-toned) | **8.956%** ★★ 🔷 🥇 | **9.551%** ★ 🔹 | 10.536% | 10.581% | Lower |
| v5.2 terminal same-finger rate | 13.693%[1](#readme-note-en-benchmark-toned) | 13.766%[1](#readme-note-en-benchmark-toned) | **12.635%** ★★ 🔷 🥇 | **13.506%** ★ 🔹 | 16.442% | 15.933% | Lower |
| v5.2 terminal same-hand rate | 48.691%[1](#readme-note-en-benchmark-toned) | 48.447%[1](#readme-note-en-benchmark-toned) | **43.210%** ★★ 🔷 🥇 | **47.071%** ★ 🔹 | 49.134% | 47.045% | Lower |
| v5.2 terminal hand alternation | 51.309%[1](#readme-note-en-benchmark-toned) | 51.553%[1](#readme-note-en-benchmark-toned) | **56.790%** ★★ 🔷 🥇 | **52.929%** ★ 🔹 | 50.866% | 52.955% | Higher |
| Toned native four-track home-row floor | **35.628%**[1](#readme-note-en-benchmark-toned) 🔹 | **37.645%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | Higher |
| Toned native four-track left-pinky peak | **10.461%**[1](#readme-note-en-benchmark-toned) 🔹 | **9.049%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | Lower |
| Toned native four-track right-pinky peak | **3.393%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | **4.359%**[1](#readme-note-en-benchmark-toned) 🔹 | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | Lower |
| Toned native four-track maximum finger peak | **27.837%**[1](#readme-note-en-benchmark-toned) 🔹 | **26.146%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | Lower |
| Toned native four-track TYB peak | **15.503%**[1](#readme-note-en-benchmark-toned) 🔹 | **15.446%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | N/A[3](#readme-note-en-benchmark-missing) | Lower |
| Four-code five-cut mean cross-length affected rate | **4.555%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 7.013%[1](#readme-note-en-benchmark-toned) | **5.251%** ★★ 🔹 | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | Lower |
| Four-code five-cut mean cross-length first-choice loss | **1.334%**[1](#readme-note-en-benchmark-toned) 🔷 🥇 | 2.137%[1](#readme-note-en-benchmark-toned) | **1.821%** ★★ 🔹 | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | —[3](#readme-note-en-benchmark-missing) | Lower |

★★/★ rank all untoned layouts shown except Shoudao [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段). 🔷/🔹 mark first/second among every layout shown except [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段), including both untoned and toned layouts. 🥇 compares every valid value, including [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) and toned layouts. Groups are independent, ties use competition ranking, and missing/inapplicable values and distribution-only rows do not compete. Cross-contract rankings compare the stated model values; see footnotes.

CKT 6.1 v7 uses the corrected five-track model, including words of five or more characters, with frozen capacity-specific q. The classic shape/tone pair averages 10 at each cost multiplier; untoned layout columns average the two final member scores. [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) has no matching v7 data and remains —. CKT 5.2 retains its four-track, per-mode normalization; do not subtract scores across versions. Member scores and five-track costs are listed in the latest scheme comparison in reports.

<a id="readme-note-en-benchmark-toned"></a>

**[1]** Toned columns adapt the page's original formulas: tone contributes inside the two-key main code, followed only by shape auxiliaries. Untoned layouts use eight shape/tone ensemble tracks; toned v5–v5.2 use four shape-only tracks, with 1:3:1:1 length weights. Values describe task costs across contracts, not a controlled layout/auxiliary ablation ranking. M-T1 lower/guard differs from M-R2; A/I/D/V count components whose actual key set differs from the same-letter home key: D covers 18 traditional single-letter initials; I adds W/Y and A adds A/E/O. Toned V counts a vowel displaced in any legal tone. A/I are diagnostic; ranking still uses D+V. The [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) cells use 1407 legal toned syllables for toned layouts; distinct codes mean occupied buckets, so denominators and collision counts differ. FA/LU, S2, A7E and 20-contract loads use the page's tone-aware adaptations without repeating embedded tone strokes. S2 completion uses each five-key enumeration suffix; toned time is sound.upperMs. [CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)/v4 use the page's adapted eight tracks with τ=600 and first/second auxiliary costs of 300 ms; v5 onwards use native four-track shape-only contracts. Twenty-contract and native terminal loads are reported separately.

<a id="readme-note-en-benchmark-missing"></a>

**[3]** All six columns now participate in v5.2 default/scaled costs, timing, auxiliary/selection rates and terminal loads. Four untoned layouts are replayed against the same frozen corpus and error model; toned layouts retain four native shape tracks. [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) v5.2 uses the frozen reference policies. N/A denotes a different/inapplicable contract. Policy search not repeated means no separate point-optimal policy search; production robust-policy scores are not substituted. Remaining dashes denote unpublished audit counts, not zero, and do not compete.

<a id="readme-note-en-benchmark-v52"></a>

**[2]** CKT v5.2 preserves v5.1 routing, policies, pools and length weights while applying block success/error costs to long codes. Cost multipliers scale all cognitive terms for both candidate and same-mode [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) reference, keeping motor costs and production policies fixed, before trackwise fourth-power normalization. [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) v5.2 is 10. These are model costs, not human speed or 5000-character measured code lengths.

#### Complete benchmark reports

Reproducible current production layout comparisons and external controls are in the [current layout report](reports/shenyun-comparison.md#current-layout-f8bc97276c76).

### Reports and audits

These reports cover current production configurations. [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts), [B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段), 声笔小鹤 and 小鹤音形 serve only as external controls.

- [Current four-layout / six-scheme comparison](reports/shenyun-comparison.md#current-layout-f8bc97276c76): production policies, auxiliary semantics, CKT v5.2 and CKT 6.1 v7, track costs and key loads; [raw JSON](reports/shenyun-comparison.json), [frozen v7 statistics](scripts/data/current-ckt61-v7.json).
- [Current twelve-scheme 5,500-character benchmark](reports/十一场景_5500字_当前十二方案对比评测.md): eleven scenarios, actual keystrokes and heatmaps; [raw JSON](reports/5500字_当前十二方案最优切分实测结果.json), [scenario replays](reports/十一场景_5500字_当前十二方案逐键对齐回放/).
- [Current twelve-scheme 5,000-character benchmark](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md): segmentation, word-length mix and selections across ten articles; [raw JSON](reports/5000字_当前十二方案最优切分实测结果.json).
- [Classic KeyTao / Three-Code upstream integration audit](reports/经典键道三拼上游迁移审计.md): current features and candidate contracts for the two supported classic layouts.

### Dictionaries

[Snow Pinyin](https://input.tansongchen.com) follows the vocabulary scope of [Rime Ice](https://github.com/iDvel/rime-ice): roughly 1.8 million shared entries, continuous upstream synchronization, standard single-character readings, and predictable word pronunciations suitable for user-defined words.

---

<a id="繁體中文"></a>
## 繁體中文

配方： ℞ **snow-pinyin**

[冰雪拼音](https://input.tansongchen.com)是一系列以普通話拼音為基礎的中文輸入方案，結合字音資訊、離散最佳化、頂功技術與使用習慣學習，提供自然、高效且個人化的輸入體驗。發布列表包含[冰雪四拼](https://input.tansongchen.com/snow4/)、[冰雪兰拼](https://input.tansongchen.com/snow3/)、[冰雪一拼](https://input.tansongchen.com/snow1/)、[冰雪兰道](https://input.tansongchen.com/snow-jiandao/)、[冰雪清韻](https://input.tansongchen.com/snow-qingyun/)、[冰雪鶴道](snow_hedao.schema.yaml)、[冰雪鹤拼](snow_hepin.schema.yaml)，以及經典的[冰雪鍵道](snow_jiandao.schema.yaml)與[冰雪三拼](snow_sanpin.schema.yaml)。

### FINAL_M2_D2_CGX 21×26 雙拼

冰雪鶴道（[`snow_hedao`](snow_hedao.schema.yaml)）與冰雪鹤拼（[`snow_hepin`](snow_hepin.schema.yaml)）現共用 [FINAL_M2_D2_CGX 21×26 布局](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json)，倉庫標識為 `FINAL_M2_D2_CGX`。布局在 [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 上無音節重碼，M-R2 `40`，全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V `7/4/2/2`；按 21×26 原生四碼封頂、跨詞長聯合候選池與 `soft-page-fill-v2` 計分，方案專屬穩健結果為 CKT v5.1 `9.10183758460684`、CKT v5.2 `9.105623130577985`、CKT 6.1 v7 `8.81458596404546`。

五輔語義保持「折橫撇豎點→`AEUIO`、一二三四輕→`IEUAO`」，按形義序觀察聲調仍為 `42310`。冰雪鶴道的二／三／四字詞形輔序為 `12/12/24`，冰雪鹤拼的調輔序為 `21/12/21`。

**聲母—韻母映射**

![FINAL_M2_D2_CGX 21×26 雙拼聲韻鍵盤圖](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**日常八場景文稿純雙拼鍵頻圖（含標點）**

![FINAL_M2_D2_CGX 21×26 雙拼純雙拼鍵頻圖](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

鍵頻圖由 benchmark 頁面內建的 `r9MacroHeat` 從現行布局直接匯出，使用 2149 擊鍵的日常八場景文稿，只統計純雙拼與文稿標點，不含五輔鍵、空格及選重。

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**十一場景 5500 字最優路徑全按鍵鍵頻圖**

依目前最優路徑統計全部實際按鍵，包含輔碼、Space、Shift、標點、詞長直選與選重；每鍵顯示次數及占總按鍵的百分比，顏色按本圖最高鍵頻歸一化。第十篇與獨立賽文按兩個場景計入。

**冰雪鹤道（RC26-39a5bfdc045342cd 21×26）** · 9615 鍵；Space 395、Shift 158、選重 0。

![冰雪鹤道（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼（RC26-39a5bfdc045342cd 21×26）** · 9684 鍵；Space 374、Shift 168、選重 0。

![冰雪鹤拼（RC26-39a5bfdc045342cd 21×26） · 5500](docs/benchmark-rc26-tone-5500-keyboard-heat.svg)

[十二方案完整熱力圖](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始鍵頻資料](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### 聲韻編碼規則

聲母及零聲母載體使用下列首鍵：

| 聲母／載體 | 首鍵 | 聲母／載體 | 首鍵 | 聲母／載體 | 首鍵 |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `P` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `K` | `h` | `H` | `j` | `J` |
| `q` | `F` | `x` | `Y` | `zh` | `Q` |
| `ch` | `X` | `sh` | `V` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `J` | `E` | `J` | `O` | `J` |
| `W` | `Y` | `Y` | `W` | `YU` | `W` |

韻母使用下列次鍵；`v/van/ve/vn` 表示 ü 系：

| 韻母 | 次鍵 | 韻母 | 次鍵 | 韻母 | 次鍵 |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `A` | `ai` | `X` | `an` | `O` |
| `ang` | `N` | `ao` | `L` | `e` | `H` |
| `ei` | `C` | `en` | `D` | `eng` | `J` |
| `er` | `C` | `i` | `I` | `ia` | `B` |
| `ian` | `S` | `iang` | `G` | `iao` | `Z` |
| `ie` | `W` | `in` | `F` | `ing` | `E` |
| `iong` | `M` | `iu` | `Q` | `o` | `K` |
| `ong` | `M` | `ou` | `Y` | `u` | `U` |
| `ua` | `S` | `uai` | `E` | `uan` | `R` |
| `uang` | `G` | `ui` | `P` | `un` | `T` |
| `uo` | `K` | `v` | `P` | `van` | `R` |
| `ve` | `V` | `vn` | `T` |  |  |

- [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 的 399 個音節全部擁有唯一雙拼碼；靜態 21×26 鍵域有 147 個空碼。按目前系統詞典的實際占用口徑執行時有 142 個 `AU` 空碼，其中 132 個為 `AA`、10 個為 `AB`。
- 單字主碼為 `AU`。繼續輸入聲母可進入 `AUA/AAA` 等詞語路由，輔碼只在相應階段追加；二／三／四字詞的方案專屬輔序以上文 `12/12/24` 與 `21/12/21` 為準。
- 冰雪鶴道的形輔鍵為 `A/E/U/I/O = 折/橫/撇/豎/點`；冰雪鹤拼的調輔鍵為 `I/E/U/A/O = 一/二/三/四/輕`。空碼補字只查詢系統詞典，不受個人詞頻影響。

#### 英數入口

兩個 21×26 方案共用同一套字母入口。21 個輔音字母通常使用「字母原鍵 + `n`」，其中 `D/X/Y` 分別使用 `db/xk/yj`；五個母音字母使用 `x` 載體。入口只借用已有漢字候選的占用桶，不消耗空碼；原漢字保持首選，大寫、小寫字母固定為第 2、3 候選。下表的「原首選」由目前凍結詞典與映射計算，完整稽核資料見[字母桶設定](config/shenyun-21x26-letter-buckets.json)。

| 字母 | 輸入碼 | 原首選 | 字母 | 輸入碼 | 原首選 |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | 囊 |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | 嗲 | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | 桑 |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 养 |
| K | `kn` | 扛 | X | `xk` | 戳 |
| L | `ln` | 狼 | Y | `yj` | 嗡 |
| M | `mn` | 忙 | Z | `zn` | 脏 |

三套 21×26 方案的 0～10 數字固頂別名均已啟用。優先重用對應漢字數字已有的最短固頂碼；沒有三碼以內固頂時，使用該字的主碼加第一形輔／調輔。已有漢字首選與字母第 2、3 位保持不變，數字追加在其後；不占用聲聲空桶。

| 數字 | 冰雪鶴道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `le` | `le` | `li` |
| 一／1 | `wie` | `wii` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `s` | `s` | `cm` |
| 四／4 | `si` | `si` | `cfi` |
| 五／5 | `yu` | `yu` | `wy` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qv` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jq` | `jq` | `jt` |
| 十／10 | `viu` | `vie` | `sru` |

字母和數字均不侵占 `ABA` 的 `21×5×21=2205` 個狀態，既有 `AAB`、`AAAB` 路由也保持不變。

三套 21×26 方案共用 [SBS 聲輔聲混合入口](docs/sbs.md)：二字詞按「聲₁韻₁聲₂」在三碼即可選詞；三字詞按「聲₁輔₂聲₃」進入，輔序統一為 `2123`；第四鍵為聲母時轉入四字詞「聲₁輔₂聲₃聲₄」，輔序統一為 `214`。新增詞語與相同輸入的二字詞混排，最多六碼；重複字位取下一形輔，冰雪鹤拼則在聲調後取首筆。標準入口繼續沿用原輔序。

### 10aaf1dda23f 21×21 雙拼

冰雪兰道（`snow_landao`）與冰雪兰拼（`snow_lanpin`）現共用 [10aaf1dda23f 21×21 布局](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json)，倉庫標識為 `10aaf1dda23f`。布局沿用與冰雪蓮道同源的 WSX4 聲母底盤，指標為 M-R2 `41`、全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V `5/2/2/5`；按傳統 21×21 原生路由與方案專屬穩健輔序計分，CKT v5.1 `9.578674234023433`、CKT v5.2 `9.579657693775648`、CKT 6.1 v7 `9.48758658795866`。

五輔語義保持「折橫撇豎點→`AVUIO`、一二三四輕→`IVUAO`」，按形義序觀察聲調同為 `42310`。冰雪兰道的二／三／四字詞形輔序為 `12/231/23`，冰雪兰拼的調輔序為 `12/213/21`；三字詞保留完整三輔鍵路由。

**聲母—韻母映射**

![10aaf1dda23f 21×21 雙拼聲韻鍵盤圖](docs/shenyun-10aaf1dda23f-keyboard.svg)

**日常八場景文稿純雙拼鍵頻圖（含標點）**

![10aaf1dda23f 21×21 雙拼純雙拼鍵頻圖](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

鍵頻圖由 benchmark 頁面內建的 `r9MacroHeat` 從現行布局直接匯出，使用 2149 擊鍵的日常八場景文稿，只統計純雙拼與文稿標點，不含五輔鍵、空格及選重。

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**十一場景 5500 字最優路徑全按鍵鍵頻圖**

依目前最優路徑統計全部實際按鍵，包含輔碼、Space、Shift、標點、詞長直選與選重；每鍵顯示次數及占總按鍵的百分比，顏色按本圖最高鍵頻歸一化。第十篇與獨立賽文按兩個場景計入。

**舊布局實測：** 以下兩圖屬於 UED-3158ce08b5bc；目前 10aaf1dda23f 尚待 GitHub Actions 採集候選並重測 5000／5500 字，舊鍵數不作目前生產成績。

**冰雪兰道（UED-3158ce08b5bc 21×21）** · 9404 鍵；Space 343、Shift 259、選重 0。

![冰雪兰道（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼（UED-3158ce08b5bc 21×21）** · 9471 鍵；Space 365、Shift 271、選重 0。

![冰雪兰拼（UED-3158ce08b5bc 21×21） · 5500](docs/benchmark-oc21-tone-5500-keyboard-heat.svg)

[十二方案完整熱力圖](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始鍵頻資料](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

#### 聲韻編碼規則

聲母及零聲母載體使用下列首鍵：

| 聲母／載體 | 首鍵 | 聲母／載體 | 首鍵 | 聲母／載體 | 首鍵 |
| --- | :---: | --- | :---: | --- | :---: |
| `b` | `B` | `p` | `C` | `m` | `M` |
| `f` | `F` | `d` | `D` | `t` | `T` |
| `n` | `N` | `l` | `L` | `g` | `G` |
| `k` | `S` | `h` | `H` | `j` | `J` |
| `q` | `Q` | `x` | `X` | `zh` | `K` |
| `ch` | `P` | `sh` | `E` | `r` | `R` |
| `z` | `Z` | `c` | `C` | `s` | `S` |
| `A` | `R` | `E` | `R` | `O` | `R` |
| `W` | `W` | `Y` | `Y` | `YU` | `Y` |

韻母使用下列次鍵；`v/van/ve/vn` 表示 ü 系：

| 韻母 | 次鍵 | 韻母 | 次鍵 | 韻母 | 次鍵 |
| --- | :---: | --- | :---: | --- | :---: |
| `a` | `S` | `ai` | `K` | `an` | `N` |
| `ang` | `M` | `ao` | `Z` | `e` | `D` |
| `ei` | `Y` | `en` | `L` | `eng` | `T` |
| `er` | `Y` | `i` | `F` | `ia` | `D` |
| `ian` | `L` | `iang` | `M` | `iao` | `Q` |
| `ie` | `C` | `in` | `B` | `ing` | `P` |
| `iong` | `E` | `iu` | `G` | `o` | `G` |
| `ong` | `E` | `ou` | `W` | `u` | `H` |
| `ua` | `C` | `uai` | `P` | `uan` | `B` |
| `uang` | `Q` | `ui` | `R` | `un` | `X` |
| `uo` | `J` | `v` | `R` | `van` | `T` |
| `ve` | `K` | `vn` | `H` |  |  |

- [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 形成 355 個唯一碼和 43 個重碼桶（含三音節桶 `CL`），靜態鍵域有 86 個空碼；按目前系統詞典的實際占用口徑執行時有 83 個 `AA` 空碼，包含保留碼 `qz`、`zq`。
- 冰雪兰道使用形輔鍵 `A/V/U/I/O = 折/橫/撇/豎/點`，冰雪兰拼使用調輔鍵 `I/V/U/A/O = 一/二/三/四/輕`；`j/q/x` 後的 ü 系按 `v/van/ve/vn` 統一編碼。
- 兩個方案均啟用 105 個聲輔單字與 `SS/SSB/SBB` 聯合唯一去重簡詞（空槽不強填，各路徑三鍵內簡碼字詞交集為空）；大寫補韻、動態空桶和多字詞輔碼按各方案檔案中的現行規則執行。

#### 英數入口

冰雪兰道與冰雪兰拼共用字母基碼：21 個輔音字母使用「字母原鍵 + `c`」，五個母音使用 `A=xw、I=xl、O=xd、U=xh、V=xg`。冰雪兰道直接使用基碼，原漢字保持首選，大寫、小寫字母為第 2、3 候選；冰雪兰拼在基碼後追加輕聲鍵 `o`，大寫、小寫字母為第 1、2 候選。即使字母碼與真實音節重合，固定候選順序也保持不變。

數字與對應漢字共用碼位；存在漢字候選時數字追加在其後，不占用額外空碼。

| 數字 | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `y` | `y` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `whv` | `whu` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### 帶調雙拼：冰雪蓮道與冰雪鹮道

冰雪蓮道沿用冰雪兰道的主碼路由、630 與大寫補韻；冰雪鹮道沿用冰雪鶴道的四碼頂、三鍵簡拼及候選處理。兩者將聲調融入第二碼，後續只補鍵道形輔；二、三聲同區，一聲、輕聲同區，並非五聲各自完全分離。單字最多四輔，標準一至四字詞最長六碼。聲聲空桶按標準二字詞輔序的反序逐字取兩輔至六碼。

| 屬性 | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | `snow_huandao` | `snow_liandao` |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| 宿主鍵域 | 21×26 | 21×21 |
| 聲調位置 | 第二碼內，不追加獨立調輔 | 第二碼內，不追加獨立調輔 |
| 形輔序（二／三／四字） | `21/12/42` | `21/231/14` |
| 形義序（折橫撇豎點） | `AEUIO` | `AVUIO` |
| 研究音節／占用桶／靜態空桶 | 1407 / 515 / 31 | 1407 / 426 / 15 |
| 執行時可用聲聲空桶 | 29 | 13 |
| 記憶下限／守門 M-T1 | 15 / 19[1](#readme-note-zht-benchmark-toned) | 15 / 20[1](#readme-note-zht-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.104905 |
| CKT v5.2 | 8.637805[2](#readme-note-zht-benchmark-v52) | 9.203475[2](#readme-note-zht-benchmark-v52) |
| 鍵位圖 | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**日常八場景連續雙拼鍵頻圖（含標點）**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

直接讀取 benchmark 中同一篇 2149 擊鍵日常文稿的帶調主碼鍵頻；聲調已合入第二碼，不另計調鍵。不含後置形輔、空格與選重。

<!-- benchmark-heatmaps:liandao -->

**十一場景 5500 字最優路徑全按鍵鍵頻圖**

依目前最優路徑統計全部實際按鍵，包含輔碼、Space、Shift、標點、詞長直選與選重；每鍵顯示次數及占總按鍵的百分比，顏色按本圖最高鍵頻歸一化。第十篇與獨立賽文按兩個場景計入。

**舊布局實測：** 本圖屬於 CR-REF；目前 WSX 布局尚待 GitHub Actions 採集候選並重測 5000／5500 字，不將舊鍵數作為目前生產成績。

**冰雪莲道（CR-REF-7e650f7a4c 21×21 带调）** · 9437 鍵；Space 341、Shift 301、選重 0。

![冰雪莲道（CR-REF-7e650f7a4c 21×21 带调） · 5500](docs/benchmark-liandao-5500-keyboard-heat.svg)

[十二方案完整熱力圖](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始鍵頻資料](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

聲母／零聲母、範例、字母占用桶、固頂同碼與執行時空桶規則見[冰雪莲道](docs/liandao.md)。研究音節域空碼與執行時聲聲空桶的詞典和口徑不同，不能互相替代。配置是生成來源。

| 韻母組 | 4 聲 | 2/3 聲 | 1/5 聲 |
| --- | --- | --- | --- |
| a / ia / iou / ou / ua | `W` | `S` | `X` |
| ao / eng / er / iao / ueng / v | `E` | `D` | `C` |
| i | `T` | `G` | `B` |
| ai / ang / iang / uai / uang | `Y` | `H` | `N` |
| en / in / ing / io / iong / o / ong / uen / uo / vn | `Q` | `K` | `M` |
| e / ei / ie / uei / ve | `P` | `L` | `Z` |
| u | `W` | `J` | `B` |
| an / ian / uan / van | `R` | `F` | `N` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**日常八場景連續雙拼鍵頻圖（含標點）**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

直接讀取 benchmark 中同一篇 2149 擊鍵日常文稿的帶調主碼鍵頻；聲調已合入第二碼，不另計調鍵。不含後置形輔、空格與選重。

<!-- benchmark-heatmaps:huandao -->

**十一場景 5500 字最優路徑全按鍵鍵頻圖**

依目前最優路徑統計全部實際按鍵，包含輔碼、Space、Shift、標點、詞長直選與選重；每鍵顯示次數及占總按鍵的百分比，顏色按本圖最高鍵頻歸一化。第十篇與獨立賽文按兩個場景計入。

**舊布局實測：** 本圖屬於 R2；目前 RP34-ER 尚待 GitHub Actions 採集候選並重測 5000／5500 字，舊鍵數不作目前生產成績。

**冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调）** · 9598 鍵；Space 387、Shift 177、選重 0。

![冰雪鹮道（T2126-V52-M4-ec60a3637a99 21×26 带调） · 5500](docs/benchmark-huandao-5500-keyboard-heat.svg)

[十二方案完整熱力圖](reports/十一场景_5500字_当前十二方案对比评测.md#实际击键热力图) · [原始鍵頻資料](reports/5500字_当前十二方案最优切分实测结果.json)

<!-- /benchmark-heatmaps -->

聲母／零聲母、範例、字母占用桶、固頂同碼與執行時空桶規則見[冰雪鹮道](docs/huandao.md)。研究音節域空碼與執行時聲聲空桶的詞典和口徑不同，不能互相替代。配置是生成來源。

| 韻母組 | 2/3 聲 | 4 聲 | 1/5 聲 |
| --- | --- | --- | --- |
| a / er / ia / iong / ong / ua | `Q` | `A` | `Z` |
| ao / iao | `W` | `S` | `X` |
| ang / iang / uang | `E` | `D` | `C` |
| i | `R` | `F` | `V` |
| iou / ou | `T` | `G` | `B` |
| u | `Y` | `H` | `N` |
| an / ian / uan / van | `U` | `J` | `M` |
| en / ing / io / o / uen / uo / v | `I` | `K` | `N` |
| e / ei / eng / ie / uei / ueng / ve | `O` | `L` | `M` |
| ai / in / uai / vn | `P` | `H` | `B` |

### 固頂、空桶與逐級簡碼

- 冰雪鶴道、冰雪鹤拼的現行 fixed 表各含 21 個一級簡碼、340 個二碼單字、102／109 個二簡詞和 26 個字母入口；二簡詞只占不與單字音節衝突的碼位，兩個方案沒有 630 區。
- 冰雪鶴道另有 114 個三級單字固頂，冰雪鹮道另有 97 個，均為兩碼主碼加第一形輔，與短碼固定單字不重複；先篩選通用字與目前讀音權重門檻，再按有限偏好排序，四拼短碼只作同分參考，見[選字原則](docs/fixed-candidates.md)。
- 冰雪兰道、冰雪兰拼現含 413／414 個二碼單字、82 個二簡詞、206／197 個聲聲輔簡詞，630 區均含 105 個聲輔單字與 505／507 個聲輔輔二字詞；各路徑簡碼字詞完全去重、交集為空，空槽不強填。
- 冰雪兰道、冰雪兰拼及對應經典方案的大寫字母用於三字及以上簡拼補韻：前三字可寫成 `A[U]A[U]A[U]`，第四字起只取聲母；已有四個小寫聲母後，大寫字母恢復為下一字聲母。

### 現行雙拼與原鍵道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) benchmark

下表使用目前四份生產布局的凍結資料，並以原鍵道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 作為外部參照。

無調除首道外評星，全部方案比較金牌；除首道外全部方案按排名標藍色菱形（含無調與帶調）。並列與可比性見圖例及腳註。

| 指標 | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26 | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21 | FINAL_M2_D2_CGX 21×26 | 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) | 何者為佳 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M-R2 記憶項 | **15 / 19 (M-T1)**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **15 / 20 (M-T1)**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **40** ★★ | **41** ★ | 44 | 51 | 越低越好 |
| 全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V | 5 / 2 / 2 / 5[1](#readme-note-zht-benchmark-toned) | 5 / 2 / 2 / 5[1](#readme-note-zht-benchmark-toned) | **7 / 4 / 2 / 2** ★★ 🔷 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A、I 為診斷；仍按 D+V 越低越好 |
| 飛鍵成分（聲母／零聲母組／韻母） | **0 / 0 / 0**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **0 / 0 / 0**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | 越少越好 |
| [FA-1](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 邏輯稽核 | **100.000000**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **100.000000**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | 97.708694 | 99.763391 | 越高越一致 |
| [LU-v1r](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 邏輯均勻度 | 75.121291[1](#readme-note-zht-benchmark-toned) | 74.831736[1](#readme-note-zht-benchmark-toned) | **83.486154** ★★ 🔷 🥇 | **79.385336** ★ 🔹 | 78.897555 | 83.107434 | 越高越統一 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 唯一碼／唯一率 | **515 / 36.603%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **426 / 30.277%**[1](#readme-note-zht-benchmark-toned) 🔹 | **399 / 100.000%** ★★ | 355 / 88.972% | **372 / 93.233%** ★ | 399 / 100.000% | 越高越好 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 重碼桶 | 402[1](#readme-note-zht-benchmark-toned) | 378[1](#readme-note-zht-benchmark-toned) | **0** ★★ 🔷 🥇 | 43 | **27** ★ 🔹 | 0 🥇 | 越低越好 |
| [Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 受影響音節／占比 | 1294 / 91.969%[1](#readme-note-zht-benchmark-toned) | 1359 / 96.588%[1](#readme-note-zht-benchmark-toned) | **0 / 0.000%** ★★ 🔷 🥇 | 87 / 21.805% | **54 / 13.534%** ★ 🔹 | 0 / 0.000% 🥇 | 越低越好 |
| 頻率加權 S2 miss | 15.943%[1](#readme-note-zht-benchmark-toned) | 18.020%[1](#readme-note-zht-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | 2.068% | **0.929%** ★ 🔹 | 0.000% 🥇 | 越低越好 |
| S2 補全平均碼長 | 2.998938[1](#readme-note-zht-benchmark-toned) | 3.041963[1](#readme-note-zht-benchmark-toned) | **2.000000** ★★ 🔷 🥇 | 2.097424 | **2.072546** ★ 🔹 | 2.000000 🥇 | 越低越好 |
| S2 補全中心時間（ms） | 203.165[1](#readme-note-zht-benchmark-toned) | 209.892[1](#readme-note-zht-benchmark-toned) | **69.451** ★★ 🔷 🥇 | **89.817** ★ 🔹 | 90.257 | 79.890 | 越低越好 |
| S2 異鍵同指率 | 7.255%[1](#readme-note-zht-benchmark-toned) | 7.653%[1](#readme-note-zht-benchmark-toned) | **4.642%** ★★ 🔷 🥇 | **5.989%** ★ 🔹 | 11.638% | 11.343% | 越低越好 |
| 綜合補全 [CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) | **8.577115**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.923912**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.589625** ★★ | **9.685188** ★ | 10.000000 | 9.461105 | 越低越好 |
| 綜合補全 [CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) | **8.683308**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 9.238595[1](#readme-note-zht-benchmark-toned) | **9.080591** ★★ 🔹 | **9.576771** ★ | 10.000000 | 9.184607 | 越低越好 |
| 綜合補全 CKT v5 | **8.616889**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 9.206413[1](#readme-note-zht-benchmark-toned) | **9.092312** ★★ 🔹 | **9.578674** ★ | 10.000000 | 9.195422 | 越低越好 |
| 綜合補全 CKT v5.1 | **8.625747**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 9.201277[1](#readme-note-zht-benchmark-toned) | **9.101838** ★★ 🔹 | **9.578674** ★ | 9.999357 | 9.202834 | 越低越好 |
| [A7E-v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系綜當量 | 10.836324[1](#readme-note-zht-benchmark-toned) | 10.987518[1](#readme-note-zht-benchmark-toned) | **10.621373** ★★ 🔷 | —[3](#readme-note-zht-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | 越低越好 |
| [A7E-v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系綜當量 | 10.882708[1](#readme-note-zht-benchmark-toned) | 11.046503[1](#readme-note-zht-benchmark-toned) | **10.684496** ★★ 🔷 | —[3](#readme-note-zht-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | 越低越好 |
| [A7E-v5](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) 系綜當量 | **10.034586**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 10.419670[1](#readme-note-zht-benchmark-toned) | **10.315249** ★★ 🔹 | **11.108142** ★ | 11.478960 | 11.091225 | 越低越好 |
| [A7E-v6-CW150](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#代表方案性能) | **8.358413**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.695485**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.368877** ★★ | **9.830891** ★ | 10.000000 | 9.589632 | 越低越好 |
| 八軌綜合選重率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | **0.609%** ★★ 🔷 | **1.230%** ★ 🔹 | 1.532% | 0.572% 🥇 | 越低越好 |
| 八軌第一輔鍵率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | **20.616%** ★★ 🔷 | **24.796%** ★ 🔹 | 26.413% | 19.746% 🥇 | 越低越好 |
| 八軌第二輔鍵率（[CKT v4](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | **4.387%** ★★ 🔷 | **6.310%** ★ 🔹 | 7.201% | 4.158% 🥇 | 越低越好 |
| 日常左右手負載／左手占比 | **1099:1050 / 51.140%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 1281:868 / 59.609%[1](#readme-note-zht-benchmark-toned) | **997:1152 / 46.394%** ★ | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ 🔹 | 1004:1145 / 46.719% | 越接近 50% 越平衡 |
| 日常同手率 | 46.347%[1](#readme-note-zht-benchmark-toned) | 49.232%[1](#readme-note-zht-benchmark-toned) | **39.739%** ★★ 🔷 🥇 | 47.929% | **45.882%** ★ 🔹 | 45.416% | 越低越好；非獨立速度結論 |
| 日常平均有效距離 | 0.725059[1](#readme-note-zht-benchmark-toned) | 0.806019[1](#readme-note-zht-benchmark-toned) | **0.685068** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | 越低越好 |
| 20 合同 QAZ 左小指組峰值 | **12.539%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **15.488%**[1](#readme-note-zht-benchmark-toned) 🔹 | 17.637% | **16.786%** ★★ | **17.160%** ★ | 16.661% | 越低越好 |
| 20 合同 P 區右小指組峰值 | 3.355%[1](#readme-note-zht-benchmark-toned) | 4.516%[1](#readme-note-zht-benchmark-toned) | **3.150%** ★ 🔹 | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | 越低越好 |
| 20 合同最大單指峰值 | **28.218%**[1](#readme-note-zht-benchmark-toned) 🔹 | **25.279%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 35.359% | **28.705%** ★★ | **29.531%** ★ | 29.271% | 越低越好 |
| 日常純雙拼移動手分數（含標點） | 126.615[1](#readme-note-zht-benchmark-toned) | 113.116[1](#readme-note-zht-benchmark-toned) | **136.979** ★ 🔹 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | 越高越好 |
| S2 主鍵區占比 | 41.966%[1](#readme-note-zht-benchmark-toned) | 40.977%[1](#readme-note-zht-benchmark-toned) | 40.342% | **51.374%** ★★ 🔷 🥇 | **49.001%** ★ 🔹 | 36.600% | 越高越好 |
| 20 合同 TYB 雙食指組峰值 | **12.779%**[1](#readme-note-zht-benchmark-toned) 🔷 | 17.811%[1](#readme-note-zht-benchmark-toned) | **12.840%** ★★ 🔹 | 14.902% | **14.733%** ★ | 12.358% 🥇 | 越低越好 |
| 20 合同主鍵區下限 | 27.713%[1](#readme-note-zht-benchmark-toned) | 26.826%[1](#readme-note-zht-benchmark-toned) | 29.717% | **34.748%** ★★ 🔷 🥇 | **30.815%** ★ 🔹 | 24.243% | 越高越好 |
| 音節域大小（無調／帶調） | 1407[1](#readme-note-zht-benchmark-toned) | 1407[1](#readme-note-zht-benchmark-toned) | 399 | 399 | 399 | 399 | 觀察分布，不單獨判優 |
| 靜態空碼（399／1407 音節域） | 31[1](#readme-note-zht-benchmark-toned) | 15[1](#readme-note-zht-benchmark-toned) | **147** ★★ 🔷 | **86** ★ 🔹 | 69 | 277 🥇 | 越高越好 |
| 綜合補全 CKT 6.1 v7 | **8.321061**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 9.104905[1](#readme-note-zht-benchmark-toned) | **8.814586** ★★ 🔹 | **9.487587** ★ | 10.000000 | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×2 | **7.862209**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 8.874152[1](#readme-note-zht-benchmark-toned) | **8.659377** ★★ 🔹 | **9.480619** ★ | 10.000000 | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×3 | **7.563570**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 8.717146[1](#readme-note-zht-benchmark-toned) | **8.585231** ★★ 🔹 | **9.481779** ★ | 10.000000 | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×5 | **7.185562**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.513791**[1](#readme-note-zht-benchmark-toned) 🔹 | **8.518130** ★★ | **9.489765** ★ | 10.000000 | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 綜合補全 CKT v5.2[2](#readme-note-zht-benchmark-v52) | **8.637805**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 9.203475[1](#readme-note-zht-benchmark-toned) | **9.105623** ★★ 🔹 | **9.579658** ★ | 10.000000 | 9.208870 | 越低越好 |
| CKT v5.2 認知成本 ×2 | **8.246902**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.949147**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.045474** ★★ | **9.556647** ★ | 10.000000 | 9.120877 | 越低越好 |
| CKT v5.2 認知成本 ×3 | **7.983877**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.765617**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.028431** ★★ | **9.542242** ★ | 10.000000 | 9.082275 | 越低越好 |
| CKT v5.2 認知成本 ×5 | **7.634934**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **8.516281**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.023525** ★★ | **9.525817** ★ | 10.000000 | 9.048291 | 越低越好 |
| v5.2 加權運動耗時（ms） | **339.680**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 344.850[1](#readme-note-zht-benchmark-toned) | **340.210** ★★ 🔹 | **346.820** ★ | 358.648 | 344.268 | 越低越好 |
| v5.2 加權認知耗時（ms） | **55.632**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 82.723[1](#readme-note-zht-benchmark-toned) | **78.809** ★★ 🔹 | **98.764** ★ | 107.694 | 75.256 | 越低越好 |
| v5.2 加權有效耗時（ms） | **395.312**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 427.573[1](#readme-note-zht-benchmark-toned) | **419.019** ★★ 🔹 | **445.584** ★ | 466.343 | 419.524 | 越低越好 |
| v5.2 第一輔鍵率 | **15.788%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 21.725%[1](#readme-note-zht-benchmark-toned) | **20.616%** ★★ 🔹 | **24.796%** ★ | 26.413% | 19.746% | 越低越好 |
| v5.2 第二輔鍵率 | **2.352%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 4.719%[1](#readme-note-zht-benchmark-toned) | **4.350%** ★★ 🔹 | **6.209%** ★ | 7.087% | 4.116% | 越低越好 |
| v5.2 第三輔鍵率 | **0.000%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 0.668%[1](#readme-note-zht-benchmark-toned) | **0.000%** ★★ 🔷 🥇 | **0.814%** ★ | 1.060% | 0.000% 🥇 | 越低越好 |
| v5.2 終局選重率 | **0.184%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **0.209%**[1](#readme-note-zht-benchmark-toned) 🔹 | **0.589%** ★ | **0.499%** ★★ | 0.604% | 0.553% | 越低越好 |
| v5.2 平均掃描排除候選數 | **0.002133**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **0.002551**[1](#readme-note-zht-benchmark-toned) 🔹 | **0.007462** ★ | **0.006245** ★★ | 0.007673 | 0.007006 | 越低越好 |
| v5.2 平均翻頁次數 | **0.000000**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 0.000007[1](#readme-note-zht-benchmark-toned) | 0.000012 | **0.000006** ★★ 🔹 | **0.000011** ★ | 0.000009 | 越低越好 |
| v5.2 平均編碼按鍵數 | **3.762088**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **3.771123**[1](#readme-note-zht-benchmark-toned) 🔹 | **3.836429** ★ | **3.818193** ★★ | 3.845605 | 3.816075 | 越低越好 |
| v5.2 單倍成本點最優（非生產輔序） | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| v5.2 加倍成本點最優（非生產輔序） | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 未重選輔序[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| v5.2 終局主鍵區占比 | 41.602%[1](#readme-note-zht-benchmark-toned) | 40.387%[1](#readme-note-zht-benchmark-toned) | 38.208% | **44.043%** ★ 🔹 | **44.760%** ★★ 🔷 🥇 | 36.394% | 越高越好 |
| v5.2 終局上排占比 | 33.776%[1](#readme-note-zht-benchmark-toned) | 36.155%[1](#readme-note-zht-benchmark-toned) | 39.611% | 33.274% | 32.858% | 40.950% | 觀察分布，不單獨判優 |
| v5.2 終局下排占比 | 24.622%[1](#readme-note-zht-benchmark-toned) | 23.458%[1](#readme-note-zht-benchmark-toned) | 22.180% | 22.684% | 22.382% | 22.656% | 觀察分布，不單獨判優 |
| v5.2 終局左小指負載 | **8.407%**[1](#readme-note-zht-benchmark-toned) 🔹 | **7.801%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 10.236% | **8.522%** ★★ | **9.785%** ★ | 8.520% | 越低越好 |
| v5.2 終局右小指負載 | 3.139%[1](#readme-note-zht-benchmark-toned) | 3.822%[1](#readme-note-zht-benchmark-toned) | **2.507%** ★ 🔹 | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | 越低越好 |
| v5.2 終局最大單指負載 | 27.387%[1](#readme-note-zht-benchmark-toned) | **24.561%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 27.985% | **25.631%** ★★ 🔹 | **26.453%** ★ | 27.032% | 越低越好 |
| v5.2 終局左手占比 | **52.407%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 57.458%[1](#readme-note-zht-benchmark-toned) | **53.831%** ★★ 🔹 | **57.412%** ★ | 57.638% | 53.750% | 越接近 50% 越平衡 |
| v5.2 終局異鍵同指率 | 10.000%[1](#readme-note-zht-benchmark-toned) | 9.790%[1](#readme-note-zht-benchmark-toned) | **8.956%** ★★ 🔷 🥇 | **9.551%** ★ 🔹 | 10.536% | 10.581% | 越低越好 |
| v5.2 終局同指率 | 13.693%[1](#readme-note-zht-benchmark-toned) | 13.766%[1](#readme-note-zht-benchmark-toned) | **12.635%** ★★ 🔷 🥇 | **13.506%** ★ 🔹 | 16.442% | 15.933% | 越低越好 |
| v5.2 終局同手率 | 48.691%[1](#readme-note-zht-benchmark-toned) | 48.447%[1](#readme-note-zht-benchmark-toned) | **43.210%** ★★ 🔷 🥇 | **47.071%** ★ 🔹 | 49.134% | 47.045% | 越低越好 |
| v5.2 終局交替率 | 51.309%[1](#readme-note-zht-benchmark-toned) | 51.553%[1](#readme-note-zht-benchmark-toned) | **56.790%** ★★ 🔷 🥇 | **52.929%** ★ 🔹 | 50.866% | 52.955% | 越高越好 |
| 帶調原生四軌主鍵區下限 | **35.628%**[1](#readme-note-zht-benchmark-toned) 🔹 | **37.645%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 越高越好 |
| 帶調原生四軌左小指峰值 | **10.461%**[1](#readme-note-zht-benchmark-toned) 🔹 | **9.049%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌右小指峰值 | **3.393%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | **4.359%**[1](#readme-note-zht-benchmark-toned) 🔹 | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌最大單指峰值 | **27.837%**[1](#readme-note-zht-benchmark-toned) 🔹 | **26.146%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌 TYB 峰值 | **15.503%**[1](#readme-note-zht-benchmark-toned) 🔹 | **15.446%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 不適用[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 四碼五截面平均跨詞長受影響率 | **4.555%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 7.013%[1](#readme-note-zht-benchmark-toned) | **5.251%** ★★ 🔹 | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |
| 四碼五截面平均跨詞長首選損失率 | **1.334%**[1](#readme-note-zht-benchmark-toned) 🔷 🥇 | 2.137%[1](#readme-note-zht-benchmark-toned) | **1.821%** ★★ 🔹 | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | —[3](#readme-note-zht-benchmark-missing) | 越低越好 |

★★／★：僅評本表全部無調方案，[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 除外，分別標第一／第二名；🔷／🔹：比較本表除[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 外的全部方案，分別標第一／第二名，無調與帶調均可獲標；🥇：比較所有有效數值，包含首道與帶調。三組獨立，可同時標記；並列採競賽排名，缺測／不適用不參評，分布說明項不判優。跨合同排名的邊界見腳註。

CKT 6.1 v7 採已修正五軌模型（含五字以上詞），依鍵域凍結 q；每個費用倍率下經典鍵道／三拼的主分均值為 10，無調布局欄為形、調兩成員最終主分的算術平均。[首道 B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段) 缺同口徑 v7 資料，顯示「—」。CKT 5.2 沿用原四軌及各模式歸一化，不跨代作差；成員值與五軌成本見 reports 本輪新方案詳細表。

<a id="readme-note-zht-benchmark-toned"></a>

**[1]** 帶調欄為頁面原欄公式的帶調適配：聲調在雙拼主碼內貢獻，後置只有純形筆輔；無調欄為形輔／調輔八軌系綜，帶調 v5～v5.2 為形輔四軌，詞長權重均為 1:3:1:1。可觀察任務成本及取捨，不可視為相同編碼合同的消融排名。M-T1 下限／守門與 M-R2 定義不同；A/I/D/V 均按實際鍵集是否為同名字母單鍵統計：D 計 18 個傳統單字母聲母，I 再納入 W/Y，A 再納入 A/E/O；帶調 V 計任一合法聲調的普通元音偏移。A/I 僅診斷，仍按 D+V 排名。[Common399](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#common399) 對應欄在帶調方案使用 1407 個實際帶調音節，『唯一碼』指占用碼位，分母及碰撞數不能直接橫比。FA/LU、S2、A7E 與 20 合同負載依頁面帶調適配，主碼已含聲調不重複擊鍵；S2 補全使用各自五鍵枚舉後綴，帶調時間為 sound.upperMs。[CKT v3](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)/v4 採 τ=600、首輔=300、次輔=300 ms 的適配八軌，v5 以後使用原生純形四軌；20 合同與原生四軌終局負載分列。

<a id="readme-note-zht-benchmark-missing"></a>

**[3]** 目前 v5.2 預設、×2／×3／×5、分軌耗時、前三輔率、選重與終局負載已涵蓋全部六欄：四個無調布局以同一凍結語料與錯誤模型複算，兩套帶調布局使用原生形輔四軌。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 的 v5.2 行採頁面參考輔序（形 12/213/24、調 12/213/23）。『不適用』表示不存在該生產合同；『未重選輔序』表示未另行搜尋成本點最優輔序，不以生產穩健輔序分數代填；其餘『—』表示來源未發布的審計量。以上均不等於 0，不參評。

<a id="readme-note-zht-benchmark-v52"></a>

**[2]** CKT v5.2 保留 v5.1 主碼、輔序、候選池及詞長權重，對長碼採分塊成功／錯誤成本。成本 ×2／×3／×5 同時縮放候選與同模式 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 參考的全部認知項，保留運動項與生產輔序，再逐軌取四次冪均值；[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) v5.2 歸一化為 10。這些是模型成本，不是實際輸入速度或 5000 字實測碼長。

#### 完整測評報告

目前生產布局與外部基線的可複算比較見[目前布局比較報告](reports/shenyun-comparison.md#current-layout-f8bc97276c76)。

### 研究報告與稽核資料

以下報告對應目前生產設定；[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[B04](https://gitee.com/xie-chenzhu/shuangpin-layout-benchmark/blob/main/README_CN.md#探索阶段)、聲筆小鶴與小鶴音形僅作為外部對照。

- [目前四布局／六生產雙拼方案比較](reports/shenyun-comparison.md#current-layout-f8bc97276c76)：生產輔序、五輔語義、CKT v5.2 與 CKT 6.1 v7、逐軌耗時與鍵位負載；[原始 JSON](reports/shenyun-comparison.json)、[v7 凍結原始統計](scripts/data/current-ckt61-v7.json)。
- [目前十二方案 5500 字評測](reports/十一场景_5500字_当前十二方案对比评测.md)：十篇文稿與獨立賽文共十一場景，包含實際按鍵熱力圖；[原始 JSON](reports/5500字_当前十二方案最优切分实测结果.json)、[逐場景回放](reports/十一场景_5500字_当前十二方案逐键对齐回放/)。
- [目前十二方案 5000 字評測](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)：十篇文稿的最優切分、字詞比例與選重；[原始 JSON](reports/5000字_当前十二方案最优切分实测结果.json)。
- [經典鍵道、三拼上游遷移稽核](reports/经典键道三拼上游迁移审计.md)：仍在發布的兩套經典布局如何接入目前功能與候選合同。

### 詞庫說明

[冰雪拼音](https://input.tansongchen.com)的收詞範圍與[霧凇拼音](https://github.com/iDvel/rime-ice)相同，包含約 180 萬共享詞條、持續上游同步、規範單字讀音，以及適合自動造詞的穩定詞語讀音。

## 方案标识升级

本次统一方案英文标识；旧版用户升级前请阅读[方案标识迁移说明](docs/schema-id-migration.md)，尤其注意兰道／键道、兰拼／三拼的旧标识复用，先迁移个人补丁再重新部署。
