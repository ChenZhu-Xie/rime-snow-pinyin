# [冰雪拼音](https://input.tansongchen.com)

新增 **[冰雪竹道、冰雪竹拼](docs/zhu.md)**，共用 `cde16cd0e256 [C1]` 的 23×23 无调声韵布局。`;` 输入 ch，`/` 输入 k，两键也参与韵母编码。「的」「了」分别用一简 `d`、`l`。冰雪竹道用形辅，冰雪竹拼可追加声调和笔画。


> 优雅、高效、个性化的中文输入体验

[简体中文](#简体中文) · [English](#english) · [繁體中文](#繁體中文) · [下载 Release](https://github.com/ChenZhu-Xie/rime-snow-pinyin/releases/latest)

<a id="简体中文"></a>
## 简体中文

五套原有方案可选用[上游快捷键兼容补丁与旧固顶迁移工具](docs/upstream-compatibility.md)。冰雪一拼可设置 `key_binder/bracket_paging: true` 恢复方括号翻页。冰雪三拼的 `zaa` 固顶「在建」，`zao` 固顶「资料」。

配方： ℞ **snow-pinyin**

本仓库是[冰雪拼音主仓库](https://github.com/rimeinn/rime-snow-pinyin)的衍生仓库，专注于十套番外方案的设计、实现与评测，同时维护原有五套主方案的兼容与升级，也会将适用的通用修复与功能改进反馈给主方案。

开发脚本与维护约定见 [AGENTS.md](AGENTS.md)。

八套双拼均保留独立鼻音与 `ê` 的原读音入口，「嗯」已有二码简码，完整编码见[特殊音节输入](docs/marginal-syllables.md)。

[5500 字实测总榜](reports/5500字_生产方案键频总榜.md)汇总十四套冰雪方案的均键和键频图。冰雪竹道、冰雪竹拼、冰雪柳道、冰雪蝉道和冰雪莲道采用 [`6c43d611` 批次](reports/readme-5500-supplement.json)，其余九套沿用 `f6a1958` 批次。

[十二方案复测（`f6a1958`）](reports/5500字_当前生产方案复测.md)包含八套双拼、冰雪四拼、冰雪清韵及两套外部对照；短码适配、旧缓存复用与无损提速的验证口径见[评测说明](docs/benchmark-5500-refresh.md)。

<a id="current-layouts"></a>

三份无调布局分别由[兰系](docs/landao.md)、[竹系](docs/zhu.md)、[鹤系](docs/hedao.md)的形辅和调辅方案共用。四份带调布局分别用于[冰雪莲道](docs/liandao.md)、[冰雪柳道](docs/liudao.md)、[冰雪鹮道](docs/huandao.md)和[冰雪蝉道](docs/chandao.md)。经典冰雪键道和冰雪三拼另计。

布局搜索、冻结配置和候选前沿由 [shuangpin-layout-benchmark 的当前研究入口](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#current-research)汇总，七份布局与十套衍生方案的对应关系见[研究仓库的采用表](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts)。本仓库记录生产实现、[当前模型比较](#current-benchmark)与[实际按键评测](#research-evidence)；复核时需区分研究搜索合同、生产辅序和评分版本。

[冰雪拼音](https://input.tansongchen.com)是一系列以普通话拼音为基础的中文输入方案。它们充分利用汉字的字音信息来实现自然优雅的编码；它们使用先进的离散优化技术和顶功技术来设计，使得编码十分高效；它们配备了智能算法，通过学习用户的语言习惯来个性化输入体验。

### 输入方案

各方案教程见下方的主方案与番外方案入口，更多文档见[方案入口总览](https://github.com/ChenZhu-Xie/input/tree/send#方案入口)；本仓库当前源码包含的十五套方案及其联系见[方案关系总表](#方案关系总表)。

#### 主方案入口

| 方案 | 主要特点 | 文档 |
| --- | --- | --- |
| 🍀 冰雪四拼 | 带调音码，以词为单位，支持顶功输入 | [教程](https://input.tansongchen.com/snow4/) |
| 🔱 冰雪三拼 | 使用声调取代键道辅助码，以词为单位 | [教程](https://input.tansongchen.com/snow3/) |
| ✌️ 冰雪二拼 | 带调拼音与字根辅助相结合，提供多种顶功模式 | [教程](https://input.tansongchen.com/snow2/) |
| 🤝 冰雪一拼 | 双手并击输入带调音节，采用顶功规则 | [教程](https://input.tansongchen.com/snow1/) |
| 🎹 冰雪键道 | 基于星空键道，提供自动造词、动态码长与动态调频 | [教程](https://input.tansongchen.com/snow-jiandao/) |
| 🎐 冰雪清韵 | 音码词语与形码单字相结合，采用前缀码 | [教程](https://input.tansongchen.com/snow-qingyun/) |
| 🪻 冰雪飞花 | 以声母和字根编码，提供多种顶功模式 | [教程](https://input.tansongchen.com/snow-feihua/) |

上表为主方案教程入口；本仓库当前收录冰雪四拼、冰雪三拼、冰雪一拼、冰雪键道和冰雪清韵，尚未打包冰雪二拼与冰雪飞花。

#### 番外方案入口

| 方案 | 主要特点 | 文档 |
| --- | --- | --- |
| 🌺 冰雪兰拼 | 使用声调取代兰道辅助码，没有飞键 | [教程](https://input.tansongchen.com/snow-lanpin/) |
| 🌺 冰雪兰道 | 基于冰雪键道，重排双拼至没有飞键 | [教程](https://input.tansongchen.com/snow-landao/) |
| 🎵 冰雪莲道 | 韵母带调的兰道，没有飞键 | [教程](https://input.tansongchen.com/snow-liandao/) |
| 🎋 冰雪竹道 | 相同竹拼布局、兰道的 23×23 扩域版 | [说明](docs/zhu.md) |
| 🎋 冰雪竹拼 | 兰拼的 23×23 扩域版 | [说明](docs/zhu.md) |
| 🎵 冰雪柳道 | 竹道的双拼带调版、莲道的 23×23 扩域版 | [说明](docs/liudao.md) |
| 🪽 冰雪鹤拼 | 二码无调、三码带调音节无重，没有飞键 | [教程](https://input.tansongchen.com/snow-hepin/) |
| 🪽 冰雪鹤道 | 键道形笔辅码取代鹤拼调笔，没有飞键 | [教程](https://input.tansongchen.com/snow-hedao/) |
| 🎵 冰雪鹮道 | 21×26 带调飞码，支持大写连字 | [教程](https://input.tansongchen.com/snow-huandao/) |
| 🎵 冰雪蝉道 | 鹮道的 23×30 扩域版 | [用法与键位图](docs/chandao.md) |

十套番外纳入本仓库打包配置；布局、辅序与实现说明见[冰雪兰拼／冰雪兰道](docs/landao.md)、[冰雪鹤拼／冰雪鹤道](docs/hedao.md)、[冰雪竹道／冰雪竹拼](docs/zhu.md)、[冰雪莲道](docs/liandao.md)、[冰雪鹮道](docs/huandao.md)、[冰雪柳道](docs/liudao.md)和[冰雪蝉道](docs/chandao.md)。

#### 方案关系总表

下表按衍生关系排列本仓库当前源码中的十五套方案，缩进表示方案之间的联系，`schema_id` 可用于启用对应方案；共用布局、辅码差别与带调变体见表后说明。

| 方案 | 特点 | schema_id |
| --- | --- | --- |
| 🍀 [冰雪四拼](https://input.tansongchen.com/snow4/) | 音码、主打词组、二三四码顶 | [`snow_sipin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_sipin.schema.yaml) |
| 🔱 [冰雪三拼](https://input.tansongchen.com/snow3/) | 音码、主打词组、(二)三四码顶 | [`snow_sanpin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_sanpin.schema.yaml) |
| &#x2004;├─ 🌺 [冰雪兰拼](https://input.tansongchen.com/snow-lanpin/) | 重新设计双拼、没有飞键的三拼 | [`snow_lanpin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_lanpin.schema.yaml) |
| &#x2004;├─ 🎋 [冰雪竹拼](docs/zhu.md) | 兰拼的 23×23 扩域版 | [`snow_zhupin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_zhupin.schema.yaml) |
| &#x2004;└─ 🪽 [冰雪鹤拼](https://input.tansongchen.com/snow-hepin/) | 二码无调、三码带调音节无重的兰拼 | [`snow_hepin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_hepin.schema.yaml) |
| 🤝 [冰雪一拼](https://input.tansongchen.com/snow1/) | 音形码、字词均衡、一码顶、并击 | [`snow_yipin`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_yipin.schema.yaml) |
| 🎹 [冰雪键道](https://input.tansongchen.com/snow-jiandao/) | 音形码、字词均衡、(二)三四码顶 | [`snow_jiandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_jiandao.schema.yaml) |
| &#x2004;├─ 🌺 [冰雪兰道](https://input.tansongchen.com/snow-landao/) | 相同兰拼布局、没有飞键的键道 | [`snow_landao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_landao.schema.yaml) |
| &#x2005;&#x2006;│　 └─ 🎵 [冰雪莲道](https://input.tansongchen.com/snow-liandao/) | 韵组带调的兰道 | [`snow_liandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_liandao.schema.yaml) |
| &#x2004;├─ 🎋 [冰雪竹道](docs/zhu.md) | 兰道的 23×23 扩域版 | [`snow_zhudao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_zhudao.schema.yaml) |
| &#x2005;&#x2006;│　 └─ 🎵 [冰雪柳道](docs/liudao.md) | 竹道的双拼带调版、莲道的 23×23 扩域版 | [`snow_liudao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_liudao.schema.yaml) |
| &#x2004;├─ 🪽 [冰雪鹤道](https://input.tansongchen.com/snow-hedao/) | 相同鹤拼布局、399 音节无重的兰道 | [`snow_hedao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_hedao.schema.yaml) |
| &#x2005;&#x2006;│　 └─ 🎵 [冰雪鹮道](https://input.tansongchen.com/snow-huandao/) | 韵组带调的鹤道，最小键域的二拼 | [`snow_huandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_huandao.schema.yaml) |
| &#x2004;└───  🎵 [冰雪蝉道](docs/chandao.md) | 鹮道的 23×30 扩域版 | [`snow_chandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_chandao.schema.yaml) |
| 🎐 [冰雪清韵](https://input.tansongchen.com/snow-qingyun/) | 形码、主打单字、前缀码 | [`snow_qingyun`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_qingyun.schema.yaml) |

> [!NOTE]
> 🌺 标记兰系，🎋 标记竹系，🪽 标记鹤系。🎵 表示声调合入双拼第二码。
>
> - 🪽 冰雪鹤拼是[廿六双拼](https://github.com/arsenali/rime-triple-pinyin-lishi26)的顶功版。
> - 🪽 冰雪鹤道是[声笔小鹤](https://sbxlm.github.io/sbxh/)的加强版。
> - 🎵 冰雪鹮道是 21×26 尺寸的[冰雪二拼](https://input.tansongchen.com/snow2/)。
> - 🎵 冰雪蝉道是 23×30 尺寸的[冰雪二拼](https://input.tansongchen.com/snow2/)。

下文绿色键频图统计日常八场景的 2149 次主码与标点击键。紫色键频图统计十一场景的 5500 个汉字和 392 个标点，计入辅码、空格、Shift 和选重。图旁的版本号链接到对应批次的实测数据，各批次的固顶表和运行环境可能不同。

十套双拼顶功方案覆盖七份布局。冰雪竹道／冰雪竹拼共用 cde16cd0e256 23×23，冰雪兰道／冰雪兰拼共用 10aaf1dda23f 21×21，冰雪鹤道／冰雪鹤拼共用 FINAL_M2_D2_CGX 21×26（M=40、无飞键、无音节重码、无 630），每组分别用形辅、调辅；冰雪莲道、冰雪鹮道、冰雪柳道、冰雪蝉道分别使用带调 21×21、21×26、23×23、23×30，主码已含调，后置为纯形辅。schema_id 保持兼容。

双拼迁移前最后一个完整版本 `3658e22` 的冰雪键道与冰雪三拼已作为[经典 benchmark 快照](scripts/data/legacy-schemes/3658e22/README.md)纳入仓库，包含当时的 schema、fixed 表和影响动态码长、首选后置、辅码过滤及顶功的 Lua 合同；两者也以独立 schema_id 进入发布列表，与现行方案共享系统词典及对应的现有用户词典，并可按同一模型独立复算。

经典发布版保留迁移前声韵布局，同时接入当前通用功能：冰雪键道的形辅序为 `12/231/24`，冰雪三拼的调辅序为 `12/213/23`；现行冰雪兰道、冰雪兰拼分别为 `12/231/23`、`12/213/21`，不能混用。AA/AAB 动态空桶、三字及以上简拼大写补韵、630、字母、临时数字、生僻字补空及上游通用修复均按各自音码迁移，详见[上游迁移审计](reports/经典键道三拼上游迁移审计.md)。

### 安装包与手机皮肤

从[本仓库发布页面](https://github.com/ChenZhu-Xie/rime-snow-pinyin/releases/latest)下载 `snow-pinyin-full.zip`，安装该轮发布的全部方案（以当次发布说明为准）；元书用户直接导入这一份 ZIP，选择导入后的方案目录，启用所需方案并重新部署。仅需原有五套方案时可选 `snow-pinyin.zip`；已有同一轮发布主包的用户，可将 `snow-pinyin-extra.zip` 解压合并到同一个 Rime 用户目录，再启用所需番外方案。extra 不能单独安装，也不保证能叠加任意旧版上游包；元书分别导入两个 ZIP 不保证自动合并。

桌面端将通用包内容合并到现有 Rime 用户目录，不另套仓库目录，也不要删除个人补丁和用户词典；启用方案后重新部署。源码克隆或 GitHub 的源码 ZIP 不含发布时注入的桌面 helper；源码安装还须初始化部件反查依赖、生成运行时索引，构建方法见[键位图](docs/keymaps.md)，安装包划分见[发布与安装包](docs/release.md)。

三个前端的皮肤包各含九组布局、亮暗配色、键位图九宫格、九张完整键位图及大写键详情页，从同一发布页面下载：

| 前端 | 下载文件 | 使用方式 |
| --- | --- | --- |
| 同文（Android） | `snow-pinyin-skins-trime.zip` | 将所需的 `.trime.yaml` 和整个 `backgrounds/` 目录一起复制到 Rime 用户文件夹，保留图片目录结构，重新部署并选择主题 |
| 元书（iOS、Android） | `snow-pinyin-skins-hamster.zip` | 两个平台使用同一皮肤包，导入所需 `.cskin` 并启用 |
| 超越（HarmonyOS） | `snow-pinyin-skins-chaoyue.zip` | 解压合集，在超越的「主题」入口导入并选择其中一款独立主题 ZIP，见[皮肤说明](docs/chaoyue-skins.md) |

超越的方案包与主题包分别导入；鸿蒙主题已经过九款完整生成与结构检查，实际导入、图片显示及交互尚待真机验收。

冰雪莲道与冰雪鹮道各有「七列・韵调对齐」皮肤，元书、同文、超越使用相同排法；两款各自沿用电脑图的声韵调辅样式：声调分区底色、同韵组彩色小字、位移声母与形辅笔画／字根。键位图九宫格下方的「选单·固顶」打开方案选单，选择「方案选项」即可导入／导出个人固顶并查看结果和路径。七列对齐的例外、布局图和鸿蒙配色诊断见[鸿蒙皮肤说明](docs/chaoyue-skins.md)。

皮肤与输入方案需分别安装，布局应与方案匹配；这些触屏布局未提供冰雪一拼专用的并击键盘。布局预览、选择与导入说明见[手机皮肤](https://input.tansongchen.com/#手机皮肤)。

鸿蒙超越使用独立的 `snow-pinyin-chaoyue.zip`，不能用通用包叠加代替。正式包附带家族注册文件、十一套方案和同轮编译的五份词库表，已通过双内核及缺分包源码兜底验证；2026-12-12 已收到此前同种打包方式的真机通过反馈。历史缺词原因、云端证据与验收边界见[鸿蒙适配说明](docs/chaoyue.md)。方案包验证与九款主题的真机验收分别记录；更新后仍可用冰雪莲道 `lrxg` 首选「练习」、`pwm` 含「崇文门」检查词库是否完整。

九个需要记忆布局的方案内置[键位图](docs/keymaps.md)：桌面端在空输入时以独立的 `e`／`v` 切换 SVG 浮窗；本项目的元书皮肤上滑工具栏「中文」、同文主题长按「中文」、超越主题点击顶部「键位图」即可进入九方案 PNG 键位图页。桌面浮窗由无控制台的跨平台常驻 helper 显示，不再启动 PowerShell。

### 反查入口

以下引导键均为小写。拼音反查输入普通话全拼；笔画码按「横、竖、撇、点、折」的顺序列出；部件反查连续输入各部件的全拼，不加分隔符。反查码末尾可选加 `'` 结束当前反查段。

| 方案 | 拼音反查 | 笔画反查 | 部件全拼反查 |
| --- | --- | --- | --- |
| 冰雪四拼 | `a`＋全拼 | `u`＋`eiuoa` | `u`＋连续部件全拼 |
| 冰雪兰拼、冰雪竹拼、冰雪三拼 | `a`＋全拼 | `u`＋`ivuao` | `u`＋连续部件全拼 |
| 冰雪兰道、冰雪竹道、冰雪莲道、冰雪柳道、冰雪键道 | `a`＋全拼 | `u`＋`viuoa` | `u`＋连续部件全拼 |
| 冰雪鹤道、冰雪鹤拼、冰雪鹮道、冰雪蝉道 | `a`＋全拼 | `u`＋`eiuoa` | `u`＋连续部件全拼 |
| 冰雪清韵 | 反引号＋全拼 | 反引号＋`eiuoa` | 反引号＋连续部件全拼 |
| 冰雪一拼 | 不提供 | 不提供 | 不提供 |

例如，部件「王＋炎」连续写成 `wangyan`，上述十三套以 `u` 引导部件反查的方案输入 `uwangyan` 可查「琰」；冰雪清韵输入 `` `wangyan``。候选注释显示目标字拼音，如 `yan3`。上述以 `a` 引导的方案可输入 `ashi` 按拼音反查「是」；`ueiuoa` 是使用 `eiuoa` 笔画序方案的「横竖撇点折」反查。冰雪清韵对应输入 `` `shi`` 与 `` `eiuoa``。

部件词库来自 [rime-radical-pinyin](https://github.com/mirtlecn/rime-radical-pinyin)，发布包已包含所需文件。直接把源码仓库作为 Rime 用户目录时，先初始化子模块并运行 `bun scripts/link.ts link`，再重新部署以生成部件词典。

> [!TIP]
> **桌面端先记住 `Ctrl+F`：随时查看当前方案的快捷键总表。**
>
> Windows、macOS 与 Linux 在中文模式按 `Ctrl+F`，即可查看按功能分组的快捷键；输入过程中也能查看，再按一次隐藏。全部十五套源码方案支持；macOS 使用 Control（⌃）。各方案的大写连字与结构略码列在 `e`／`v` [键位图](docs/keymaps.md)底部说明下方。详见[快捷键表](docs/desktop-shortcuts.md)，安装请见[桌面安装包与手机皮肤](#安装包与手机皮肤)。

### FINAL_M2_D2_CGX 21×26 双拼

冰雪鹤道（[`snow_hedao`](snow_hedao.schema.yaml)）与冰雪鹤拼（[`snow_hepin`](snow_hepin.schema.yaml)）现共用 [FINAL_M2_D2_CGX 21×26 布局](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json)，仓库标识为 `FINAL_M2_D2_CGX`，来源冻结、迁移审计与验证步骤见 [FINAL_M2_D2_CGX 布局说明](docs/hedao.md)。布局在 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 上无音节重码，M-R2 `40`，全声母／字母声母／传统声母／韵母乱序度 A/I/D/V `7/4/2/2`；按 21×26 原生四码封顶、跨词长联合候选池与 `soft-page-fill-v2` 计分，方案专属稳健结果为 CKT v5.1 `9.10183758460684`、CKT v5.2 `9.105623130577985`、CKT 6.1 v7 `8.81458596404546`。

五辅语义保持“折横撇竖点→`AEUIO`、一二三四轻→`IEUAO`”，按形义序观察声调仍为 `42310`。冰雪鹤道的二／三／四字词形辅序为 `12/12/24`，冰雪鹤拼的调辅序为 `21/12/21`；记号表示从各字位依次取辅码，运行规则以方案文件为准。

**声母—韵母映射**

![FINAL_M2_D2_CGX 21×26 双拼声韵键盘图](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**日常八场景文稿纯双拼键频图（含标点）**

![FINAL_M2_D2_CGX 21×26 双拼纯双拼键频图](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

键频图由 benchmark 页面内置的 `r9MacroHeat` 从现行布局直接导出，使用 2149 击键的日常八场景文稿，只统计纯双拼与文稿标点，不含五辅键、空格和选重。

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**十一场景 5500 字全按键键频图**

**冰雪鹤道** · 9400 键，Space 351、Shift 266、选重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤道 · 5500](docs/benchmark-production-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼** · 9501 键，Space 377、Shift 278、选重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤拼 · 5500](docs/benchmark-production-rc26-tone-5500-keyboard-heat.svg)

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

- [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 的 399 个音节全部拥有唯一双拼码；静态 21×26 键域有 147 个空码。按当前系统词典的实际占用口径运行时有 141 个 `AU` 空码，其中 131 个为 `AA`、10 个为 `AB`。
- 单字主码为 `AU`。继续输入声母可进入 `AUA/AAA` 等词语路由，辅码只在相应阶段追加；二／三／四字词的方案专属辅序以上文 `12/12/24` 与 `21/12/21` 为准。
- 冰雪鹤道的形辅键为 `A/E/U/I/O = 折/横/撇/竖/点`；冰雪鹤拼的调辅键为 `I/E/U/A/O = 一/二/三/四/轻`。空码补字只查询系统词典，不受个人词频影响。

#### 英数入口

两个 21×26 方案共用同一套字母入口。21 个辅音字母通常使用“字母原键 + `n`”，其中 `D/X/Y` 分别使用 `db/xk/yj`；五个元音字母使用 `x` 载体。入口只借用已有汉字候选的占用桶，不消耗空码；原汉字保持首选，大写、小写字母固定为第 2、3 候选。下表的「保留首选」读取当前两份 fixed 表；「原生首选」表示 ∅ 占位，由原生候选填充，不将历史词频快照中的某个字固定为当前首选。字母映射与历史桶审计见 [字母桶配置](config/shenyun-21x26-letter-buckets.json)。

| 字母 | 输入码 | 保留首选 | 字母 | 输入码 | 保留首选 |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | 原生首选 |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | 原生首选 | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | 原生首选 |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 样 |
| K | `kn` | 抗 | X | `xk` | 戳 |
| L | `ln` | 浪 | Y | `yj` | 原生首选 |
| M | `mn` | 忙 | Z | `zn` | 脏 |

三套 21×26 方案的 0～10 数字固顶别名均已启用。优先复用对应汉字数字已有的最短固顶码；没有三码以内固顶时，使用该字的主码加第一形辅／调辅。已有汉字首选与字母第 2、3 位保持不变，数字追加在其后；不占用声声空桶。

| 数字 | 冰雪鹤道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `lee` | `lee` | `li` |
| 一／1 | `wi` | `wi` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `so` | `so` | `cm` |
| 四／4 | `sii` | `sia` | `cfi` |
| 五／5 | `yue` | `yuu` | `wye` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qve` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jqu` | `jqu` | `jtu` |
| 十／10 | `viu` | `vie` | `sru` |

字母和数字均不侵占 `ABA` 的 `21×5×21=2205` 个状态，既有 `AAB`、`AAAB` 路由也保持不变。

三套 21×26 方案共用 [SBS 声辅声混合入口](docs/sbs.md)：二字词按「声₁韵₁声₂」在三码即可选词；三字词按「声₁辅₂声₃」进入，辅序统一为 `2123`；第四键为声母时转入四字词「声₁辅₂声₃声₄」，辅序统一为 `214`。新增词语与相同输入的二字词混排，最多六码；重复字位取下一形辅，冰雪鹤拼则在声调后取首笔。标准入口继续沿用原辅序。

### 10aaf1dda23f 21×21 双拼

冰雪兰道（`snow_landao`）与冰雪兰拼（`snow_lanpin`）现共用 [10aaf1dda23f 21×21 布局](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json)，仓库标识为 `10aaf1dda23f`，来源冻结、迁移审计与验证步骤见 [10aaf1dda23f 布局说明](docs/landao.md)。布局沿用与冰雪莲道同源的 WSX4 声母底盘，指标为 M-R2 `41`、全声母／字母声母／传统声母／韵母乱序度 A/I/D/V `5/2/2/5`；按传统 21×21 原生路由与方案专属稳健辅序计分，CKT v5.1 `9.578674234023433`、CKT v5.2 `9.579657693775648`、CKT 6.1 v7 `9.48758658795866`。

五辅语义保持「折横撇竖点→`AVUIO`、一二三四轻→`IVUAO`」，按形义序观察声调同为 `42310`。冰雪兰道的二／三／四字词形辅序为 `12/231/23`，冰雪兰拼的调辅序为 `12/213/21`；三字词保留完整三辅键路由，二字词与四字词共享四码主码候选竞争池。

**声母—韵母映射**

![10aaf1dda23f 21×21 双拼声韵键盘图](docs/shenyun-10aaf1dda23f-keyboard.svg)

**日常八场景文稿纯双拼键频图（含标点）**

![10aaf1dda23f 21×21 双拼纯双拼键频图](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

键频图由 benchmark 页面内置的 `r9MacroHeat` 从现行布局直接导出，使用 2149 击键的日常八场景文稿，只统计纯双拼与文稿标点，不含五辅键、空格和选重。

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**十一场景 5500 字全按键键频图**

**冰雪兰道** · 9334 键，Space 271、Shift 304、选重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰道 · 5500](docs/benchmark-production-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼** · 9437 键，Space 343、Shift 329、选重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰拼 · 5500](docs/benchmark-production-oc21-tone-5500-keyboard-heat.svg)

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

- [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 形成 355 个唯一码和 43 个重码桶（含三音节桶 `CL`），静态键域有 86 个空码；按当前系统词典的实际占用口径运行时有 83 个 `AA` 空码，包含保留码 `qz`、`zq`。
- 冰雪兰道使用形辅键 `A/V/U/I/O = 折/横/撇/竖/点`，冰雪兰拼使用调辅键 `I/V/U/A/O = 一/二/三/四/轻`；`j/q/x` 后的 ü 系按 `v/van/ve/vn` 统一编码。
- 两个方案均启用 105 个声辅单字与 `SS/SSB/SBB` 联合唯一去重简词（空槽不强填，各路径三键内简码字词交集为空）；大写补韵、动态空桶和多字词辅码按各方案文件中的现行规则运行。

#### 英数入口

冰雪兰道与冰雪兰拼共用字母基码：21 个辅音字母使用“字母原键 + `c`”，五个元音使用 `A=xw、I=xl、O=xd、U=xh、V=xg`。冰雪兰道直接使用基码，原汉字保持首选，大写、小写字母为第 2、3 候选；冰雪兰拼在基码后追加轻声键 `o`，大写、小写字母为第 1、2 候选。即使字母码与真实音节重合，固定候选顺序也保持不变。

数字与对应汉字共用码位；存在汉字候选时数字追加在其后，不占用额外空码。

| 数字 | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `yf` | `yf` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `wh` | `wh` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### 带调双拼：冰雪莲道与冰雪鹮道

冰雪莲道沿用冰雪兰道的主码路由、630 与大写补韵；冰雪鹮道沿用冰雪鹤道的四码顶、三键简拼与候选处理。两者都把声调融入第二码，随后只补键道形辅；二、三声同区，一声、轻声同区，并非五声各自完全分离。单字最多四辅，标准一至四字词最长六码。声声空桶按各自标准二字词辅序的反序，逐字取两辅至六码。

| 属性 | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | [`snow_huandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_huandao.schema.yaml) | [`snow_liandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_liandao.schema.yaml) |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| 宿主键域 | 21×26 | 21×21 |
| 声调位置 | 第二码内，不追加独立调辅 | 第二码内，不追加独立调辅 |
| 形辅序（二／三／四字） | `21/12/42` | `21/231/41` |
| 形义序（折横撇竖点） | `AEUIO` | `AVUIO` |
| 研究音节／占用桶／静态空桶 | 1407 / 515 / 31 | 1407 / 429 / 12 |
| 运行时可用声声空桶 | 29 | 12 |
| 记忆下限／守门 M-T1 | 15 / 19[T](#zh-benchmark-toned) | 15 / 20[T](#zh-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.080426 |
| CKT v5.2 | 8.637805[V](#zh-benchmark-v52) | 9.247780[V](#zh-benchmark-v52) |
| 键位图 | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR · WSX4-LOCAL-2debfa940067

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**日常八场景连续双拼键频图（含标点）**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

直接读取 benchmark 中同一篇 2149 击键日常文稿的带调主码键频；声调已合入第二码，不另计调键。不含后置形辅、空格与选重。

<!-- benchmark-heatmaps:liandao -->

**十一场景 5500 字全按键键频图**

**冰雪莲道** · 9313 键，Space 283、Shift 320、选重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪莲道 · 5500](docs/benchmark-production-liandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

声母／零声母、输入示例、字母占用桶、固顶同码和运行时空桶规则见[冰雪莲道](docs/liandao.md)。研究音节域的静态空码与运行时声声空桶使用不同词典和口径，不能互相替代。配置是生成来源。

| 韵母组 | 4 声 | 2/3 声 | 1/5 声 |
| --- | --- | --- | --- |
| a / ia / ua / er / ong / iong / v | `W` | `S` | `X` |
| ai / uai / ang / iang / uang | `Y` | `H` | `N` |
| an / ian / uan / van | `R` | `F` | `N` |
| ao / iao / eng / ueng | `E` | `D` | `C` |
| e / ie / ve / ei / uei / in / vn | `Q` | `L` | `Z` |
| uen / en / ing / o / io / uo / ou / iou | `P` | `K` | `M` |
| i | `T` | `G` | `B` |
| u | `W` | `J` | `B` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**日常八场景连续双拼键频图（含标点）**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

直接读取 benchmark 中同一篇 2149 击键日常文稿的带调主码键频；声调已合入第二码，不另计调键。不含后置形辅、空格与选重。

<!-- benchmark-heatmaps:huandao -->

**十一场景 5500 字全按键键频图**

**冰雪鹮道** · 9321 键，Space 311、Shift 300、选重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹮道 · 5500](docs/benchmark-production-huandao-5500-keyboard-heat.svg)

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

### 扩域双拼

#### [冰雪竹道／冰雪竹拼](docs/zhu.md) · 23×23

![冰雪竹道／冰雪竹拼 · 2149](docs/zhu-keyboard-heat.svg)

日常八场景 2149 击键，含标点，不含后置辅码、空格与选重。

<!-- benchmark-heatmaps:zhu -->

**十一场景 5500 字全按键键频图**

**冰雪竹道** · 9400 键，Space 448、Shift 307、选重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹道 · 5500](docs/benchmark-production-zhudao-5500-keyboard-heat.svg)

**冰雪竹拼** · 9488 键，Space 456、Shift 327、选重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹拼 · 5500](docs/benchmark-production-zhupin-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英数入口与数字表](#英数编码补充)

#### [冰雪柳道](docs/liudao.md) · 23×23

![冰雪柳道 · 2149](docs/liudao-keyboard-heat.svg)

日常八场景 2149 击键，含标点，不含后置辅码、空格与选重。

<!-- benchmark-heatmaps:liudao -->

**十一场景 5500 字全按键键频图**

**冰雪柳道** · 9417 键，Space 448、Shift 337、选重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪柳道 · 5500](docs/benchmark-production-liudao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英数入口与数字表](#英数编码补充)

#### [冰雪蝉道](docs/chandao.md) · 23×30

![冰雪蝉道 · 2149](docs/chandao-keyboard-heat.svg)

日常八场景 2149 击键，含标点，不含后置辅码、空格与选重。

<!-- benchmark-heatmaps:chandao -->

**十一场景 5500 字全按键键频图**

**冰雪蝉道** · 9476 键，Space 519、Shift 378、选重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪蝉道 · 5500](docs/benchmark-production-chandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英数入口与数字表](#英数编码补充)

### 固顶、空桶与逐级简码

普通声辅辅、声声、声声辅简词保留标准二字词路径的首选资格；ABA 沿用词频、学习和动态后置，不额外安排人工首选归属。仅少量高频、易记且输出稳定的标点快捷入口可以跨路径让位，逐码清单见[易记入口](docs/easy-shortcuts.md)，规则边界见[短路径归属](docs/shortcut-ownership.md)。

- 冰雪鹤道、冰雪鹤拼的现行 fixed 表各含 21 个一级简码、390 个二码单字、128／128 个二简词和 26 个字母入口；二简词只占不与单字音节冲突的码位，两个方案没有 630 区。
- 冰雪鹤道另有 141 个三级单字固顶，冰雪鹮道另有 128 个，均为两码主码加第一形辅，与短码固定单字不重复；先筛选通用字与当前读音权重门槛，再按有限偏好排序，四拼短码只作同分参考，见[选字原则](docs/fixed-candidates.md)。
- 冰雪兰道、冰雪兰拼现含 453／448 个二码单字、83 个二简词、415／408 个声声辅简词，630 区均含 105 个声辅单字与 525／525 个声辅辅简词；各路径简码字词完全去重、交集为空，空槽不强填。
- 冰雪兰道、冰雪兰拼及对应经典方案的大写字母用于三字及以上简拼补韵：前三字可写成 `A[U]A[U]A[U]`，第四字起只取声母；已有四个小写声母后，大写字母恢复为下一字声母。

<a id="current-benchmark"></a>

### 现行双拼与原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) benchmark

下表使用当前七份生产布局（十套方案）的冻结数据，并以原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 作为外部参照。

♫ 看带调组，★ 看无调组，🔷 看跨组，🥇 看全场。只有金牌计入[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)。静态空码与分布项不判优。范围、并列和指标含义见表后逐项注释。

| 指标 | 冰雪蝉道 T2330-COL10-M11-D1-RP75 23×30[T](#zh-benchmark-toned) | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26[T](#zh-benchmark-toned) | 冰雪柳道 T2323-WSX5P-G9-M14-D1 23×23[T](#zh-benchmark-toned) | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21[T](#zh-benchmark-toned) | 冰雪鹤系 FINAL_M2_D2_CGX 21×26 | 冰雪竹系 cde16cd0e256 23×23 | 冰雪兰系 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) | 何为好 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 记忆账本 M-R2／M-T1 [1](#zh-benchmark-metric-M-R2) | **11 / 14 (M-T1)** ♫♫ 🔷 🥇 | 15 / 19 (M-T1) | **14 / 19 (M-T1)** ♫ 🔹 | 15 / 20 (M-T1) | **40** ★★ | **40** ★★ | 41 | 44 | 51 | 越低越好，带调组内先比下限，跨组先比上界 |
| 全声母／字母声母／传统声母／韵母乱序度 A/I/D/V [2](#zh-benchmark-metric-initialDisorderAIDV) | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **7 / 4 / 2 / 2** ★★ 🔷 | 4 / 1 / 1 / 5 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A、I 为诊断；仍按 D+V 越低越好 |
| 飞键成分（声母／零声母组／韵母） [3](#zh-benchmark-metric-flyingKeyComponents) | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | 越少越好 |
| [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 逻辑审计 [4](#zh-benchmark-metric-logicAuditFA1) | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | **98.298315** ★ | 97.708694 | 99.763391 | 越高越一致 |
| [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 逻辑均匀度 [5](#zh-benchmark-metric-logicUniformityLUv1r) | **75.544722** ♫ | 75.121291 | **76.344937** ♫♫ | 73.540672 | **83.486154** ★★ 🔷 🥇 | **81.361224** ★ 🔹 | 79.385336 | 78.897555 | 83.107434 | 越高越统一 |
| 已占用码位／音节数比 U/N（399／1407 域） [6](#zh-benchmark-metric-common399UniqueCodes) | **626 / 44.492%** ♫♫ | **515 / 36.603%** ♫ | 498 / 35.394% | 429 / 30.490% | **399 / 100.000%** ★★ 🔷 🥇 | **388 / 97.243%** ★ 🔹 | 355 / 88.972% | 372 / 93.233% | 399 / 100.000% 🥇 | 比例越高越好 |
| 音节重码桶／占比（399／1407 域） [7](#zh-benchmark-metric-common399CollisionBuckets) | **448 / 71.565%** ♫♫ | **402 / 78.058%** ♫ | 407 / 81.727% | 371 / 86.480% | **0 / 0.000%** ★★ 🔷 🥇 | **11 / 2.835%** ★ 🔹 | 43 / 12.113% | 27 / 7.258% | 0 / 0.000% 🥇 | 重码桶占已占用码位的比例越低越好 |
| 受影响音节／占比（399／1407 域） [8](#zh-benchmark-metric-common399AffectedSyllables) | **1229 / 87.349%** ♫♫ | **1294 / 91.969%** ♫ | 1316 / 93.532% | 1349 / 95.878% | **0 / 0.000%** ★★ 🔷 🥇 | **22 / 5.514%** ★ 🔹 | 87 / 21.805% | 54 / 13.534% | 0 / 0.000% 🥇 | 比例越低越好 |
| 频率加权 S2 miss [9](#zh-benchmark-metric-s2FrequencyWeightedMiss) | **13.777%** ♫♫ | **15.943%** ♫ | 16.976% | 18.026% | **0.000%** ★★ 🔷 🥇 | **0.362%** ★ 🔹 | 2.068% | 0.929% | 0.000% 🥇 | 越低越好 |
| S2 补全平均码长 [10](#zh-benchmark-metric-s2CompletionMeanKeys) | **2.843299** ♫♫ | 2.998938 | **2.980691** ♫ | 3.041932 | **2.000000** ★★ 🔷 🥇 | **2.028631** ★ 🔹 | 2.097424 | 2.072546 | 2.000000 🥇 | 越低越好 |
| S2 补全中心时间（ms） [11](#zh-benchmark-metric-s2CompletionCenterMs) | **181.361** ♫♫ | 203.165 | **201.462** ♫ | 210.609 | **69.451** ★★ 🔷 🥇 | **75.149** ★ 🔹 | 89.817 | 90.257 | 79.890 | 越低越好 |
| S2 异键同指率 [12](#zh-benchmark-metric-s2DifferentKeySameFingerRate) | **5.658%** ♫♫ | 7.255% | **6.395%** ♫ | 7.137% | **4.642%** ★ 🔹 | **4.519%** ★★ 🔷 🥇 | 5.989% | 11.638% | 11.343% | 越低越好 |
| 综合补全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) [13](#zh-benchmark-metric-cktV3) | **8.468571** ♫♫ 🔷 🥇 | **8.577115** ♫ 🔹 | 8.800965 | 8.982341 | **9.589625** ★ | **9.468346** ★★ | 9.685188 | 10.000000 | 9.461105 | 越低越好 |
| 综合补全 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) [14](#zh-benchmark-metric-cktV4) | **8.516321** ♫♫ 🔷 🥇 | **8.683308** ♫ 🔹 | 9.069325 | 9.290216 | **9.080591** ★★ | **9.341877** ★ | 9.576771 | 10.000000 | 9.184607 | 越低越好 |
| 综合补全 CKT v5 [15](#zh-benchmark-metric-cktV5) | **8.463503** ♫♫ 🔷 🥇 | **8.616889** ♫ 🔹 | 9.039978 | 9.253774 | **9.092312** ★★ | **9.344542** ★ | 9.578674 | 10.000000 | 9.195422 | 越低越好 |
| 综合补全 CKT v5.1 [16](#zh-benchmark-metric-cktV51) | **8.472316** ♫♫ 🔷 🥇 | **8.625747** ♫ 🔹 | 9.035702 | 9.244934 | **9.101838** ★★ | **9.344542** ★ | 9.578674 | 9.999357 | 9.202834 | 越低越好 |
| [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量 [17](#zh-benchmark-metric-ensembleV3) | **10.877883** ♫ | **10.836324** ♫♫ | 11.033457 | 11.014355 | **10.621373** ★★ 🔷 | 10.789869 | —[?](#zh-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | 越低越好 |
| [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量 [18](#zh-benchmark-metric-ensembleV4) | **10.925206** ♫ | **10.882708** ♫♫ | 11.092488 | 11.072641 | **10.684496** ★★ 🔷 | 10.856836 | —[?](#zh-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | 越低越好 |
| [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量 [19](#zh-benchmark-metric-ensembleV5) | **10.070954** ♫ 🔹 | **10.034586** ♫♫ 🔷 🥇 | 10.352718 | 10.376587 | **10.315249** ★★ | **10.540694** ★ | 11.108142 | 11.478960 | 11.091225 | 越低越好 |
| [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) [20](#zh-benchmark-metric-ensembleV6CW150) | **8.479664** ♫ 🔹 | **8.358413** ♫♫ 🔷 🥇 | 8.674438 | 8.703085 | **9.368877** ★★ | **9.546709** ★ | 9.830891 | 10.000000 | 9.589632 | 越低越好 |
| 八轨综合选重率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [21](#zh-benchmark-metric-aggregateSelectionRate) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | **0.609%** ★★ 🔷 | **1.157%** ★ 🔹 | 1.230% | 1.532% | 0.572% 🥇 | 越低越好 |
| 八轨第一辅键率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [22](#zh-benchmark-metric-aggregateFirstAuxRate) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | **20.616%** ★★ 🔷 | **23.481%** ★ 🔹 | 24.796% | 26.413% | 19.746% 🥇 | 越低越好 |
| 八轨第二辅键率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [23](#zh-benchmark-metric-aggregateSecondAuxRate) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | **4.387%** ★★ 🔷 | **5.893%** ★ 🔹 | 6.310% | 7.201% | 4.158% 🥇 | 越低越好 |
| 日常左右手负载／左手占比 [24](#zh-benchmark-metric-dailyLeftRightLoad) | **1097:1052 / 51.047%** ♫♫ 🔷 🥇 | **1099:1050 / 51.140%** ♫ 🔹 | 1194:955 / 55.561% | 1255:894 / 58.399% | **997:1152 / 46.394%** ★ | 1170:979 / 54.444% | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ | 1004:1145 / 46.719% | 越接近 50% 越平衡 |
| 日常同手率 [25](#zh-benchmark-metric-dailySameHandRate) | **46.440%** ♫ | **46.347%** ♫♫ | 50.163% | 50.163% | **39.739%** ★★ 🔷 🥇 | 47.743% | 47.929% | **45.882%** ★ 🔹 | 45.416% | 越低越好；非独立速度结论 |
| 日常平均有效距离 [26](#zh-benchmark-metric-dailyMeanEffectiveDistance) | **0.712307** ♫♫ | **0.725059** ♫ | 0.802886 | 0.811285 | 0.685068 | **0.680112** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | 越低越好 |
| 20 合同 QAZ 左小指组峰值 [27](#zh-benchmark-metric-leftPinkyQAZPeak20Contracts) | **11.380%** ♫♫ 🔷 🥇 | **12.539%** ♫ 🔹 | 16.156% | 16.131% | 17.637% | **16.786%** ★★ | **16.786%** ★★ | 17.160% | 16.661% | 越低越好 |
| 20 合同 P 区右小指组峰值 [28](#zh-benchmark-metric-rightPinkyPeak20Contracts) | 7.273% | **3.355%** ♫♫ | 7.683% | **4.146%** ♫ | **3.150%** ★ 🔹 | 9.690% | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | 越低越好 |
| 20 合同最大单指峰值 [29](#zh-benchmark-metric-maxFingerPeak20Contracts) | **24.301%** ♫♫ 🔷 🥇 | 28.218% | **24.933%** ♫ 🔹 | 25.504% | 35.359% | **26.136%** ★★ | **28.705%** ★ | 29.531% | 29.271% | 越低越好 |
| 日常纯双拼移动手分数（含标点） [30](#zh-benchmark-metric-dailyEightScenarioMovingHand) | **130.460** ♫♫ | **126.615** ♫ | 111.396 | 112.315 | **136.979** ★ 🔹 | 135.893 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | 越高越好 |
| S2 主键区占比 [31](#zh-benchmark-metric-homeShareS2) | **43.767%** ♫♫ | 41.966% | **42.319%** ♫ | 40.977% | 40.342% | **52.882%** ★★ 🔷 🥇 | **51.374%** ★ 🔹 | 49.001% | 36.600% | 越高越好 |
| 20 合同 TYB 双食指组峰值 [32](#zh-benchmark-metric-indexFingerTYBPeak20Contracts) | **12.121%** ♫♫ 🔷 🥇 | **12.779%** ♫ 🔹 | 17.811% | 17.811% | **12.840%** ★★ | **13.448%** ★ | 14.902% | 14.733% | 12.358% | 越低越好 |
| 完整两形辅主键区下限（字／二字词） [33](#zh-benchmark-metric-homeFloor20Contracts) | **28.147%** ♫♫ | **27.713%** ♫ | 27.039% | 26.826% | 29.717% | **36.468%** ★★ 🔷 🥇 | **34.748%** ★ 🔹 | 30.815% | 24.243% | 越高越好 |
| 音节域大小（无调／带调） [34](#zh-benchmark-metric-legalSyllables) | 1407 | 1407 | 1407 | 1407 | 399 | 399 | 399 | 399 | 399 | 观察分布，不单独判优 |
| 静态空码（399／1407 音节域） [35](#zh-benchmark-metric-staticVacancies) | 64 / 690 (9.275%) | 31 / 546 (5.678%) | 31 / 529 (5.860%) | 12 / 441 (2.721%) | 147 / 546 (26.923%) | 141 / 529 (26.654%) | 86 / 441 (19.501%) | 69 / 441 (15.646%) | 277 / 676 (40.976%) | 观察分布，不单独判优 |
| 综合补全 CKT 6.1 v7 [36](#zh-benchmark-metric-cktV61) | **8.083844** ♫♫ 🔷 🥇 | **8.321061** ♫ 🔹 | 8.858649 | 9.080426 | **8.814586** ★★ | **9.280927** ★ | 9.487587 | 10.000000 | —[?](#zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×2 [37](#zh-benchmark-metric-cktV61CostDoubled) | **7.570406** ♫♫ 🔷 🥇 | **7.862209** ♫ 🔹 | 8.574709 | 8.847927 | **8.659377** ★★ | **9.244386** ★ | 9.480619 | 10.000000 | —[?](#zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×3 [38](#zh-benchmark-metric-cktV61CostTripled) | **7.232724** ♫♫ 🔷 🥇 | **7.563570** ♫ 🔹 | 8.381683 | 8.689242 | **8.585231** ★★ | **9.226908** ★ | 9.481779 | 10.000000 | —[?](#zh-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 认知成本 ×5 [39](#zh-benchmark-metric-cktV61CostQuintupled) | **6.800724** ♫♫ 🔷 🥇 | **7.185562** ♫ 🔹 | 8.132017 | 8.483301 | **8.518130** ★★ | **9.211382** ★ | 9.489765 | 10.000000 | —[?](#zh-benchmark-missing) | 越低越好 |
| 综合补全 CKT v5.2 [40](#zh-benchmark-metric-cktV52) | **8.486449** ♫♫ 🔷 🥇 | **8.637805** ♫ 🔹 | 9.040715 | 9.247780 | **9.105623** ★★ | **9.346135** ★ | 9.579658 | 10.000000 | 9.208870 | 越低越好 |
| CKT v5.2 认知成本 ×2 [41](#zh-benchmark-metric-cktV52CostDoubled) | **8.035743** ♫♫ 🔷 🥇 | **8.246902** ♫ 🔹 | 8.732539 | 9.003823 | **9.045474** ★★ | **9.280379** ★ | 9.556647 | 10.000000 | 9.120877 | 越低越好 |
| CKT v5.2 认知成本 ×3 [42](#zh-benchmark-metric-cktV52CostTripled) | **7.729547** ♫♫ 🔷 🥇 | **7.983877** ♫ 🔹 | 8.510064 | 8.826406 | **9.028431** ★★ | **9.236348** ★ | 9.542242 | 10.000000 | 9.082275 | 越低越好 |
| CKT v5.2 认知成本 ×5 [43](#zh-benchmark-metric-cktV52CostQuintupled) | **7.321479** ♫♫ 🔷 🥇 | **7.634934** ♫ 🔹 | 8.208090 | 8.584482 | **9.023525** ★★ | **9.180734** ★ | 9.525817 | 10.000000 | 9.048291 | 越低越好 |
| v5.2 加权运动耗时（ms） [44](#zh-benchmark-metric-v52MotorUpperMs) | **337.633** ♫♫ 🔷 🥇 | **339.680** ♫ 🔹 | 342.880 | 345.708 | **340.210** ★★ | **341.728** ★ | 346.820 | 358.648 | 344.268 | 越低越好 |
| v5.2 加权认知耗时（ms） [45](#zh-benchmark-metric-v52CognitiveMs) | **51.297** ♫♫ 🔷 🥇 | **55.632** ♫ 🔹 | 77.858 | 83.360 | **78.809** ★★ | **93.320** ★ | 98.764 | 107.694 | 75.256 | 越低越好 |
| v5.2 加权有效耗时（ms） [46](#zh-benchmark-metric-v52EffectiveMs) | **388.930** ♫♫ 🔷 🥇 | **395.312** ♫ 🔹 | 420.738 | 429.068 | **419.019** ★★ | **435.049** ★ | 445.584 | 466.343 | 419.524 | 越低越好 |
| v5.2 第一辅键率 [47](#zh-benchmark-metric-v52FirstAuxRate) | **14.578%** ♫♫ 🔷 🥇 | **15.788%** ♫ 🔹 | 20.411% | 21.925% | **20.616%** ★★ | **23.481%** ★ | 24.796% | 26.413% | 19.746% | 越低越好 |
| v5.2 第二辅键率 [48](#zh-benchmark-metric-v52SecondAuxRate) | **2.131%** ♫♫ 🔷 🥇 | **2.352%** ♫ 🔹 | 4.465% | 4.742% | **4.350%** ★★ | **5.823%** ★ | 6.209% | 7.087% | 4.116% | 越低越好 |
| v5.2 第三辅键率 [49](#zh-benchmark-metric-v52ThirdAuxRate) | **0.000%** ♫♫ 🔷 🥇 | **0.000%** ♫♫ 🔷 🥇 | 0.646% | 0.669% | **0.000%** ★★ 🔷 🥇 | **0.764%** ★ | 0.814% | 1.060% | 0.000% 🥇 | 越低越好 |
| v5.2 终局选重率 [50](#zh-benchmark-metric-v52SelectionRate) | **0.177%** ♫♫ 🔷 🥇 | **0.184%** ♫ 🔹 | 0.195% | 0.204% | 0.589% | **0.470%** ★★ | **0.499%** ★ | 0.604% | 0.553% | 越低越好 |
| v5.2 平均扫描排除候选数 [51](#zh-benchmark-metric-v52MeanRejectedCandidates) | **0.002199** ♫ 🔹 | **0.002133** ♫♫ 🔷 🥇 | 0.002370 | 0.002487 | 0.007462 | **0.005922** ★★ | **0.006245** ★ | 0.007673 | 0.007006 | 越低越好 |
| v5.2 平均翻页次数 [52](#zh-benchmark-metric-v52MeanPageActions) | 0.000008 | **0.000000** ♫♫ 🔷 🥇 | **0.000006** ♫ | 0.000007 | 0.000012 | **0.000007** ★ | **0.000006** ★★ 🔹 | 0.000011 | 0.000009 | 越低越好 |
| v5.2 平均编码按键数 [53](#zh-benchmark-metric-v52MeanKeys) | **3.746022** ♫♫ 🔷 🥇 | 3.762088 | **3.755215** ♫ 🔹 | 3.773361 | 3.836429 | **3.800681** ★★ | **3.818193** ★ | 3.845605 | 3.816075 | 越低越好 |
| v5.2 单倍成本点最优（非生产辅序） [54](#zh-benchmark-metric-v52PointOptimalDefault) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 越低越好 |
| v5.2 加倍成本点最优（非生产辅序） [55](#zh-benchmark-metric-v52PointOptimalDoubled) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 未重选辅序[?](#zh-benchmark-missing) | 越低越好 |
| v5.2 终局主键区占比 [56](#zh-benchmark-metric-terminalHome) | **44.052%** ♫♫ | 41.602% | **42.598%** ♫ | 40.366% | 38.208% | **45.710%** ★★ 🔷 🥇 | 44.043% | **44.760%** ★ 🔹 | 36.394% | 越高越好 |
| v5.2 终局上排占比 [57](#zh-benchmark-metric-terminalUpper) | 31.472% | 33.776% | 34.115% | 36.379% | 39.611% | 31.653% | 33.274% | 32.858% | 40.950% | 观察分布，不单独判优 |
| v5.2 终局下排占比 [58](#zh-benchmark-metric-terminalLower) | 24.476% | 24.622% | 23.288% | 23.256% | 22.180% | 22.636% | 22.684% | 22.382% | 22.656% | 观察分布，不单独判优 |
| v5.2 终局左小指负载 [59](#zh-benchmark-metric-terminalLeftPinky) | **7.072%** ♫♫ 🔷 🥇 | **8.407%** ♫ 🔹 | 8.512% | 8.583% | 10.236% | **8.472%** ★★ | **8.522%** ★ | 9.785% | 8.520% | 越低越好 |
| v5.2 终局右小指负载 [60](#zh-benchmark-metric-terminalRightPinky) | 6.088% | **3.139%** ♫♫ | 6.747% | **3.655%** ♫ | **2.507%** ★ 🔹 | 7.869% | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | 越低越好 |
| v5.2 终局最大单指负载 [61](#zh-benchmark-metric-terminalMaxFinger) | **23.364%** ♫♫ 🔷 🥇 | 27.387% | **24.165%** ♫ 🔹 | 24.252% | 27.985% | **25.388%** ★★ | **25.631%** ★ | 26.453% | 27.032% | 越低越好 |
| v5.2 终局左手占比 [62](#zh-benchmark-metric-terminalLeftShare) | **52.105%** ♫♫ 🔷 🥇 | **52.407%** ♫ 🔹 | 54.947% | 57.514% | **53.831%** ★ | **53.765%** ★★ | 57.412% | 57.638% | 53.750% | 越接近 50% 越平衡 |
| v5.2 终局异键同指率 [63](#zh-benchmark-metric-terminalDifferentKeySameFinger) | **8.632%** ♫♫ 🔹 | 10.000% | **9.195%** ♫ | 9.707% | **8.956%** ★ | **8.357%** ★★ 🔷 🥇 | 9.551% | 10.536% | 10.581% | 越低越好 |
| v5.2 终局同指率 [64](#zh-benchmark-metric-terminalSameFinger) | **11.933%** ♫♫ 🔷 🥇 | 13.693% | **13.087%** ♫ | 13.674% | **12.635%** ★ | **12.374%** ★★ 🔹 | 13.506% | 16.442% | 15.933% | 越低越好 |
| v5.2 终局同手率 [65](#zh-benchmark-metric-terminalSameHand) | **47.382%** ♫♫ | **48.691%** ♫ | 48.809% | 48.880% | **43.210%** ★★ 🔷 🥇 | **46.592%** ★ 🔹 | 47.071% | 49.134% | 47.045% | 越低越好 |
| v5.2 终局交替率 [66](#zh-benchmark-metric-terminalAlternation) | **52.618%** ♫♫ | **51.309%** ♫ | 51.191% | 51.120% | **56.790%** ★★ 🔷 🥇 | **53.408%** ★ 🔹 | 52.929% | 50.866% | 52.955% | 越高越好 |
| 带调原生四轨主键区下限 [67](#zh-benchmark-metric-nativeHomeFloor) | 37.317% | 35.628% | **40.261%** ♫♫ 🔷 🥇 | **37.672%** ♫ 🔹 | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 越高越好 |
| 带调原生四轨左小指峰值 [68](#zh-benchmark-metric-nativeLeftPinkyPeak) | **7.774%** ♫♫ 🔷 🥇 | 10.461% | 9.394% | **9.304%** ♫ 🔹 | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 越低越好 |
| 带调原生四轨右小指峰值 [69](#zh-benchmark-metric-nativeRightPinkyPeak) | 7.076% | **3.393%** ♫♫ 🔷 🥇 | 9.212% | **4.418%** ♫ 🔹 | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 越低越好 |
| 带调原生四轨最大单指峰值 [70](#zh-benchmark-metric-nativeMaxFingerPeak) | **25.829%** ♫♫ 🔷 🥇 | 27.837% | **26.012%** ♫ 🔹 | 27.836% | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 越低越好 |
| 带调原生四轨 TYB 峰值 [71](#zh-benchmark-metric-nativeTYBPeak) | 15.546% | **15.503%** ♫ 🔹 | 15.517% | **15.448%** ♫♫ 🔷 🥇 | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 不适用[?](#zh-benchmark-missing) | 越低越好 |
| 四码五截面平均跨词长受影响率 [72](#zh-benchmark-metric-fourCodeCrossAffected) | **4.256%** ♫♫ 🔷 🥇 | **4.555%** ♫ 🔹 | 5.795% | 6.510% | **5.251%** ★★ | **5.948%** ★ | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | 越低越好 |
| 四码五截面平均跨词长首选损失率 [73](#zh-benchmark-metric-fourCodeCrossFirstChoiceLoss) | **1.319%** ♫♫ 🔷 🥇 | **1.334%** ♫ 🔹 | 1.801% | 2.003% | **1.821%** ★★ | **1.943%** ★ | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | —[?](#zh-benchmark-missing) | 越低越好 |

♫♫／♫ 表示带调组第一／第二名（最多 4 列）。★★／★ 表示无调组第一／第二名（最多 4 列）。🔷／🔹 表示跨组第一／第二名（最多 8 列）。音符、星标和菱形均排除[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)。🥇 表示含首道在内的全场最优值（最多 9 列）。各范围按未舍入原值独立排名，并列第一后跳过第二名。静态空码、音节域大小和上下排分布不判优。其余跨合同模型分只表示所列任务成本，不等于真人速度。详见逐项注释。

竹系 v5.2 发布分为 9.344919。为统一各列词轨的参考值，本表用同一组 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 逐轨耗时复算，默认分为 9.346135，各费用倍率也采用该口径。冰雪蝉道的 v7 沿用发布页的 21×26 带调轨权。

CKT 6.1 v7 采用已修正的五轨模型（含五字以上词），按键域冻结 q；每一费用倍率下经典键道／三拼的主分均值为 10，无调布局列为形、调两成员最终主分的算术平均。[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 缺少同口径 v7 数据，显示「—」。CKT 5.2 沿用原四轨及各模式归一化，两代分数不作差；[v7 指标注释](#zh-benchmark-metric-cktV61)说明计分方法，各方案得分与五轨成本见布局比较报告。

#### 本表指标注释（简体中文）

<a id="zh-benchmark-metric-M-R2"></a>

**[1] 记忆账本 M-R2／M-T1**：无调 M-R2 逐项计入非原键声韵映射和额外路由规则；带调显示 M-T1「压缩规则下限／保守关联上界」，不是分数比值。组内先比下限，再比上界。跨组用上界与 M-R2 比较，相同再比下限，均取低值。跨账本排名仅为模型估算。两种账本都不衡量实际学习时间。

<a id="zh-benchmark-metric-initialDisorderAIDV"></a>

**[2] 全声母／字母声母／传统声母／韵母乱序度 A/I/D/V**：D 计 18 个传统单字母声母的原键偏移；I 在 D 外加入 W/Y，A 再加入 A/E/O 零声母载体；V 计 a/e/i/o/u 五类基础韵母的偏移。保留原键但另加飞键也算偏移；带调 V 在任一合法声调偏移即计一次。只按 D+V 排名，A/I 为诊断。

<a id="zh-benchmark-metric-flyingKeyComponents"></a>

**[3] 飞键成分（声母／零声母组／韵母）**：依次为声母、零声母组、韵母中需要按上下文切换物理键的成分数，按三项之和判优；不是击键次数或飞键频率。

<a id="zh-benchmark-metric-logicAuditFA1"></a>

**[4] [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 逻辑审计**：按四种拆分模板分组，统计组内最常见物理键所覆盖的频率比例；100 表示该审计模板下完全一致。带调把韵部条件化为「韵部＋声调」；高分不等于易学程度或速度。

<a id="zh-benchmark-metric-logicUniformityLUv1r"></a>

**[5] [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 逻辑均匀度**：规则一致性综合分：55% 因子一致、30% 韵部规则支持、15% 声类规则性，满分 100。带调沿用模板及权重并条件化韵部；不是键频均匀度。

<a id="zh-benchmark-metric-common399UniqueCodes"></a>

**[6] 已占用码位／音节数比 U/N（399／1407 域）**：原称「唯一码」的 U 实为不同的已占用两键码位数，不是无碰撞音节数。比例为 U÷音节数：无调除以 399，带调除以 1407。组内和跨组都按比例取高值，避免把 515/1407 判成胜过 399/399。

<a id="zh-benchmark-metric-common399CollisionBuckets"></a>

**[7] 音节重码桶／占比（399／1407 域）**：重码桶含至少两个音节。占比为重码桶数除以已占用码位数 U，组内和跨组都取低值。音节域不同，占比仅反映各自编码任务中的冲突范围。

<a id="zh-benchmark-metric-common399AffectedSyllables"></a>

**[8] 受影响音节／占比（399／1407 域）**：所有重码桶内的音节总数及其占音节域的比例，包含各桶首选；不是「多出来的重码数」N−U。分母无调为 399、带调为 1407，组内和跨组都按比例取低值。

<a id="zh-benchmark-metric-s2FrequencyWeightedMiss"></a>

**[9] 频率加权 S2 miss**：S2 为裸两键音节轨；miss 为按冻结音节频率加权、目标不在该桶首选的质量占比。带调按同一无调音节的声调频率拆分权重；不是重码桶占比，也不是实际打字错误率。

<a id="zh-benchmark-metric-s2CompletionMeanKeys"></a>

**[10] S2 补全平均码长**：为消除音节桶重码，桶内所有音节（含首选）统一追加等宽五进制编号后缀，再按音节频率平均码长；后缀使用各方案五键枚举，不是实际形辅或重复加调。

<a id="zh-benchmark-metric-s2CompletionCenterMs"></a>

**[11] S2 补全中心时间（ms）**：上述规则补全码串的 CKT 模型中心耗时，单位毫秒；带调取来源的 sound.upperMs。同表比较任务成本，不能解释为输入一个汉字的真人耗时。

<a id="zh-benchmark-metric-s2DifferentKeySameFingerRate"></a>

**[12] S2 异键同指率**：裸音节两键中，两键不同但分配给同一手指的频率加权比例；不含相同键连按。减少它是局部人体工学目标，不单独证明更快。

<a id="zh-benchmark-metric-cktV3"></a>

**[13] 综合补全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)**：逐词长独立候选池的历史补全成本模型，使用旧 CKT 与辅码、选重认知成本，按 1:3:1:1 词长权重及四次幂归一化汇总，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 为 10；不含 v4 的跨词长联合竞争。

<a id="zh-benchmark-metric-cktV4"></a>

**[14] 综合补全 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)**：引入原生路由、四码联合候选池、逐级补辅、扫描和翻页成本的模型分。运动耗时＋认知耗时逐轨相对 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 归一化，再取加权四次幂均值；越低代表本模型任务成本越小。

<a id="zh-benchmark-metric-cktV5"></a>

**[15] 综合补全 CKT v5**：延续 v4 的补全任务，以 v5 长码运动／错误模型计分；无调汇总形、调辅八轨，带调使用纯形四轨。各代分数的模型和参考不同，不能跨版本直接相减。

<a id="zh-benchmark-metric-cktV51"></a>

**[16] 综合补全 CKT v5.1**：v5.1 在本代发布的路由、候选池和辅序下计分；保留方案专属生产辅序。它是 v5.2 的对照基线，不能把更换辅序带来的收益称为纯声韵布局收益。

<a id="zh-benchmark-metric-ensembleV3"></a>

**[17] [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量**：[A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 为该历史版本对冻结编码合同的综合当量，混合公开击键当量与几何模型；不是补全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)。仅同版本同口径横比，缺测不补零。

<a id="zh-benchmark-metric-ensembleV4"></a>

**[18] [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量**：[A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 按本代冻结权重、参考前沿及四阶广义均值汇总，公开击键当量与几何模型各占一半。不是 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)，也不是毫秒。

<a id="zh-benchmark-metric-ensembleV5"></a>

**[19] [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系综当量**：[A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 仅用旧 CKT 对 20 个固定编码合同计分，沿用本代权重、长码保护和冻结参考；不是原生逐级补全 CKT v5。

<a id="zh-benchmark-metric-ensembleV6CW150"></a>

**[20] [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能)**：19 个字词合同（不含抽象 S2），各轨 CKT 加「150 ms×非首选率」，按字词平衡权重及四次幂均值汇总，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10；150 ms 是情景参数。

<a id="zh-benchmark-metric-aggregateSelectionRate"></a>

**[21] 八轨综合选重率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 终止阶段仍不是首选的频率质量占比；在形／调辅两模式、单字至四字八轨中按 1:3:1:1 汇总。不是 v5.2 选重率；带调缺少对应汇总时留空。

<a id="zh-benchmark-metric-aggregateFirstAuxRate"></a>

**[22] 八轨第一辅键率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 八轨中实际需要第一辅键的频率加权比例，词长权重 1:3:1:1；较低表示较少触发该步骤，不代表总体速度一定更快。

<a id="zh-benchmark-metric-aggregateSecondAuxRate"></a>

**[23] 八轨第二辅键率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 八轨中实际需要第二辅键的频率加权比例，词长权重 1:3:1:1；它是所有词条中的比例，不是已用第一辅词条中的条件比例。

<a id="zh-benchmark-metric-dailyLeftRightLoad"></a>

**[24] 日常左右手负载／左手占比**：同一八场景文稿共 2149 击键，依次显示左手次数:右手次数／左手占比。含标点，不含辅码、空格及选重；仅以接近 50% 衡量双手均衡。

<a id="zh-benchmark-metric-dailySameHandRate"></a>

**[25] 日常同手率**：该日常文稿相邻击键由同一手完成的比例；低值表示更多换手。连按、滚动和键距仍会影响速度，不能单独用它作速度结论。

<a id="zh-benchmark-metric-dailyMeanEffectiveDistance"></a>

**[26] 日常平均有效距离**：moving-hand 模型逐键跟踪手的位置，取日常文稿的平均有效移动距离；为模型距离单位，不是厘米，也不是耗时。

<a id="zh-benchmark-metric-leftPinkyQAZPeak20Contracts"></a>

**[27] 20 合同 QAZ 左小指组峰值**：20 个冻结编码合同各自的 Q/A/Z 左小指键组击键占比，再取最大值；分母是该合同总击键，不是字数。降低它用于避免最坏场景负担。

<a id="zh-benchmark-metric-rightPinkyPeak20Contracts"></a>

**[28] 20 合同 P 区右小指组峰值**：20 合同各自 P 区右小指键组的击键占比最大值，包含模型分配的右侧标点键；不能只看字母 P 的次数。

<a id="zh-benchmark-metric-maxFingerPeak20Contracts"></a>

**[29] 20 合同最大单指峰值**：在每个合同统计每根手指的击键占比，再跨 20 合同和手指取最大值；降低它只表示减少负载集中，不保证其余手指更舒适。

<a id="zh-benchmark-metric-dailyEightScenarioMovingHand"></a>

**[30] 日常纯双拼移动手分数（含标点）**：同一 2149 键日常文稿的 moving-hand 综合模型分，按上游定义越高越好；包括标点，排除辅码、空格和选重，不是每分钟字数。

<a id="zh-benchmark-metric-homeShareS2"></a>

**[31] S2 主键区占比**：裸两键音节轨在模型主行键区上的击键占比，按冻结音节权重统计；较高表示较多击键留在主行，不是整体速度排名。

<a id="zh-benchmark-metric-indexFingerTYBPeak20Contracts"></a>

**[32] 20 合同 TYB 双食指组峰值**：20 合同中 T/Y/B 三个远伸食指键的合计击键占比最大值；不是双食指所有键的总负载，低值表示较少使用这组远键。

<a id="zh-benchmark-metric-homeFloor20Contracts"></a>

**[33] 完整两形辅主键区下限（字／二字词）**：来源保留的含形辅主行下限：min(C4-Snow.home, WX-Snow-12.home)，即完整两形辅的单字／二字词两合同中较低的主行击键占比；并非把 20 合同全部取最小，也不是 v5.2 逐级停码终局值。

<a id="zh-benchmark-metric-legalSyllables"></a>

**[34] 音节域大小（无调／带调）**：无调采用 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 的 399 个音节，带调采用 1407 个合法带调音节；这是被编码对象的数量，不是键域容量，不单独判优。

<a id="zh-benchmark-metric-staticVacancies"></a>

**[35] 静态空码（399／1407 音节域）**：空码＝两键键域容量−已占用码位 U。显示「空码数／容量（空码率）」；分母按布局取声母键数乘韵母键数，例如 23×30 为 690，23×23 为 529。空码可留作快捷入口，但同域重码增加也会腾出空码，故不笼统判大／小优劣，不颁奖。研究音节域不同于实际系统词典，不等于运行时声声空桶。

<a id="zh-benchmark-metric-cktV61"></a>

**[36] 综合补全 CKT 6.1 v7**：修正后的 CKT 6.1 v7 使用单字、二／三／四／五字以上词五轨及按键域冻结的 q；每档认知倍率下，经典冰雪键道／冰雪三拼主分均值为 10。无调布局列取形、调两成员最终主分算术平均。[B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 缺测；不与 v5.2 作差。

<a id="zh-benchmark-metric-cktV61CostDoubled"></a>

**[37] CKT 6.1 v7 认知成本 ×2**：CKT 6.1 v7 的认知成本 ×2 情景：候选与对应参考轨的全部认知项同时乘 2，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 2，也不是重新搜索辅序。

<a id="zh-benchmark-metric-cktV61CostTripled"></a>

**[38] CKT 6.1 v7 认知成本 ×3**：CKT 6.1 v7 的认知成本 ×3 情景：候选与对应参考轨的全部认知项同时乘 3，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 3，也不是重新搜索辅序。

<a id="zh-benchmark-metric-cktV61CostQuintupled"></a>

**[39] CKT 6.1 v7 认知成本 ×5**：CKT 6.1 v7 的认知成本 ×5 情景：候选与对应参考轨的全部认知项同时乘 5，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 5，也不是重新搜索辅序。

<a id="zh-benchmark-metric-cktV52"></a>

**[40] 综合补全 CKT v5.2**：保持 v5.1 路由、候选池及生产辅序，长码采用分块成功／错误成本：Q5=Q4(ABCD)×Q2(DE)，Q6=Q4(ABCD)×Q3(DEF)。各轨相对 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 归一化后按四次幂均值汇总，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10；不是实测速度。

<a id="zh-benchmark-metric-cktV52CostDoubled"></a>

**[41] CKT v5.2 认知成本 ×2**：CKT v5.2 的认知成本 ×2 情景：候选与对应参考轨的全部认知项同时乘 2，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 2，也不是重新搜索辅序。

<a id="zh-benchmark-metric-cktV52CostTripled"></a>

**[42] CKT v5.2 认知成本 ×3**：CKT v5.2 的认知成本 ×3 情景：候选与对应参考轨的全部认知项同时乘 3，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 3，也不是重新搜索辅序。

<a id="zh-benchmark-metric-cktV52CostQuintupled"></a>

**[43] CKT v5.2 认知成本 ×5**：CKT v5.2 的认知成本 ×5 情景：候选与对应参考轨的全部认知项同时乘 5，运动项及生产辅序不变，再按本版本归一化；不是总分直接乘 5，也不是重新搜索辅序。

<a id="zh-benchmark-metric-v52MotorUpperMs"></a>

**[44] v5.2 加权运动耗时（ms）**：v5.2 逐轨频率加权的编码运动与误击恢复模型耗时，再按 1:3:1:1 词长权重平均；不含辅码回忆、扫描及翻页认知项，不是输入法反馈延迟。

<a id="zh-benchmark-metric-v52CognitiveMs"></a>

**[45] v5.2 加权认知耗时（ms）**：加权辅码回忆与候选处理成本。默认每次辅码 300 ms、非首选决策 600 ms、每排除候选 50 ms、每翻页 300 ms，页长 6；这些是情景系数，不是真人测量常数。

<a id="zh-benchmark-metric-v52EffectiveMs"></a>

**[46] v5.2 加权有效耗时（ms）**：加权有效耗时＝加权运动耗时＋加权认知耗时，单位 ms／模型字词项。词长权重不是汉字字数分母，不能直接用 60000 除它得出每分钟字数。

<a id="zh-benchmark-metric-v52FirstAuxRate"></a>

**[47] v5.2 第一辅键率**：v5.2 中实际使用第 1 辅键的词条频率质量占比，分母为全体词条，非上一级残余词条；按 1:3:1:1 汇总。四码补主码阶段不算辅键；0 可能表示合同无此阶段或语料无需使用，不能与缺测混淆。

<a id="zh-benchmark-metric-v52SecondAuxRate"></a>

**[48] v5.2 第二辅键率**：v5.2 中实际使用第 2 辅键的词条频率质量占比，分母为全体词条，非上一级残余词条；按 1:3:1:1 汇总。四码补主码阶段不算辅键；0 可能表示合同无此阶段或语料无需使用，不能与缺测混淆。

<a id="zh-benchmark-metric-v52ThirdAuxRate"></a>

**[49] v5.2 第三辅键率**：v5.2 中实际使用第 3 辅键的词条频率质量占比，分母为全体词条，非上一级残余词条；按 1:3:1:1 汇总。四码补主码阶段不算辅键；0 可能表示合同无此阶段或语料无需使用，不能与缺测混淆。

<a id="zh-benchmark-metric-v52SelectionRate"></a>

**[50] v5.2 终局选重率**：v5.2 所有可用辅码走完后，目标仍非首选的频率加权比例。分母为全体词条质量，而非重码词条；不同于裸码 miss 或 v4 两辅观察面。

<a id="zh-benchmark-metric-v52MeanRejectedCandidates"></a>

**[51] v5.2 平均扫描排除候选数**：每项终局目标排名 r 之前需排除的候选数 r−1 的频率加权期望，包含首选项的 0；不是仅对选重项求平均，也不等于选重率。

<a id="zh-benchmark-metric-v52MeanPageActions"></a>

**[52] v5.2 平均翻页次数**：页长为 6，每项翻页次数 floor((r−1)/6) 的频率加权期望，包含不用翻页的 0；不能从平均候选排名直接推算。

<a id="zh-benchmark-metric-v52MeanKeys"></a>

**[53] v5.2 平均编码按键数**：模型各项实际停止阶段的编码串长度（主码与已用辅码）的加权均值，不含完整实战中的标点、Shift、空格和选重动作；不是每汉字实际总按键数。

<a id="zh-benchmark-metric-v52PointOptimalDefault"></a>

**[54] v5.2 单倍成本点最优（非生产辅序）**：只在默认认知成本点另行搜索辅序所得的 v5.2 最优情景分，可能不是生产稳健辅序；「未重选辅序」是缺测，不能拿生产分代填。

<a id="zh-benchmark-metric-v52PointOptimalDoubled"></a>

**[55] v5.2 加倍成本点最优（非生产辅序）**：只在两倍认知成本点重新搜索辅序所得的 v5.2 分数；与保持生产辅序的「认知成本 ×2」行不同，不代表实测速度。

<a id="zh-benchmark-metric-terminalHome"></a>

**[56] v5.2 终局主键区占比**：在 v5.2 各词条实际停止编码处累计击键后，主行键占总编码击键的比例；越高表示更少离开主行，仅为局部目标。

<a id="zh-benchmark-metric-terminalUpper"></a>

**[57] v5.2 终局上排占比**：v5.2 终局编码击键在键盘上排的比例；与主行、下排共同说明分布。不能脱离键位和手指负载，直接认为越少越好，故不颁奖。

<a id="zh-benchmark-metric-terminalLower"></a>

**[58] v5.2 终局下排占比**：v5.2 终局编码击键在键盘下排的比例，只展示分布；不能仅凭上下排比例判定舒适度或速度，故不颁奖。

<a id="zh-benchmark-metric-terminalLeftPinky"></a>

**[59] v5.2 终局左小指负载**：v5.2 终局编码中归属左小指键组的击键占比；含实际用到的辅键，不是 20 固定合同的最坏峰值。低值表示减轻此指负担。

<a id="zh-benchmark-metric-terminalRightPinky"></a>

**[60] v5.2 终局右小指负载**：v5.2 终局编码中归属右小指键组的击键占比；低值为该指减负目标，不保证总成本最优。

<a id="zh-benchmark-metric-terminalMaxFinger"></a>

**[61] v5.2 终局最大单指负载**：v5.2 终局各指击键占比的最大值，用来观察负载是否过度集中；不是对每个词条的最大值逐项平均。

<a id="zh-benchmark-metric-terminalLeftShare"></a>

**[62] v5.2 终局左手占比**：v5.2 终局总编码击键中左手承担的比例，按与 50% 的绝对差排名；不是比例越低越好，也不是比例越高越好。

<a id="zh-benchmark-metric-terminalDifferentKeySameFinger"></a>

**[63] v5.2 终局异键同指率**：v5.2 停码编码串内相邻两键不同但同指的加权比例，排除同键连按；低值只代表减少这类同指动作。

<a id="zh-benchmark-metric-terminalSameFinger"></a>

**[64] v5.2 终局同指率**：v5.2 终局相邻键同指比例，包括同键连按；因此通常高于异键同指率。低值是局部同指减负目标，并非每种同键连按都慢。

<a id="zh-benchmark-metric-terminalSameHand"></a>

**[65] v5.2 终局同手率**：v5.2 终局编码串内相邻击键同手的比例；与交替率互补。表中低值只表示较多换手，不单独断言更快。

<a id="zh-benchmark-metric-terminalAlternation"></a>

**[66] v5.2 终局交替率**：v5.2 终局相邻击键在左右手间切换的比例，等于 1−同手率；与同手率是一对互补指标，不能当作两份独立优势相加。

<a id="zh-benchmark-metric-nativeHomeFloor"></a>

**[67] 带调原生四轨主键区下限**：只看带调生产方案的单字、二／三／四字纯形四轨，取各轨主行击键占比的最小值；越高表示最差轨仍较少离开主行。无调不适用。

<a id="zh-benchmark-metric-nativeLeftPinkyPeak"></a>

**[68] 带调原生四轨左小指峰值**：带调原生纯形四轨中左小指击键占比的最大值；分母为各轨编码击键，非 20 合同峰值。

<a id="zh-benchmark-metric-nativeRightPinkyPeak"></a>

**[69] 带调原生四轨右小指峰值**：带调原生纯形四轨中右小指击键占比的最大值；低值表示最坏轨的此指负担更少。

<a id="zh-benchmark-metric-nativeMaxFingerPeak"></a>

**[70] 带调原生四轨最大单指峰值**：跨带调原生纯形四轨及所有手指取击键占比最大值；观察最坏轨的负载集中程度。

<a id="zh-benchmark-metric-nativeTYBPeak"></a>

**[71] 带调原生四轨 TYB 峰值**：带调原生纯形四轨中 T/Y/B 远伸食指键组的合计击键占比最大值；不等于两根食指总负载。

<a id="zh-benchmark-metric-fourCodeCrossAffected"></a>

**[72] 四码五截面平均跨词长受影响率**：各词长 Top 500/1000/2000/5000/10000 五个标准四码截面中，参与跨词长碰撞的词条比例，再对五截面平均；不是实际补辅终局选重率。

<a id="zh-benchmark-metric-fourCodeCrossFirstChoiceLoss"></a>

**[73] 四码五截面平均跨词长首选损失率**：同样五截面中，因为加入其他词长竞争而失去本词长首选的词条比例，取五截面平均；与「参与碰撞」不同，首选未变的词不计损失。

<a id="zh-benchmark-toned"></a>

**[T]** 带调主码含声调，后置为纯形辅；无调布局列通常汇总形／调辅两成员。v5～v5.2 无调八轨、带调纯形四轨，词长权重 1:3:1:1。表中是相应任务合同的模型值，不能将跨合同差异单独归因于声韵布局；各行边界见编号注释。

<a id="zh-benchmark-missing"></a>

**[?]** 「—」表示未发布或缺测，「不适用」表示不存在该生产合同，「未重选辅序」表示未做该成本点的独立搜索；均不是 0，不参评。单一有效列只能说明已知值，不能证明优于缺测方案。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 的 v5.2 参考辅序为形 12/213/24、调 12/213/23。

<a id="zh-benchmark-v52"></a>

**[V]** [CKT v5.2 指标定义](#zh-benchmark-metric-cktV52)说明模型评分口径。报告的逐轨复合单元格以表前说明为准，不对运动／有效耗时／按键数这类复合值颁单一奖牌。

#### 完整测评报告

当前生产布局与外部基线的可复算比较见 [当前布局比较报告](reports/shenyun-comparison.md#current-layout-233f2bcf01d9)。

[5500 字实测总榜](reports/5500字_生产方案键频总榜.md)按均键排列十四套冰雪方案。[五套双拼逐键统计](reports/readme-5500-supplement.json)与 [5500 字十二方案真实按键复测](reports/5500字_当前生产方案复测.md)取自不同版本。十二方案的按键分布见[复测原始 JSON](reports/5500字_当前生产方案复测.json)。历史资料见[5500 字图集与场景回放](reports/十一场景_5500字_当前十二方案对比评测.md)、[原 5000 字十二方案](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)。


### 英数编码补充

前文的两组英数表分别适用于冰雪兰道／冰雪兰拼、冰雪鹤道／冰雪鹤拼，21×26 数字表也包含冰雪鹮道。以下补齐其他方案；码串都是小写，候选中的大写、小写字母由选词键选择，不是按住 Shift 输入码串。

| 方案 | 字母入口 | 候选位置 |
| --- | --- | --- |
| 冰雪四拼 | 除 `A/E/I/O/U` 外，字母原键＋`oo`；`A=sea、E=see、I=sei、O=seo、U=seu` | `J/K/Q/X` 分别保留「卷／元／全／选」首选，字母在其后；其他字母码直接提供大写、小写 |
| 冰雪清韵 | 除 `A/E/I/O/U` 外，字母原键＋`.`；`A=ma、E=me、I=mi、O=mo、U=mu` | 保留原固顶候选，大写、小写为第 2、3 候选 |
| 冰雪键道、冰雪莲道、冰雪竹道、冰雪柳道 | 除 `A/I/O/U/V` 外，字母原键＋`c`；`A=xw、I=xl、O=xd、U=xh、V=xg` | 保留原汉字／词首选，大写、小写为第 2、3 候选 |
| 冰雪三拼、冰雪竹拼 | 与冰雪键道相同的基码，再加 `o`，如 `B=bco、A=xwo` | 大写、小写为第 1、2 候选；冰雪三拼的音码和辅码仍按经典三拼解释，冰雪竹拼使用自身布局 |
| 冰雪鹮道 | 除 `A/E/I/O/U` 外，字母原键＋`c`，但 `K=kw`；`A=xt、E=xp、I=xw、O=xs、U=xh` | 保留原汉字首选，大写、小写为第 2、3 候选；详见[本方案字母桶](config/snow-huandao-letter-buckets.json) |
| 冰雪蝉道 | 通常为字母原键＋`m`，例外为 `A=xt、D=ds、E=xq、I=xa、O=xg、S=ss、U=xz` | 保留原汉字首选，大写、小写为第 2、3 候选 |
| 冰雪一拼 | 未配置以上固定英文字母别名 | 直接输入英数可切换西文模式 |

以下列出前文数字表之外的固定数字别名，逐项取自各方案当前 `.fixed.txt`。`／` 表示同一数字有多个入口，「—」表示没有固定别名；选中数字候选即可上屏，原汉字候选保留。冰雪一拼没有这组固定数字别名。

| 数字 | 冰雪四拼 | 冰雪清韵 | 冰雪键道 | 冰雪三拼 | 冰雪莲道 | 冰雪竹道 | 冰雪竹拼 | 冰雪柳道 | 冰雪蝉道 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | `lie` | `l/` | `lgv` | `lgv` | `lkv` | `ltv` | `ltv` | `lk` | `lee` |
| 1 | `fii` | `yi` | `yk` | `yk` | `yb` | `yf` | `yi` | `yb` | `yv` |
| 2 | `lue`／`ria` | `vi` | `xj` | `xj` | `cw` | `rp` | `rp` | `/e` | `/d` |
| 3 | `heu`／`sao` | `s;` | `sv` | `sf` | `sn` | `sv` | `sn` | `snv` | `s,` |
| 4 | `sia` | `si` | `ski` | `sk` | `st` | `sfi` | `sf` | `st` | `sfi` |
| 5 | `gue`／`suu` | `wu` | `wj` | `wj` | `wjv` | `wh` | `wh` | `wj` | `wye` |
| 6 | `lou` | `la` | `lqo` | `lqa` | `lpo` | `lgo` | `lga` | `lpo` | `ldo` |
| 7 | `qii` | `qi` | `qkv` | `qki` | `qbv` | `qfv` | `qfi` | `qbv` | `qve` |
| 8 | `bai` | `ba` | `bsu` | `bsi` | `bxu` | `blu` | `bli` | `bcu` | `bxu` |
| 9 | `jou` | `ja` | `jqu` | `jqu` | `jku` | `jgu` | `jgu` | `j;u` | `jeu` |
| 10 | `vie` | — | `eku` | `ekv` | `egu` | `efu` | `efv` | `egu` | `kru` |

#### 其他方案的键频图

[冰雪四拼](docs/benchmark-production-sipin-5500-keyboard-heat.svg) · [冰雪清韵](docs/benchmark-production-qingyun-5500-keyboard-heat.svg) · [冰雪键道](docs/benchmark-production-classic-shape-5500-keyboard-heat.svg) · [冰雪三拼](docs/benchmark-production-classic-tone-5500-keyboard-heat.svg)。冰雪一拼尚无同口径的 5500 字回放。冰雪键道与冰雪三拼共用[经典双拼日常键频图](docs/classic-keyboard-heat.svg)，按标准主码统计。冰雪四拼、冰雪清韵与冰雪一拼不适用两键双拼统计。

### 快捷键

以下集中列出方案层快捷键；公共编辑与翻页键由各方案继承，历史和方案固定词等功能只在加载相应模块的方案中出现。

Windows、macOS 与 Linux 桌面端在中文模式按 `Ctrl+F`，即可弹出当前方案按功能分组的[快捷键表](docs/desktop-shortcuts.md)，再按一次隐藏。各方案的后置连字字桶与兜底字、结构略码或大写编码用途，列在 `e`／`v` 键位图底部两行说明下方的浅蓝横表中。全部十五套源码方案支持，输入过程中也能查看，可与键位图同时显示。macOS 使用 Control（⌃），西文模式下保留应用原来的 `Ctrl+F` 功能。

#### 候选选择与翻页

| 功能 | 快捷键 |
| --- | --- |
| 确认当前高亮候选 | `Space` |
| 四主码阶段选择四字词首选 | `Shift+,`，即 `<`／《 |
| 四主码阶段按词长优先选择 | `Shift+.`，即 `>`／》；21×21 为五字及以上优先、二字兜底，21×26 为三字优先、五字及以上兜底 |
| 十五套方案选择当前页第 2～6 候选 | `2 / 3 / 8 / 9 / 0`；冰雪一拼与其他方案统一，空格确认当前高亮候选 |
| 上移/下移一个候选 | `Up` / `Down`，或 `Ctrl+K` / `Ctrl+J` |
| 上移/下移两个候选 | `Ctrl+H` / `Ctrl+L` |
| 下一页 | `Tab`、`Ctrl+,` 或 `Page_Down` |
| 上一页 | `Ctrl+M` 或 `Page_Up`；除冰雪清韵外，翻页后也可用 `Shift+Tab` |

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
| 撤销最近一次选词，否则删除光标前一个输入码 | `BackSpace`；冰雪一拼默认回退一个音节 |
| 回退一个音节 | `Ctrl+BackSpace` |
| 删除光标后的输入码 | `Delete` 或 `Ctrl+D` |
| 清空当前输入 | `Escape` |
| 以词定字：上屏当前多字候选的首字/末字 | `[` / `]` |
| 单字候选重复上屏 | `]` |
| 双拼单字核心：预览「是→上」静态连接，支持补辅、撤销和下一声母顶屏；其他方案保留原「×是」功能 | `[` |

`Ctrl+U`／`Ctrl+I` 适用于全部十一个冰雪方案：冰雪四拼、冰雪清韵、冰雪一拼按原生音节边界移动，八套双拼方案按逻辑字位移动。移动到词中某个音节后，可选择截至该位置的候选，再继续处理剩余输入。冰雪一拼在整句模式和带空格追加的多音节词中均可使用。

#### 上屏方式

| 功能 | 快捷键 |
| --- | --- |
| 上屏原始输入码 | `Enter` |
| 上屏转换后的脚本文本 | `Ctrl+Enter` |
| 上屏当前候选的注释 | `Ctrl+Shift+Enter` |
| 单击 `Shift` 切换中／西文 | 行为由前端的 `ascii_composer/switch_key_bindings` 决定；设为 `commit_text` 时上屏首选并切换，设为 `inline_ascii` 时进入行内临时西文，不能假定所有安装的左右 Shift 相同 |

#### 输入模式与方案开关

| 功能 | 快捷键 |
| --- | --- |
| 桌面分组快捷键表 | 中文模式按 `Ctrl+F`，再次按下隐藏；输入过程中也可查看，支持十五套方案 |
| 桌面键位图 | 中文且空输入时，冰雪四拼、冰雪鹤道、冰雪鹤拼、冰雪鹮道按 `e`，冰雪兰道、冰雪兰拼、冰雪莲道、冰雪键道、冰雪三拼按 `v`；再次按下隐藏 |
| 切换结束/缓冲 | 所有方案用 `Ctrl+B`；除冰雪清韵、冰雪一拼外，也可输入 `o` 后选择「开启缓冲」或「关闭缓冲」；冰雪一拼的 `jio` 并击等效于 `Ctrl+B` |
| 可筛选方案菜单 | `F4` 或 `Ctrl+反引号`；输入 `zd`、`zp` 分别查找冰雪竹道、冰雪竹拼，输入 `ld` 同时显示冰雪兰道、冰雪莲道和冰雪柳道，输入 `liudao` 单独定位冰雪柳道，输入 `dtld` 单独定位冰雪莲道，输入 `hd` 同时显示冰雪鹤道和冰雪鹮道，输入 `dthd` 单独定位冰雪鹮道。仅允许切换当前 `schema_list` 中已启用并部署的方案；未启用的方案仍显示名称与提示，旧编译文件不会使其重新可选 |
| 可筛选方案选项 | 打开方案菜单后选择首项「方案选项」，输入名称声母筛选，例如 `dcgd` 找「导出固顶」、`drgd` 找「导入固顶」、`drfs` 找「导入方式」、`hc` 找「结束 → 缓冲」；同时匹配开关各状态名，精确匹配优先，其余按声母有序子序列筛选；退格删空后恢复全部选项，空格或回车确认，`Esc` 关闭 |
| 原生方案选单 | `Ctrl+Shift+反引号`；将 `snow_schema_menu_default_patch.yaml` 合并到 `default.custom.yaml` 后重新部署，同时兼容 `grave` 和小狼毫传入的 `asciitilde` |
| 切换到下一个输入方案 | `Ctrl+Shift+1` |
| 切换中/西文 | `Ctrl+Shift+2` |
| 切换半角/全角 | `Ctrl+Shift+3` |
| 切换简体/繁体 | `Ctrl+Shift+4`；冰雪清韵简繁通打，不设此开关 |
| 切换中文/西文标点 | `Ctrl+Shift+5` |
| 显示/隐藏 Unicode 注解 | `Ctrl+Q`；除三套 21×26 方案外的八套方案提供，注解开关不等于提供 Unicode 输入入口 |
| 显示/隐藏拆分提示 | `Ctrl+S`（冰雪兰道、冰雪莲道、冰雪键道、冰雪清韵） |
| 临时切换字词／单字 | 冰雪清韵有候选时按 `Shift+Tab`，本次上屏后恢复原设置 |

在方案选单、方案选项及固顶结果页中，单击已配置中西文切换行为的 `Shift` 会先关闭菜单，再按原配置切换，避免上屏内部菜单编码；`Shift` 组合键和已禁用切换的 `Shift` 保持原有行为。

在西文模式下，除切回中文的绑定外，Ctrl／Alt／Super 组合键交给前台应用，不触发这些方案功能。桌面浮窗须安装新版 helper，手机端不接管 `Ctrl+F` 或独立 `e`／`v`。

#### 历史、删词与方案固定词

| 功能 | 快捷键 |
| --- | --- |
| 打开输入历史 | 除冰雪一拼外，普通方案以 `i` 引导，冰雪清韵以单个反引号引导；清韵与反查共享前缀，历史、反查候选按各自路由出现 |
| 在历史面板选择第 2～6 项 | `Ctrl+2/3/8/9/0` |
| 删除高亮的普通 Rime 用户词 | `Ctrl+Delete` |
| 固定/取消固定当前候选 | `Ctrl+/` |
| 开始手动加词；再次按下完成添加 | 所有方案使用 `Ctrl+.`；进入后方案状态显示「加词中」，过程中可按 `Escape` 取消 |
| 将已固定候选上移/下移一位 | `Ctrl+[` / `Ctrl+]` |
| 重置当前编码下的方案固定候选 | `Ctrl+\` |

`[`／`]` 的具体行为按下方条件表区分；单字待确认连接与大写连字均按静态系统词频和字桶顺序排列，不读取或写入标准词码学习。标准词码继续独立学习，使用连接入口不会强制改变标准码首选。

普通 Rime 用户词和方案固定词是两套机制：前者使用 `Ctrl+Delete` 删除；通过 `Ctrl+.` 手动加入的方案固定词，选中后使用 `Ctrl+/` 取消或禁用。静态 YAML 词典中的正式词条不能通过快捷键删除。

手动加词是两段式操作：先输入以后用于查询新词的目标编码并按 `Ctrl+.`，再正常输入且上屏新词的全部文字，最后再次按 `Ctrl+.` 保存；第一下不是把当前候选直接加入词典，最后一段文字也须先上屏。

#### 方案专属编码键（含大写）

这些键属于编码规则而非 `Ctrl` 类快捷键，但会直接影响前四码内大写字母的含义，故与快捷键并列说明。

| 方案 | 大写字母在前四码附近的含义 |
| --- | --- |
| 冰雪四拼 | 保留结构略码：候选少于四字时，`A/D/L/B/F/R/U/K/J/P/N/G/E/T/Y/I/O/W/Q` 等键可直接生成叠词或插字结构，补辅后仍可使用。飞码下已有四个音节的声母时，大写声母继续编码。实验性 `Alt+A` 复用大写 `A` 的完整重复功能，例如 `wg` 后按 `Alt+A` 输出「这个这个」；仅当前端实际传入该按键时有效，普通小狼毫尚不能保证支持，见 [Windows 左 Alt 调查记录](docs/windows-alt-shortcuts.md)。 |
| 冰雪兰拼 | 不作结构略码。前三个声母后的大写字母用于补该字韵母；第四字起只取声母，已有四个小写声母后，大写字母作为下一字声母继续编码。 |
| 冰雪兰道 | 与冰雪兰拼相同：大写用于三字及以上简拼补韵，不作结构略码。 |
| 冰雪莲道 | 沿用冰雪兰道的大写补韵和长词续写，第二码按本方案带调布局解释；不使用下表的大写连接字桶。 |
| 冰雪三拼 | 与冰雪兰拼功能相同，但按经典双拼布局解释大写韵键。 |
| 冰雪键道 | 与冰雪兰道功能相同，但按经典双拼布局解释大写韵键。 |
| 冰雪鹤道、冰雪鹤拼、冰雪鹮道 | 「大写连接」模式按下表预览后置连接；切回「大写略码」时，单字、二字词和三字词补辅后仍可用结构略码。例如冰雪鹤道输入 `jplio` 得到「举例」，再按 `G` 上屏「举个例」。裸四声母及已有大写续写链仍保留长词续写，补辅后的四字词可连接。 |
| 冰雪清韵 | 不作结构略码。大写声母或韵键用于四码后的继续编码及回头补码，随后按对应小写编码处理。 |
| 冰雪一拼 | 按并击音节和功能并击解释按键，不使用大写连字表。 |

#### 大写后置连字：21 键对照

大写连字仅适用于冰雪鹤道、冰雪鹤拼、冰雪鹮道。在方案菜单选择「大写连接」；未保存过选择时默认开启，切换后按方案保存，例如冰雪鹤道使用 `snow_connector_preferences.snow_hedao.yaml`。新会话优先读取本方案的文件，没有记录时沿用旧文件 `snow_connector_preferences.yaml` 中的选择。旧文件保持不变。

输入合法核心编码后按对应大写声母键，在候选区预览「核心＋后置字」，不会立即上屏；继续补辅可筛选，空格、回车或选词数字确认，下一小写声母可提交并开始下一词。静态匹配会按核心的真实读音和辅码查找完整词语，不只是把当前首选机械拼上一个字；没有完整匹配时才用普通候选追加「兜底字」。连接结果不自动造词或调频。

下表逐项取自[当前连字配置](config/connector-trial.json)，按物理大写键排列，每个方案占「匹配字桶」「兜底字」两列。`（甲、乙）` 表示同桶按系统词频竞争，`甲→乙` 表示前桶没有完整匹配时才查后桶，「—」表示只做默认追加；兜底字不一定属于匹配桶。三个方案的声母布局不同，不能把同一行理解为同一个拼音声母；例如冰雪鹮道「时→是」在 `S`，冰雪鹤道、冰雪鹤拼在 `V`。

<!-- uppercase-connectors -->
| 大写键 | 冰雪鹤道·匹配字桶 | 冰雪鹤道·兜底字 | 冰雪鹤拼·匹配字桶 | 冰雪鹤拼·兜底字 | 冰雪鹮道·匹配字桶 | 冰雪鹮道·兜底字 |
| :---: | --- | :---: | --- | :---: | --- | :---: |
| `B` | 别 | 不 | （便、别） | 不 | （不、别） | 不 |
| `C` | — | 从 | — | 从 | — | 从 |
| `D` | 多 | 地 | 多 | 到 | 多 | 到 |
| `F` | （且、前、非） | 去 | （且、前、非） | 去 | 非 | 非 |
| `G` | （该、过） | 过 | （该、过） | 过 | （个、过） | 过 |
| `H` | 后 | 后 | 后 | 后 | 后 | 后 |
| `J` | （较、而） | 就 | （较、而） | 就 | （经、较） | 就 |
| `K` | — | 可 | — | 可 | 这 | 中 |
| `L` | 来 | 来 | 来 | 来 | 来 | 来 |
| `M` | — | 们 | 们→没 | 吗 | 们→没 | 们 |
| `N` | 能 | 内 | 能 | 内 | 能 | 内 |
| `P` | — | 凭 | — | 凭 | — | 可 |
| `Q` | 中 | 中 | （中、这） | 中 | （且、前） | 去 |
| `R` | — | 让 | — | 让 | 而 | 让 |
| `S` | — | 所 | — | 所 | 时→是 | 时 |
| `T` | 他 | 他 | 挺→他 | 他 | 挺 | 他 |
| `V` | 时→是 | 时 | 时→是 | 时 | 除 | 出 |
| `W` | （愿、有）→要 | 有 | （有、要） | 有 | （为、未）→我 | 外 |
| `X` | 除 | 超 | 除 | 超 | （些、先、须） | 想 |
| `Y` | （外、未、些、先）→为 | 我 | （外、未、些、想） | 我 | （有、由、要） | 由 |
| `Z` | 最 | 再 | 最 | 再 | （再、在） | 在 |
<!-- /uppercase-connectors -->

例如冰雪鹤道、冰雪鹤拼输入 `xY` 预览「除外」，再按 `BackSpace` 取消连接并保留 `x`，按 `b` 则提交「除外」并开始下一词；冰雪鹮道输入 `bS` 预览「不时」、`bkmoY` 预览「并没有」。示例按各方案分别编码，不能跨布局直接套用。

大写连接覆盖单一完整 abc 段的一至四字核心及允许的辅码，完整连接结果最多五字；冰雪鹤拼还允许长单字调笔码。缓冲模式、光标中部、已确认片段、反查与独立部件辅码不接入；裸四声母及其大写续写链优先保留长词续写，四字核心补辅后仍可连接。按键接管范围、补码提示与完整边界见[大写连接](docs/connector-trial.md)。

#### 方括号：单字、词语与连接状态

下表中的「单字核心」是本方案能解析为一个字的合法编码，包括一简、声辅及完整音形／调笔码；它不是「普通首选刚好只有一个字」。同样，一个声母也可能首选多字简词，所以只数输入字母或表面音节并不能决定 `[` 的行为。

| 当前输入与候选条件 | 适用方案／状态 | `[` | `]` |
| --- | --- | --- | --- |
| 合法单字核心，未进入连接 | 冰雪兰道、冰雪兰拼、冰雪莲道、冰雪键道、冰雪三拼 | 预览「是→上」二字连接，不立即上屏；无完整匹配时普通单字加「是」兜底 | 当前高亮候选是单字时重复该字并上屏；是多字候选时取末字 |
| 合法单字核心，未进入连接 | 冰雪鹤道、冰雪鹤拼、冰雪鹮道，且开启「大写连接」 | 同上，必须是合法单字核心，不允许把多字词核心冒充单字 | 同上 |
| 当前高亮候选为单字，未进入静态连接 | 冰雪四拼、冰雪清韵、冰雪一拼，或双拼不满足上面接管条件 | 保留原「×是」兼容查询／上屏 | 重复该字并上屏 |
| 二字词编码，无合法单字核心接管 | 所有十一套方案 | 取当前高亮二字词的首字并上屏 | 取末字并上屏 |
| 三字及以上词、或多音节句子候选，无合法单字核心接管 | 所有十一套方案 | 取当前高亮候选首字并上屏，不是逐音节翻页 | 取末字并上屏 |
| 已处于 `[` 或大写连接待确认状态 | 八套双拼的相应连接入口 | 先确认当前连接结果，再按普通方括号／标点路径处理 | 同左；此时不是重复连接前的单字 |
| 没有可供选择的候选 | 所有方案 | 不触发以词定字或单字连接，交给原生按键／标点规则 | 同左；冰雪一拼另有输入中方括号翻页绑定，仅在前面的候选处理未接管时适用 |

单字 `[` 的字桶顺序统一为「是→上」；大写表中「时→是」是另一个入口。五套 21×21 不需要打开大写连接开关；三套 21×26 关闭大写连接后，单字 `[` 也回到原兼容行为。静态连接不接管缓冲、反查、光标中部及独立部件辅码；条件不满足时以普通候选操作为准。详见[单字连接](docs/adaptive-append-shi.md)。

| 连接预览后的操作 | 行为 |
| --- | --- |
| 合法的五辅键 | 继续细化连接核心；无效补码不提交旧结果 |
| `BackSpace` | 先逐键删除连接后补入的码；删完后再次按下才取消连接，保留原核心及连接前已有辅码 |
| `Esc` | 清空当前输入，不提交连接结果 |
| `Space`、`Enter`、`2/3/8/9/0` | 确认当前或对应连接候选 |
| 下一小写声母 | 提交连接结果，再以该键开始下一词 |
| 上下、翻页及 `Ctrl+J/K/H/L/M`、`Ctrl+,` | 在连接菜单选词与翻页，保留连接及补辅 |
| 左右、`Home/End/Delete` 及相应编码光标移动键 | 解除连接，恢复核心候选后再执行编辑 |
| 另一个大写声母 | 大写连接可替换连接键，不叠加第二个字；单字 `[` 状态不把大写键当作续接第二个字 |

`Ctrl+[`／`Ctrl+]` 是固定候选上移／下移，与不带修饰键的 `[`／`]` 分开；`Shift+[`／`Shift+]` 输入的花括号也不属于这里的方括号功能。

#### 功能命令与冰雪一拼的并击

| 功能 | 常规串击方案 | 冰雪清韵 | 冰雪一拼 |
| --- | --- | --- | --- |
| 本机／各设备／设备合计输入统计 | `otj`／`otjf`／`otjh` | 双反引号＋`tj`／`tjf`／`tjh` | `jkl`／`uio`／`m,.` 并击，分别生成 `itj`／`itjf`／`itjh` |
| 日期／时间／日期时间 | `orq`／`osj`／`ors` | 双反引号＋`rq`／`sj`／`rs` | 不提供这些翻译器入口 |
| 数字转中文／计算器 | 如 `o123`／`o1+2` | 如双反引号＋`123`／`1+2` | 不提供这些翻译器入口 |
| 按 Unicode 码点输入 | 如 `o4e2d` 输入「中」；三套 21×26 不加载此翻译器 | 如双反引号＋`4e2d` | 不提供 Unicode 输入 |
| 切换缓冲 | `Ctrl+B`，支持的方案也可选 `o` 菜单项 | `Ctrl+B` | `Ctrl+B` 或 `jio` 并击 |

<a id="research-evidence"></a>

### 研究报告与审计资料

现行模型比较、分批实测和历史报告分别列出。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)、声笔小鹤与小鹤音形仅作为外部对照。

- [布局研究与当前采用对照](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts)：布局的冻结配置、搜索证据与本仓库实装入口；[同列研究复现说明](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/research-history/samecol-2026-12-integration.md)说明历史 CKT v5.2／v5.1 搜索与后续 v7 发布的边界。
- [当前七布局／十生产双拼方案比较](reports/shenyun-comparison.md#current-layout-233f2bcf01d9)：生产辅序、五辅语义、CKT v5.2 与 CKT 6.1 v7、逐轨耗时与键位负载；[原始 JSON](reports/shenyun-comparison.json)、[v7 冻结原始统计](scripts/data/current-ckt61-v7.json)。
- [十四套冰雪方案 5500 字实测总榜](reports/5500字_生产方案键频总榜.md)汇总各批次按键统计及两类键频图。
- [十二方案 5500 字真实按键复测（f6a1958）](reports/5500字_当前生产方案复测.md)：5500 汉字与 392 标点，包含按均键升序排列的完整统计表、真实边界与独立回放验证、查询器提速对照；[原始 JSON](reports/5500字_当前生产方案复测.json)、[来源证据](reports/5500字_当前生产方案复测_来源与提速证据.json)、[确认续按采用证据](reports/5500字_当前生产方案复测_确认续按采用证据.json)。
- [历史 5500 字热力图与场景回放](reports/十一场景_5500字_当前十二方案对比评测.md)：保留旧布局和旧评测口径的图表；[历史键频 JSON](reports/5500字_当前十二方案最优切分实测结果.json)、[逐场景回放](reports/十一场景_5500字_当前十二方案逐键对齐回放/)。
- [历史十二方案 5000 字评测](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)：十篇文稿的最优切分、字词比例与选重；[原始 JSON](reports/5000字_当前十二方案最优切分实测结果.json)。
- [经典键道、三拼上游迁移审计](reports/经典键道三拼上游迁移审计.md)：仍在发布的两套经典布局如何接入当前功能与候选合同。

### 关于词库的说明

[冰雪拼音](https://input.tansongchen.com)词库收词范围与[雾凇拼音](https://github.com/iDvel/rime-ice)相同。其特点为：

1. 大词库：与[雾凇拼音](https://github.com/iDvel/rime-ice)共享 180 万词库
2. 持续更新：上游[雾凇拼音](https://github.com/iDvel/rime-ice)更新后，本仓库也会随之更新
3. 单字读音遵循《通用规范汉字字典》规范
4. 词语读音尽可能使用单字已有的读音，便于自动造词。这意味着
    - 以上游本调为基础，不自动给所有词添加弱化轻声；本仓库另按[常用词轻声兼读名单](scripts/data/neutral-word-readings.tsv)补充「包子」等明确读法，保留原本调词条及其权重
    - 不考虑连读变调，如「一个」为 `yī gè`，不为 `yí gè`
    - 部分专有名词中的专用音允许例外，例如「冒顿」可以是 `mò dú`

---

<a id="english"></a>
## English

Recipe: ℞ **snow-pinyin**

This fork focuses on developing and evaluating the ten additional schemes, maintains compatibility and upgrades for the five bundled main schemes, and feeds applicable fixes and improvements back to the main schemes. See the [scheme entries and relationship table](#输入方案).

Layout searches, frozen configurations and candidate frontiers are indexed in [the benchmark repository's current research](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#current-research). Its [adoption table](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts) maps seven layouts to ten derived schemes. This repository documents their implementations, [current model comparison](#current-benchmark), and [input benchmarks](#research-evidence). Check the search contract, production auxiliary policy and scoring version separately.

Green maps show 2,149 main-code and punctuation keystrokes. Purple maps count all keystrokes for 5,500 characters and 392 punctuation marks, including auxiliaries, spaces, Shift and selections. The revision links identify the measured batches. See [reverse lookup](#反查入口) and [letter and number codes](#英数编码补充).

The [5,500-character results](reports/5500字_生产方案键频总榜.md) list keystrokes per character and heatmaps for 14 Snow schemes. 冰雪竹道, 冰雪竹拼, 冰雪柳道, 冰雪蝉道 and 冰雪莲道 use [batch `6c43d611`](reports/readme-5500-supplement.json). The other nine retain their `f6a1958` results.

The `f6a1958` [5,500-character benchmark](reports/5500字_当前生产方案复测.md) compares eight double-pinyin schemes, Snow Four-Code, Snow Qingyun, and two external baselines. See the [benchmark notes](docs/benchmark-5500-refresh.md) for shortcut handling, cache reuse, and validation of optimizations.

[Snow Pinyin](https://input.tansongchen.com) is a family of Mandarin-based Chinese input methods. It combines phonetic information, discrete optimization, top-up coding, and adaptive learning for natural, efficient, and personalized input. The five main schemes are [Snow Four-Code](https://input.tansongchen.com/snow4/), [Snow Three-Code](https://input.tansongchen.com/snow3/), [Snow One-Code](https://input.tansongchen.com/snow1/), [Snow KeyTao](https://input.tansongchen.com/snow-jiandao/), and [Snow Qingyun](https://input.tansongchen.com/snow-qingyun/). The ten additional schemes are [冰雪兰拼 and 冰雪兰道](docs/landao.md), [冰雪鹤拼 and 冰雪鹤道](docs/hedao.md), [冰雪莲道](docs/liandao.md), [冰雪鹮道](docs/huandao.md), [冰雪竹道 and 冰雪竹拼](docs/zhu.md), [冰雪柳道](docs/liudao.md), and [冰雪蝉道](docs/chandao.md).

Download `snow-pinyin-full.zip` to install all fifteen schemes. The main ZIP contains five schemes; the extra ZIP requires the main package from the same release and must be extracted into the same Rime user directory. Mobile skins are installed separately, and HarmonyOS Beyond uses the dedicated `snow-pinyin-chaoyue.zip`; see [package details](docs/release.md).

> [!TIP]
> **On desktop, remember `Ctrl+F`: open the current scheme’s shortcut sheet whenever needed.**
>
> In Chinese mode on Windows, macOS and Linux, `Ctrl+F` toggles the grouped [shortcut sheet](docs/desktop-shortcuts.md), including during composition. All fifteen schemes support it. macOS uses Control (⌃). Uppercase connector and abbreviation tables appear below the bottom legends of the `e` / `v` [keymap](docs/keymaps.md). See the [shortcut reference](#快捷键) for individual operations and [package details](docs/release.md) for installation.

### FINAL_M2_D2_CGX 21×26 double pinyin

冰雪鹤道 ([`snow_hedao`](snow_hedao.schema.yaml)) and 冰雪鹤拼 ([`snow_hepin`](snow_hepin.schema.yaml)) now share the [FINAL_M2_D2_CGX 21×26 layout](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json), identified in this repository as `FINAL_M2_D2_CGX`. It has no [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) syllable collisions, M-R2 `40`, and all/written/traditional-initial/final disorder A/I/D/V `7/4/2/2`. Under the native 21×26 four-code-top contract, cross-length candidate pool, and `soft-page-fill-v2`, its scheme-specific robust score is CKT v5.1 `9.10183758460684`, CKT v5.2 `9.105623130577985`, and CKT 6.1 v7 `8.81458596404546`.

The five auxiliary semantics remain bend/horizontal/left-falling/vertical/dot→`AEUIO` and tones 1/2/3/4/neutral→`IEUAO`, yielding `42310` in shape-meaning order. 冰雪鹤道 uses shape order `12/12/24` and 冰雪鹤拼 uses tone order `21/12/21` for two-/three-/four-character words.

**Initial–final mapping**

![FINAL_M2_D2_CGX 21×26 initial/final keyboard map](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**Pure-double-pinyin key-frequency map over the daily eight-scenario corpus (punctuation included)**

![FINAL_M2_D2_CGX 21×26 pure-double-pinyin key-frequency map](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

The map is exported directly from the current layout through the benchmark page's built-in `r9MacroHeat`. It uses the 2,149-keystroke daily eight-scenario corpus and includes only double-pinyin keys and corpus punctuation, excluding auxiliaries, spaces, and candidate selection.

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪鹤道** · 9400 keys, Space 351, Shift 266, selections 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤道 · 5500](docs/benchmark-production-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼** · 9501 keys, Space 377, Shift 278, selections 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤拼 · 5500](docs/benchmark-production-rc26-tone-5500-keyboard-heat.svg)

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

- All 399 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) syllables have unique double-pinyin codes. The static 21×26 domain has 147 vacant codes; under the current system-dictionary occupancy rule, 141 `AU` codes are vacant at runtime, comprising 131 `AA` and 10 `AB` codes.
- A single-character main code is `AU`. Further initials enter word routes such as `AUA/AAA`, and auxiliaries are appended only at the applicable stage; the scheme-specific two-/three-/four-character orders are `12/12/24` and `21/12/21` above.
- 冰雪鹤道 maps shape auxiliaries as `A/E/U/I/O = bend/horizontal/left-falling/vertical/dot`; 冰雪鹤拼 maps tone auxiliaries as `I/E/U/A/O = 1/2/3/4/neutral`. Vacant-code fallback queries system dictionaries only and is unaffected by personal frequency.

#### Letter and number entry

Both 21×26 schemes share one letter-entry map. The 21 consonant letters normally use their own key plus `n`; `D/X/Y` instead use `db/xk/yj`. The five vowels use the `x` carrier. These entries reuse occupied Han-character buckets and consume no vacant codes: the existing Han candidate stays first, with uppercase and lowercase in positions 2 and 3. The preserved first candidate below comes from the current fixed tables. Native first candidate denotes the ∅ placeholder, filled by the native candidate rather than a fixed character from a historical frequency snapshot. Letter mappings and historical bucket audits are in the [letter-bucket configuration](config/shenyun-21x26-letter-buckets.json).

| Letter | Input | Preserved first | Letter | Input | Preserved first |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | Native first candidate |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | Native first candidate | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | Native first candidate |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 样 |
| K | `kn` | 抗 | X | `xk` | 戳 |
| L | `ln` | 浪 | Y | `yj` | Native first candidate |
| M | `mn` | 忙 | Z | `zn` | 脏 |

All three 21×26 schemes enable fixed numeral aliases from 0 through 10. They reuse the corresponding Han numeral’s shortest fixed code, or its main code plus the first shape or tone auxiliary when no fixed code of at most three keys exists. Existing Han first choices and letter positions 2 and 3 stay in place; digits follow them. No vacant initial-pair bucket is consumed.

| Number | 冰雪鹤道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `lee` | `lee` | `li` |
| 一／1 | `wi` | `wi` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `so` | `so` | `cm` |
| 四／4 | `sii` | `sia` | `cfi` |
| 五／5 | `yue` | `yuu` | `wye` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qve` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jqu` | `jqu` | `jtu` |
| 十／10 | `viu` | `vie` | `sru` |

Neither the letters nor the numbers consume the `21×5×21=2205` `ABA` states; the existing `AAB` and `AAAB` routes are also preserved.

All three 21×26 schemes share the [SBS mixed entry](docs/sbs.md): two-character words can be selected after the first full syllable and the second initial; three-character words use first initial, second-character auxiliary, third initial, with auxiliary order `2123`. A fourth initial switches to four-character words with order `214`. These candidates compete with two-character words at the same input, up to six keys. Repeated character positions take the next shape auxiliary, or the first stroke after the tone in 冰雪鹤拼. Standard routes retain their own auxiliary orders.

### 10aaf1dda23f 21×21 double pinyin

冰雪兰道 (`snow_landao`) and 冰雪兰拼 (`snow_lanpin`) now share the [10aaf1dda23f 21×21 layout](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json), identified as `10aaf1dda23f`. It shares the WSX4 initial base with 冰雪莲道, with M-R2 `41` and all/written/traditional-initial/final disorder A/I/D/V `5/2/2/5`; its traditional native 21×21 routing with scheme-specific robust auxiliary orders scores CKT v5.1 `9.578674234023433`, CKT v5.2 `9.579657693775648`, and CKT 6.1 v7 `9.48758658795866`.

The five auxiliary semantics remain bend/horizontal/left-falling/vertical/dot→`AVUIO` and tones 1/2/3/4/neutral→`IVUAO`, again yielding `42310`. 冰雪兰道 uses shape order `12/231/23`, while 冰雪兰拼 uses tone order `12/213/21`; three-character words retain the complete three-auxiliary route.

**Initial–final mapping**

![10aaf1dda23f 21×21 initial/final keyboard map](docs/shenyun-10aaf1dda23f-keyboard.svg)

**Pure-double-pinyin key-frequency map over the daily eight-scenario corpus (punctuation included)**

![10aaf1dda23f 21×21 pure-double-pinyin key-frequency map](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

The map is exported directly from the current layout through the benchmark page's built-in `r9MacroHeat`. It uses the 2,149-keystroke daily eight-scenario corpus and includes only double-pinyin keys and corpus punctuation, excluding auxiliaries, spaces, and candidate selection.

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪兰道** · 9334 keys, Space 271, Shift 304, selections 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰道 · 5500](docs/benchmark-production-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼** · 9437 keys, Space 343, Shift 329, selections 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰拼 · 5500](docs/benchmark-production-oc21-tone-5500-keyboard-heat.svg)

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

- [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) forms 355 unique codes and 43 collision buckets (including the 3-way `CL` bucket). The static domain has 86 vacant codes; the current system-dictionary occupancy rule leaves 83 runtime-vacant `AA` codes, including reserved `qz` and `zq`.
- 冰雪兰道 maps shape auxiliaries as `A/V/U/I/O = bend/horizontal/left-falling/vertical/dot`; 冰雪兰拼 maps tone auxiliaries as `I/V/U/A/O = 1/2/3/4/neutral`. The ü series after `j/q/x` is normalized to `v/van/ve/vn`.
- Both schemes use 105 single-character initial+auxiliary shortcuts and jointly deduplicated `SS/SSB/SBB` two-character shortcuts with zero overlap across shortcut routes (vacant slots are left empty rather than force-filled). Uppercase final completion, dynamic vacant buckets, and multi-character auxiliary routes follow the current rules in each schema.

#### Letter and number entry

冰雪兰道 and 冰雪兰拼 share the same letter base codes. The 21 consonants use their own key plus `c`; the five vowels use `A=xw, I=xl, O=xd, U=xh, V=xg`. 冰雪兰道 uses each base code directly, keeping the original Han candidate first and uppercase/lowercase in positions 2/3. 冰雪兰拼 appends neutral-tone key `o`, with uppercase/lowercase in positions 1/2. The fixed order remains intact even when a letter code overlaps a real syllable.

Numbers share the codes of their corresponding Han numerals. When Han candidates exist, the digit follows them instead of consuming a separate vacant code.

| Number | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `yf` | `yf` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `wh` | `wh` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### Tone-in-main double pinyin: 冰雪莲道 and 冰雪鹮道

冰雪莲道 inherits 冰雪兰道's routing, 630 shortcuts and uppercase final completion; 冰雪鹮道 inherits 冰雪鹤道's four-code-top routing, three-key abbreviations and candidate behavior. Both encode tone in key 2 and append only KeyTao shape auxiliaries. Tones 2/3 share a region, as do 1/neutral. Single characters allow up to four auxiliaries and standard one-to-four-character codes stop at six. Vacant initial pairs take two auxiliaries per character in the reverse of the standard two-character order.

| Property | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | [`snow_huandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_huandao.schema.yaml) | [`snow_liandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_liandao.schema.yaml) |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| Host capacity | 21×26 | 21×21 |
| Tone position | Inside key 2; no independent tone auxiliary | Inside key 2; no independent tone auxiliary |
| Shape order (2/3/4 characters) | `21/12/42` | `21/231/41` |
| Shape keys (bend/horizontal/left-falling/vertical/dot) | `AEUIO` | `AVUIO` |
| Research syllables / occupied / vacant | 1407 / 515 / 31 | 1407 / 429 / 12 |
| Runtime vacant initial pairs | 29 | 12 |
| M-T1 lower / guard | 15 / 19[T](#en-benchmark-toned) | 15 / 20[T](#en-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.080426 |
| CKT v5.2 | 8.637805[V](#en-benchmark-v52) | 9.247780[V](#en-benchmark-v52) |
| Keyboard map | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR · WSX4-LOCAL-2debfa940067

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**Continuous double-pinyin key frequencies (daily corpus, punctuation included)**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

The same frozen 2,149-keystroke daily corpus is used. Tone is embedded in the two-key main code; no independent tone key is counted. Shape auxiliaries, spaces and candidate selection are excluded.

<!-- benchmark-heatmaps:liandao -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪莲道** · 9313 keys, Space 283, Shift 320, selections 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪莲道 · 5500](docs/benchmark-production-liandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

Initial/carrier mapping, examples, occupied letter buckets, shortcut collisions and runtime vacancy rules: [冰雪莲道](docs/liandao.md). Research inventory vacancies and runtime initial-pair vacancies use different dictionaries and scopes. The configuration is the generation source.

| Final group | Tone 4 | Tone 2/3 | Tone 1/5 |
| --- | --- | --- | --- |
| a / ia / ua / er / ong / iong / v | `W` | `S` | `X` |
| ai / uai / ang / iang / uang | `Y` | `H` | `N` |
| an / ian / uan / van | `R` | `F` | `N` |
| ao / iao / eng / ueng | `E` | `D` | `C` |
| e / ie / ve / ei / uei / in / vn | `Q` | `L` | `Z` |
| uen / en / ing / o / io / uo / ou / iou | `P` | `K` | `M` |
| i | `T` | `G` | `B` |
| u | `W` | `J` | `B` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**Continuous double-pinyin key frequencies (daily corpus, punctuation included)**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

The same frozen 2,149-keystroke daily corpus is used. Tone is embedded in the two-key main code; no independent tone key is counted. Shape auxiliaries, spaces and candidate selection are excluded.

<!-- benchmark-heatmaps:huandao -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪鹮道** · 9321 keys, Space 311, Shift 300, selections 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹮道 · 5500](docs/benchmark-production-huandao-5500-keyboard-heat.svg)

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

### Extended double-pinyin layouts

#### [冰雪竹道／冰雪竹拼](docs/zhu.md) · 23×23

![冰雪竹道／冰雪竹拼 · 2149](docs/zhu-keyboard-heat.svg)

The daily corpus has 2,149 keystrokes including punctuation, excluding auxiliaries, spaces and candidate selection.

<!-- benchmark-heatmaps:zhu -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪竹道** · 9400 keys, Space 448, Shift 307, selections 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹道 · 5500](docs/benchmark-production-zhudao-5500-keyboard-heat.svg)

**冰雪竹拼** · 9488 keys, Space 456, Shift 327, selections 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹拼 · 5500](docs/benchmark-production-zhupin-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[Letter and number codes](#英数编码补充)

#### [冰雪柳道](docs/liudao.md) · 23×23

![冰雪柳道 · 2149](docs/liudao-keyboard-heat.svg)

The daily corpus has 2,149 keystrokes including punctuation, excluding auxiliaries, spaces and candidate selection.

<!-- benchmark-heatmaps:liudao -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪柳道** · 9417 keys, Space 448, Shift 337, selections 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪柳道 · 5500](docs/benchmark-production-liudao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[Letter and number codes](#英数编码补充)

#### [冰雪蝉道](docs/chandao.md) · 23×30

![冰雪蝉道 · 2149](docs/chandao-keyboard-heat.svg)

The daily corpus has 2,149 keystrokes including punctuation, excluding auxiliaries, spaces and candidate selection.

<!-- benchmark-heatmaps:chandao -->

**All keystrokes over 11 scenarios (5,500 characters)**

**冰雪蝉道** · 9476 keys, Space 519, Shift 378, selections 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪蝉道 · 5500](docs/benchmark-production-chandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[Letter and number codes](#英数编码补充)

### Fixed candidates, vacant buckets, and staged abbreviations

- Each current 冰雪鹤道/冰雪鹤拼 fixed table contains 21 one-key abbreviations, 390 two-key characters, 128/128 two-key word abbreviations, and 26 letter entries. Word abbreviations use only codes that do not collide with single-character syllables; neither scheme has a 630 section.
- 冰雪鹤道 additionally fixes 141 characters at three keys, and 冰雪鹮道 fixes 128. Each uses the two-key main code plus the first shape auxiliary, without repeating shorter fixed characters. Selection applies the general-use character filter and a current-reading weight threshold, then limited preference scoring; 四拼 short codes only break ties; see the [selection policy](docs/fixed-candidates.md).
- 冰雪兰道 and 冰雪兰拼 currently hold 453/448 two-key characters, 83 two-key word abbreviations, and 415/408 `SSB` word abbreviations; each 630 section comprises 105 single-character shortcuts and 525/525 `SBB` word shortcuts, with strictly disjoint shortcut sets across all routes.
- In 冰雪兰道, 冰雪兰拼, and their classic counterparts, uppercase letters complete finals only in three-or-more-character jianpin: the first three characters may use `A[U]A[U]A[U]`, later characters use initials only, and uppercase reverts to a following initial after four lowercase initials.

### Current double-pinyin layouts versus KeyTao [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) and Shoudao [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)

This table uses frozen data for the seven current production layouts (ten schemes), with KeyTao [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) and Shoudao [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) as external controls.

♫ for toned layouts, ★ for untoned layouts, 🔷 across groups, 🥇 overall. Only gold includes [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段). Vacancies and distribution-only rows receive no awards. See the legend and individual metric notes below.

| Metric | 冰雪蝉道 T2330-COL10-M11-D1-RP75 23×30[T](#en-benchmark-toned) | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26[T](#en-benchmark-toned) | 冰雪柳道 T2323-WSX5P-G9-M14-D1 23×23[T](#en-benchmark-toned) | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21[T](#en-benchmark-toned) | 冰雪鹤系 FINAL_M2_D2_CGX 21×26 | 冰雪竹系 cde16cd0e256 23×23 | 冰雪兰系 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) | Better |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Memory ledger M-R2 / M-T1 [1](#en-benchmark-metric-M-R2) | **11 / 14 (M-T1)** ♫♫ 🔷 🥇 | 15 / 19 (M-T1) | **14 / 19 (M-T1)** ♫ 🔹 | 15 / 20 (M-T1) | **40** ★★ | **40** ★★ | 41 | 44 | 51 | Lower is better. Compare M-T1 lower bounds first within the group and upper bounds first across groups |
| All/written/traditional-initial/final disorder A/I/D/V [2](#en-benchmark-metric-initialDisorderAIDV) | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **7 / 4 / 2 / 2** ★★ 🔷 | 4 / 1 / 1 / 5 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A/I diagnostic; ranking remains lower D+V |
| Flying-key components (initials/zero-initial groups/finals) [3](#en-benchmark-metric-flyingKeyComponents) | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | Lower |
| [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) logic audit [4](#en-benchmark-metric-logicAuditFA1) | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | **98.298315** ★ | 97.708694 | 99.763391 | Higher |
| [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) logic uniformity [5](#en-benchmark-metric-logicUniformityLUv1r) | **75.544722** ♫ | 75.121291 | **76.344937** ♫♫ | 73.540672 | **83.486154** ★★ 🔷 🥇 | **81.361224** ★ 🔹 | 79.385336 | 78.897555 | 83.107434 | Higher |
| Occupied codes / syllable ratio U/N (399 / 1407 inventory) [6](#en-benchmark-metric-common399UniqueCodes) | **626 / 44.492%** ♫♫ | **515 / 36.603%** ♫ | 498 / 35.394% | 429 / 30.490% | **399 / 100.000%** ★★ 🔷 🥇 | **388 / 97.243%** ★ 🔹 | 355 / 88.972% | 372 / 93.233% | 399 / 100.000% 🥇 | Higher rate |
| Syllable collision buckets / share (399 / 1407 inventory) [7](#en-benchmark-metric-common399CollisionBuckets) | **448 / 71.565%** ♫♫ | **402 / 78.058%** ♫ | 407 / 81.727% | 371 / 86.480% | **0 / 0.000%** ★★ 🔷 🥇 | **11 / 2.835%** ★ 🔹 | 43 / 12.113% | 27 / 7.258% | 0 / 0.000% 🥇 | Lower share of occupied buckets |
| Affected syllables/rate (399 / 1407 inventory) [8](#en-benchmark-metric-common399AffectedSyllables) | **1229 / 87.349%** ♫♫ | **1294 / 91.969%** ♫ | 1316 / 93.532% | 1349 / 95.878% | **0 / 0.000%** ★★ 🔷 🥇 | **22 / 5.514%** ★ 🔹 | 87 / 21.805% | 54 / 13.534% | 0 / 0.000% 🥇 | Lower rate |
| Frequency-weighted S2 miss [9](#en-benchmark-metric-s2FrequencyWeightedMiss) | **13.777%** ♫♫ | **15.943%** ♫ | 16.976% | 18.026% | **0.000%** ★★ 🔷 🥇 | **0.362%** ★ 🔹 | 2.068% | 0.929% | 0.000% 🥇 | Lower |
| S2 completion mean code length [10](#en-benchmark-metric-s2CompletionMeanKeys) | **2.843299** ♫♫ | 2.998938 | **2.980691** ♫ | 3.041932 | **2.000000** ★★ 🔷 🥇 | **2.028631** ★ 🔹 | 2.097424 | 2.072546 | 2.000000 🥇 | Lower |
| S2 completion center time (ms) [11](#en-benchmark-metric-s2CompletionCenterMs) | **181.361** ♫♫ | 203.165 | **201.462** ♫ | 210.609 | **69.451** ★★ 🔷 🥇 | **75.149** ★ 🔹 | 89.817 | 90.257 | 79.890 | Lower |
| S2 different-key same-finger rate [12](#en-benchmark-metric-s2DifferentKeySameFingerRate) | **5.658%** ♫♫ | 7.255% | **6.395%** ♫ | 7.137% | **4.642%** ★ 🔹 | **4.519%** ★★ 🔷 🥇 | 5.989% | 11.638% | 11.343% | Lower |
| [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) completion [13](#en-benchmark-metric-cktV3) | **8.468571** ♫♫ 🔷 🥇 | **8.577115** ♫ 🔹 | 8.800965 | 8.982341 | **9.589625** ★ | **9.468346** ★★ | 9.685188 | 10.000000 | 9.461105 | Lower |
| [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) completion [14](#en-benchmark-metric-cktV4) | **8.516321** ♫♫ 🔷 🥇 | **8.683308** ♫ 🔹 | 9.069325 | 9.290216 | **9.080591** ★★ | **9.341877** ★ | 9.576771 | 10.000000 | 9.184607 | Lower |
| CKT v5 completion [15](#en-benchmark-metric-cktV5) | **8.463503** ♫♫ 🔷 🥇 | **8.616889** ♫ 🔹 | 9.039978 | 9.253774 | **9.092312** ★★ | **9.344542** ★ | 9.578674 | 10.000000 | 9.195422 | Lower |
| CKT v5.1 completion [16](#en-benchmark-metric-cktV51) | **8.472316** ♫♫ 🔷 🥇 | **8.625747** ♫ 🔹 | 9.035702 | 9.244934 | **9.101838** ★★ | **9.344542** ★ | 9.578674 | 9.999357 | 9.202834 | Lower |
| [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent [17](#en-benchmark-metric-ensembleV3) | **10.877883** ♫ | **10.836324** ♫♫ | 11.033457 | 11.014355 | **10.621373** ★★ 🔷 | 10.789869 | —[?](#en-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | Lower |
| [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent [18](#en-benchmark-metric-ensembleV4) | **10.925206** ♫ | **10.882708** ♫♫ | 11.092488 | 11.072641 | **10.684496** ★★ 🔷 | 10.856836 | —[?](#en-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | Lower |
| [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent [19](#en-benchmark-metric-ensembleV5) | **10.070954** ♫ 🔹 | **10.034586** ♫♫ 🔷 🥇 | 10.352718 | 10.376587 | **10.315249** ★★ | **10.540694** ★ | 11.108142 | 11.478960 | 11.091225 | Lower |
| [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) [20](#en-benchmark-metric-ensembleV6CW150) | **8.479664** ♫ 🔹 | **8.358413** ♫♫ 🔷 🥇 | 8.674438 | 8.703085 | **9.368877** ★★ | **9.546709** ★ | 9.830891 | 10.000000 | 9.589632 | Lower |
| Eight-track aggregate selection rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) [21](#en-benchmark-metric-aggregateSelectionRate) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | **0.609%** ★★ 🔷 | **1.157%** ★ 🔹 | 1.230% | 1.532% | 0.572% 🥇 | Lower |
| Eight-track first-auxiliary rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) [22](#en-benchmark-metric-aggregateFirstAuxRate) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | **20.616%** ★★ 🔷 | **23.481%** ★ 🔹 | 24.796% | 26.413% | 19.746% 🥇 | Lower |
| Eight-track second-auxiliary rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)) [23](#en-benchmark-metric-aggregateSecondAuxRate) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | **4.387%** ★★ 🔷 | **5.893%** ★ 🔹 | 6.310% | 7.201% | 4.158% 🥇 | Lower |
| Daily left/right load and left share [24](#en-benchmark-metric-dailyLeftRightLoad) | **1097:1052 / 51.047%** ♫♫ 🔷 🥇 | **1099:1050 / 51.140%** ♫ 🔹 | 1194:955 / 55.561% | 1255:894 / 58.399% | **997:1152 / 46.394%** ★ | 1170:979 / 54.444% | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ | 1004:1145 / 46.719% | Closer to 50% |
| Daily same-hand rate [25](#en-benchmark-metric-dailySameHandRate) | **46.440%** ♫ | **46.347%** ♫♫ | 50.163% | 50.163% | **39.739%** ★★ 🔷 🥇 | 47.743% | 47.929% | **45.882%** ★ 🔹 | 45.416% | Lower; not a standalone speed claim |
| Daily mean effective distance [26](#en-benchmark-metric-dailyMeanEffectiveDistance) | **0.712307** ♫♫ | **0.725059** ♫ | 0.802886 | 0.811285 | 0.685068 | **0.680112** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | Lower |
| 20-contract QAZ left-pinky peak [27](#en-benchmark-metric-leftPinkyQAZPeak20Contracts) | **11.380%** ♫♫ 🔷 🥇 | **12.539%** ♫ 🔹 | 16.156% | 16.131% | 17.637% | **16.786%** ★★ | **16.786%** ★★ | 17.160% | 16.661% | Lower |
| 20-contract P-area right-pinky peak [28](#en-benchmark-metric-rightPinkyPeak20Contracts) | 7.273% | **3.355%** ♫♫ | 7.683% | **4.146%** ♫ | **3.150%** ★ 🔹 | 9.690% | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | Lower |
| 20-contract maximum single-finger peak [29](#en-benchmark-metric-maxFingerPeak20Contracts) | **24.301%** ♫♫ 🔷 🥇 | 28.218% | **24.933%** ♫ 🔹 | 25.504% | 35.359% | **26.136%** ★★ | **28.705%** ★ | 29.531% | 29.271% | Lower |
| Daily pure-double-pinyin moving-hand score (punctuation included) [30](#en-benchmark-metric-dailyEightScenarioMovingHand) | **130.460** ♫♫ | **126.615** ♫ | 111.396 | 112.315 | **136.979** ★ 🔹 | 135.893 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | Higher |
| S2 home-zone share [31](#en-benchmark-metric-homeShareS2) | **43.767%** ♫♫ | 41.966% | **42.319%** ♫ | 40.977% | 40.342% | **52.882%** ★★ 🔷 🥇 | **51.374%** ★ 🔹 | 49.001% | 36.600% | Higher |
| 20-contract TYB index-finger peak [32](#en-benchmark-metric-indexFingerTYBPeak20Contracts) | **12.121%** ♫♫ 🔷 🥇 | **12.779%** ♫ 🔹 | 17.811% | 17.811% | **12.840%** ★★ | **13.448%** ★ | 14.902% | 14.733% | 12.358% | Lower |
| Full two-shape-auxiliary home-row floor (character / word2) [33](#en-benchmark-metric-homeFloor20Contracts) | **28.147%** ♫♫ | **27.713%** ♫ | 27.039% | 26.826% | 29.717% | **36.468%** ★★ 🔷 🥇 | **34.748%** ★ 🔹 | 30.815% | 24.243% | Higher |
| Inventory size (untoned / toned) [34](#en-benchmark-metric-legalSyllables) | 1407 | 1407 | 1407 | 1407 | 399 | 399 | 399 | 399 | 399 | Distribution only |
| Static vacancies (399 / 1407 inventory) [35](#en-benchmark-metric-staticVacancies) | 64 / 690 (9.275%) | 31 / 546 (5.678%) | 31 / 529 (5.860%) | 12 / 441 (2.721%) | 147 / 546 (26.923%) | 141 / 529 (26.654%) | 86 / 441 (19.501%) | 69 / 441 (15.646%) | 277 / 676 (40.976%) | Distribution only |
| CKT 6.1 v7 completion [36](#en-benchmark-metric-cktV61) | **8.083844** ♫♫ 🔷 🥇 | **8.321061** ♫ 🔹 | 8.858649 | 9.080426 | **8.814586** ★★ | **9.280927** ★ | 9.487587 | 10.000000 | —[?](#en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×2 [37](#en-benchmark-metric-cktV61CostDoubled) | **7.570406** ♫♫ 🔷 🥇 | **7.862209** ♫ 🔹 | 8.574709 | 8.847927 | **8.659377** ★★ | **9.244386** ★ | 9.480619 | 10.000000 | —[?](#en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×3 [38](#en-benchmark-metric-cktV61CostTripled) | **7.232724** ♫♫ 🔷 🥇 | **7.563570** ♫ 🔹 | 8.381683 | 8.689242 | **8.585231** ★★ | **9.226908** ★ | 9.481779 | 10.000000 | —[?](#en-benchmark-missing) | Lower |
| CKT 6.1 v7 cognitive costs ×5 [39](#en-benchmark-metric-cktV61CostQuintupled) | **6.800724** ♫♫ 🔷 🥇 | **7.185562** ♫ 🔹 | 8.132017 | 8.483301 | **8.518130** ★★ | **9.211382** ★ | 9.489765 | 10.000000 | —[?](#en-benchmark-missing) | Lower |
| CKT v5.2 completion [40](#en-benchmark-metric-cktV52) | **8.486449** ♫♫ 🔷 🥇 | **8.637805** ♫ 🔹 | 9.040715 | 9.247780 | **9.105623** ★★ | **9.346135** ★ | 9.579658 | 10.000000 | 9.208870 | Lower |
| CKT v5.2 cognitive costs ×2 [41](#en-benchmark-metric-cktV52CostDoubled) | **8.035743** ♫♫ 🔷 🥇 | **8.246902** ♫ 🔹 | 8.732539 | 9.003823 | **9.045474** ★★ | **9.280379** ★ | 9.556647 | 10.000000 | 9.120877 | Lower |
| CKT v5.2 cognitive costs ×3 [42](#en-benchmark-metric-cktV52CostTripled) | **7.729547** ♫♫ 🔷 🥇 | **7.983877** ♫ 🔹 | 8.510064 | 8.826406 | **9.028431** ★★ | **9.236348** ★ | 9.542242 | 10.000000 | 9.082275 | Lower |
| CKT v5.2 cognitive costs ×5 [43](#en-benchmark-metric-cktV52CostQuintupled) | **7.321479** ♫♫ 🔷 🥇 | **7.634934** ♫ 🔹 | 8.208090 | 8.584482 | **9.023525** ★★ | **9.180734** ★ | 9.525817 | 10.000000 | 9.048291 | Lower |
| v5.2 weighted motor time (ms) [44](#en-benchmark-metric-v52MotorUpperMs) | **337.633** ♫♫ 🔷 🥇 | **339.680** ♫ 🔹 | 342.880 | 345.708 | **340.210** ★★ | **341.728** ★ | 346.820 | 358.648 | 344.268 | Lower |
| v5.2 weighted cognitive time (ms) [45](#en-benchmark-metric-v52CognitiveMs) | **51.297** ♫♫ 🔷 🥇 | **55.632** ♫ 🔹 | 77.858 | 83.360 | **78.809** ★★ | **93.320** ★ | 98.764 | 107.694 | 75.256 | Lower |
| v5.2 weighted effective time (ms) [46](#en-benchmark-metric-v52EffectiveMs) | **388.930** ♫♫ 🔷 🥇 | **395.312** ♫ 🔹 | 420.738 | 429.068 | **419.019** ★★ | **435.049** ★ | 445.584 | 466.343 | 419.524 | Lower |
| v5.2 first auxiliary rate [47](#en-benchmark-metric-v52FirstAuxRate) | **14.578%** ♫♫ 🔷 🥇 | **15.788%** ♫ 🔹 | 20.411% | 21.925% | **20.616%** ★★ | **23.481%** ★ | 24.796% | 26.413% | 19.746% | Lower |
| v5.2 second auxiliary rate [48](#en-benchmark-metric-v52SecondAuxRate) | **2.131%** ♫♫ 🔷 🥇 | **2.352%** ♫ 🔹 | 4.465% | 4.742% | **4.350%** ★★ | **5.823%** ★ | 6.209% | 7.087% | 4.116% | Lower |
| v5.2 third auxiliary rate [49](#en-benchmark-metric-v52ThirdAuxRate) | **0.000%** ♫♫ 🔷 🥇 | **0.000%** ♫♫ 🔷 🥇 | 0.646% | 0.669% | **0.000%** ★★ 🔷 🥇 | **0.764%** ★ | 0.814% | 1.060% | 0.000% 🥇 | Lower |
| v5.2 terminal selection rate [50](#en-benchmark-metric-v52SelectionRate) | **0.177%** ♫♫ 🔷 🥇 | **0.184%** ♫ 🔹 | 0.195% | 0.204% | 0.589% | **0.470%** ★★ | **0.499%** ★ | 0.604% | 0.553% | Lower |
| v5.2 mean rejected candidates [51](#en-benchmark-metric-v52MeanRejectedCandidates) | **0.002199** ♫ 🔹 | **0.002133** ♫♫ 🔷 🥇 | 0.002370 | 0.002487 | 0.007462 | **0.005922** ★★ | **0.006245** ★ | 0.007673 | 0.007006 | Lower |
| v5.2 mean page actions [52](#en-benchmark-metric-v52MeanPageActions) | 0.000008 | **0.000000** ♫♫ 🔷 🥇 | **0.000006** ♫ | 0.000007 | 0.000012 | **0.000007** ★ | **0.000006** ★★ 🔹 | 0.000011 | 0.000009 | Lower |
| v5.2 mean code keys [53](#en-benchmark-metric-v52MeanKeys) | **3.746022** ♫♫ 🔷 🥇 | 3.762088 | **3.755215** ♫ 🔹 | 3.773361 | 3.836429 | **3.800681** ★★ | **3.818193** ★ | 3.845605 | 3.816075 | Lower |
| v5.2 point optimum ×1 (not production) [54](#en-benchmark-metric-v52PointOptimalDefault) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Lower |
| v5.2 point optimum ×2 (not production) [55](#en-benchmark-metric-v52PointOptimalDoubled) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Policy search not repeated[?](#en-benchmark-missing) | Lower |
| v5.2 terminal home-row share [56](#en-benchmark-metric-terminalHome) | **44.052%** ♫♫ | 41.602% | **42.598%** ♫ | 40.366% | 38.208% | **45.710%** ★★ 🔷 🥇 | 44.043% | **44.760%** ★ 🔹 | 36.394% | Higher |
| v5.2 terminal upper-row share [57](#en-benchmark-metric-terminalUpper) | 31.472% | 33.776% | 34.115% | 36.379% | 39.611% | 31.653% | 33.274% | 32.858% | 40.950% | Distribution only |
| v5.2 terminal lower-row share [58](#en-benchmark-metric-terminalLower) | 24.476% | 24.622% | 23.288% | 23.256% | 22.180% | 22.636% | 22.684% | 22.382% | 22.656% | Distribution only |
| v5.2 terminal left-pinky load [59](#en-benchmark-metric-terminalLeftPinky) | **7.072%** ♫♫ 🔷 🥇 | **8.407%** ♫ 🔹 | 8.512% | 8.583% | 10.236% | **8.472%** ★★ | **8.522%** ★ | 9.785% | 8.520% | Lower |
| v5.2 terminal right-pinky load [60](#en-benchmark-metric-terminalRightPinky) | 6.088% | **3.139%** ♫♫ | 6.747% | **3.655%** ♫ | **2.507%** ★ 🔹 | 7.869% | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | Lower |
| v5.2 terminal maximum finger load [61](#en-benchmark-metric-terminalMaxFinger) | **23.364%** ♫♫ 🔷 🥇 | 27.387% | **24.165%** ♫ 🔹 | 24.252% | 27.985% | **25.388%** ★★ | **25.631%** ★ | 26.453% | 27.032% | Lower |
| v5.2 terminal left-hand share [62](#en-benchmark-metric-terminalLeftShare) | **52.105%** ♫♫ 🔷 🥇 | **52.407%** ♫ 🔹 | 54.947% | 57.514% | **53.831%** ★ | **53.765%** ★★ | 57.412% | 57.638% | 53.750% | Closer to 50% |
| v5.2 terminal different-key same-finger rate [63](#en-benchmark-metric-terminalDifferentKeySameFinger) | **8.632%** ♫♫ 🔹 | 10.000% | **9.195%** ♫ | 9.707% | **8.956%** ★ | **8.357%** ★★ 🔷 🥇 | 9.551% | 10.536% | 10.581% | Lower |
| v5.2 terminal same-finger rate [64](#en-benchmark-metric-terminalSameFinger) | **11.933%** ♫♫ 🔷 🥇 | 13.693% | **13.087%** ♫ | 13.674% | **12.635%** ★ | **12.374%** ★★ 🔹 | 13.506% | 16.442% | 15.933% | Lower |
| v5.2 terminal same-hand rate [65](#en-benchmark-metric-terminalSameHand) | **47.382%** ♫♫ | **48.691%** ♫ | 48.809% | 48.880% | **43.210%** ★★ 🔷 🥇 | **46.592%** ★ 🔹 | 47.071% | 49.134% | 47.045% | Lower |
| v5.2 terminal hand alternation [66](#en-benchmark-metric-terminalAlternation) | **52.618%** ♫♫ | **51.309%** ♫ | 51.191% | 51.120% | **56.790%** ★★ 🔷 🥇 | **53.408%** ★ 🔹 | 52.929% | 50.866% | 52.955% | Higher |
| Toned native four-track home-row floor [67](#en-benchmark-metric-nativeHomeFloor) | 37.317% | 35.628% | **40.261%** ♫♫ 🔷 🥇 | **37.672%** ♫ 🔹 | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | Higher |
| Toned native four-track left-pinky peak [68](#en-benchmark-metric-nativeLeftPinkyPeak) | **7.774%** ♫♫ 🔷 🥇 | 10.461% | 9.394% | **9.304%** ♫ 🔹 | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | Lower |
| Toned native four-track right-pinky peak [69](#en-benchmark-metric-nativeRightPinkyPeak) | 7.076% | **3.393%** ♫♫ 🔷 🥇 | 9.212% | **4.418%** ♫ 🔹 | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | Lower |
| Toned native four-track maximum finger peak [70](#en-benchmark-metric-nativeMaxFingerPeak) | **25.829%** ♫♫ 🔷 🥇 | 27.837% | **26.012%** ♫ 🔹 | 27.836% | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | Lower |
| Toned native four-track TYB peak [71](#en-benchmark-metric-nativeTYBPeak) | 15.546% | **15.503%** ♫ 🔹 | 15.517% | **15.448%** ♫♫ 🔷 🥇 | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | N/A[?](#en-benchmark-missing) | Lower |
| Four-code five-cut mean cross-length affected rate [72](#en-benchmark-metric-fourCodeCrossAffected) | **4.256%** ♫♫ 🔷 🥇 | **4.555%** ♫ 🔹 | 5.795% | 6.510% | **5.251%** ★★ | **5.948%** ★ | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | Lower |
| Four-code five-cut mean cross-length first-choice loss [73](#en-benchmark-metric-fourCodeCrossFirstChoiceLoss) | **1.319%** ♫♫ 🔷 🥇 | **1.334%** ♫ 🔹 | 1.801% | 2.003% | **1.821%** ★★ | **1.943%** ★ | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | —[?](#en-benchmark-missing) | Lower |

♫♫/♫ mark first and second among toned layouts (up to 4 columns). ★★/★ mark first and second among untoned layouts (up to 4 columns). 🔷/🔹 mark first and second across groups (up to 8 columns). Notes, stars and diamonds exclude [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段). 🥇 marks the best valid value including [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) (up to 9 columns). Each ranking uses unrounded values. A tie for first leaves no second place. Vacancies, inventory size and upper/lower-row distributions receive no awards. Other cross-contract model scores describe task costs, not human speed. See individual notes.

The published v5.2 score for the bamboo pair is 9.344919. Using the same [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) track times across columns gives 9.346135 at default cost. All multipliers use this common reference. 冰雪蝉道 uses the published 21×26 toned track weights for v7.

CKT 6.1 v7 uses the corrected five-track model, including words of five or more characters, with frozen capacity-specific q. The classic shape/tone pair averages 10 at each cost multiplier; untoned layout columns average the two final member scores. [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) has no matching v7 data and remains —. CKT 5.2 retains its four-track, per-mode normalization; do not subtract scores across versions. See the [v7 metric note](#en-benchmark-metric-cktV61) for scoring and the layout comparison report for member scores and five-track costs.

#### Metric notes (English)

<a id="en-benchmark-metric-M-R2"></a>

**[1] Memory ledger M-R2 / M-T1**：Untoned M-R2 counts non-home mappings and extra routing rules. Toned M-T1 shows a compressed-rule lower count / conservative association upper count, not a ratio. Lower is better. Within M-T1 compare the lower count first, then the upper. Across ledgers compare the upper count with M-R2, breaking ties by the lower count. This comparison is a model estimate. Neither measures learning time.

<a id="en-benchmark-metric-initialDisorderAIDV"></a>

**[2] All/written/traditional-initial/final disorder A/I/D/V**：D counts displaced traditional single-letter initials (18); I adds W/Y and A adds A/E/O carriers. V counts displaced a/e/i/o/u categories. Extra contextual keys also count as displacement; toned V counts any legal tone displacement once. Awards use D+V only; A/I are diagnostic.

<a id="en-benchmark-metric-flyingKeyComponents"></a>

**[3] Flying-key components (initials/zero-initial groups/finals)**：Counts of initials / zero-initial groups / finals requiring context-dependent physical keys. Rank by their sum, not keystrokes or usage frequency.

<a id="en-benchmark-metric-logicAuditFA1"></a>

**[4] [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) logic audit**：Frequency-weighted dominant-key consistency over four decomposition templates; 100 is full consistency under these templates. Toned variants condition rhymes on tone. This is not learning difficulty or speed.

<a id="en-benchmark-metric-logicUniformityLUv1r"></a>

**[5] [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) logic uniformity**：Rule-consistency score: 55% factor consistency, 30% rhyme-rule support and 15% onset regularity, out of 100. Toned variants retain templates and weights with tone-conditioned rhymes. Not key-load uniformity.

<a id="en-benchmark-metric-common399UniqueCodes"></a>

**[6] Occupied codes / syllable ratio U/N (399 / 1407 inventory)**：U (formerly unique codes) counts occupied distinct two-key buckets, not collision-free syllables. Rate = U / inventory size: 399 untoned, 1407 toned. Higher rates rank better within and across groups. 515/1407 must not beat 399/399.

<a id="en-benchmark-metric-common399CollisionBuckets"></a>

**[7] Syllable collision buckets / share (399 / 1407 inventory)**：A collision bucket contains at least two syllables. Divide collision buckets by occupied buckets U. Lower shares rank better within and across groups. The two inventories represent different encoding tasks.

<a id="en-benchmark-metric-common399AffectedSyllables"></a>

**[8] Affected syllables/rate (399 / 1407 inventory)**：Total syllables in collision buckets, including each bucket's first choice, and their inventory share. Not collision excess N−U. Denominator: 399 untoned, 1407 toned. Lower shares rank better within and across groups.

<a id="en-benchmark-metric-s2FrequencyWeightedMiss"></a>

**[9] Frequency-weighted S2 miss**：S2 is the bare two-key syllable track. Miss is frozen frequency mass not ranked first in its bucket. Toned variants split each untoned syllable's weight by tone frequency. Not collision-bucket share or human error rate.

<a id="en-benchmark-metric-s2CompletionMeanKeys"></a>

**[10] S2 completion mean code length**：Mean code length after appending equal-width base-five enumeration suffixes to every syllable in a colliding bucket, including its first choice. Frequency-weighted; uses each layout's five-key enumeration, not real shape auxiliaries or a repeated tone.

<a id="en-benchmark-metric-s2CompletionCenterMs"></a>

**[11] S2 completion center time (ms)**：CKT model time for the rule-completed S2 strings, in ms; toned values use source sound.upperMs. A task-cost comparison, not observed human time per Chinese character.

<a id="en-benchmark-metric-s2DifferentKeySameFingerRate"></a>

**[12] S2 different-key same-finger rate**：Frequency-weighted share of bare syllable pairs using different keys on the same finger; excludes repeated keys. Lower is an ergonomic objective, not proof of greater speed.

<a id="en-benchmark-metric-cktV3"></a>

**[13] [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) completion**：Historical completion model with independent word-length pools, older CKT and auxiliary/selection cognition. Length weights 1:3:1:1, fourth-power normalization, [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10. Does not include v4 cross-length competition.

<a id="en-benchmark-metric-cktV4"></a>

**[14] [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) completion**：Model score with native routes, shared four-key pools, staged auxiliaries, scanning and paging. Motor plus cognitive costs are normalized per track against [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) and combined by a weighted fourth-power mean. Lower means lower modeled task cost.

<a id="en-benchmark-metric-cktV5"></a>

**[15] CKT v5 completion**：Retains the v4 completion task with v5 long-code motor/error handling. Eight shape/tone tracks untoned, four shape-only tracks toned. Models and references differ across versions; do not subtract their scores.

<a id="en-benchmark-metric-cktV51"></a>

**[16] CKT v5.1 completion**：v5.1 uses its published routes, candidate pools and layout-specific production policies. It is the v5.2 comparison baseline; auxiliary-policy gains are not isolated initial/final-layout gains.

<a id="en-benchmark-metric-ensembleV3"></a>

**[17] [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent**：Historical [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble over frozen contracts, combining public keystroke-equivalent and geometry models. Not completion [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md). Compare within this version; missing values are not zero.

<a id="en-benchmark-metric-ensembleV4"></a>

**[18] [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent**：[A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) uses its frozen contract weights, reference frontier and fourth-order generalized mean; public keystroke equivalents and geometry each contribute half. Not [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) or milliseconds.

<a id="en-benchmark-metric-ensembleV5"></a>

**[19] [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) ensemble equivalent**：[A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) scores 20 fixed encoding contracts using older CKT only, with its versioned weights, long-code guard and frozen references. Not native staged-completion CKT v5.

<a id="en-benchmark-metric-ensembleV6CW150"></a>

**[20] [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能)**：19 character/word contracts, excluding abstract S2. Each track adds 150 ms × non-first rate to CKT, then uses character/word-balanced weights and a fourth-power mean; [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10. 150 ms is a scenario parameter.

<a id="en-benchmark-metric-aggregateSelectionRate"></a>

**[21] Eight-track aggregate selection rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md))**：Frequency mass still non-first at the terminal [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) stage, aggregated over eight shape/tone and length tracks with 1:3:1:1 weights. Not v5.2 selection; toned aggregates remain missing when unpublished.

<a id="en-benchmark-metric-aggregateFirstAuxRate"></a>

**[22] Eight-track first-auxiliary rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md))**：Weighted frequency share needing the first auxiliary in the eight [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) tracks; length weights 1:3:1:1. Lower means fewer such steps, not necessarily faster total input.

<a id="en-benchmark-metric-aggregateSecondAuxRate"></a>

**[23] Eight-track second-auxiliary rate ([CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md))**：Weighted frequency share needing the second auxiliary in the eight [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) tracks; weights 1:3:1:1. Denominator is all items, not just those using a first auxiliary.

<a id="en-benchmark-metric-dailyLeftRightLoad"></a>

**[24] Daily left/right load and left share**：Same daily eight-scenario corpus, 2149 strokes: left count:right count / left share. Includes punctuation, excludes auxiliaries, space and selection. Closeness to 50% measures hand balance only.

<a id="en-benchmark-metric-dailySameHandRate"></a>

**[25] Daily same-hand rate**：Share of adjacent daily-corpus strokes assigned to the same hand. Lower means more hand alternation; repeats, rolls and distances still affect speed.

<a id="en-benchmark-metric-dailyMeanEffectiveDistance"></a>

**[26] Daily mean effective distance**：Mean effective movement distance while the moving-hand model tracks hand positions through the daily corpus. Model distance units, not centimeters or time.

<a id="en-benchmark-metric-leftPinkyQAZPeak20Contracts"></a>

**[27] 20-contract QAZ left-pinky peak**：Maximum Q/A/Z left-pinky key-group share across 20 frozen contracts. Each share uses that contract's total strokes, not characters; lower limits worst-case burden.

<a id="en-benchmark-metric-rightPinkyPeak20Contracts"></a>

**[28] 20-contract P-area right-pinky peak**：Maximum right-pinky P-area stroke share across 20 contracts, including right-side punctuation keys assigned by the model. Not just the P key count.

<a id="en-benchmark-metric-maxFingerPeak20Contracts"></a>

**[29] 20-contract maximum single-finger peak**：Maximum per-finger stroke share over all fingers and all 20 contracts. Lower reduces concentration; it does not alone establish comfort for other fingers.

<a id="en-benchmark-metric-dailyEightScenarioMovingHand"></a>

**[30] Daily pure-double-pinyin moving-hand score (punctuation included)**：Moving-hand model score for the same 2149-stroke daily corpus; higher is better by the source definition. Includes punctuation, excludes auxiliaries, space and selection. Not characters per minute.

<a id="en-benchmark-metric-homeShareS2"></a>

**[31] S2 home-zone share**：Frozen-syllable-weighted stroke share on the model's home-row key set in bare S2. Higher means more home-row use, not greater overall speed.

<a id="en-benchmark-metric-indexFingerTYBPeak20Contracts"></a>

**[32] 20-contract TYB index-finger peak**：Maximum combined T/Y/B far-reach index-key share across 20 contracts. Not the load of all index-finger keys; lower means fewer strokes on this reach group.

<a id="en-benchmark-metric-homeFloor20Contracts"></a>

**[33] Full two-shape-auxiliary home-row floor (character / word2)**：Source shape-auxiliary home-row floor: min(C4-Snow.home, WX-Snow-12.home), the lower home-row share of full-two-shape-auxiliary character and two-word contracts. Not the minimum of all 20 contracts or the v5.2 stopping-stage result.

<a id="en-benchmark-metric-legalSyllables"></a>

**[34] Inventory size (untoned / toned)**：399 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) syllables untoned, 1407 legal tone-marked syllables toned. Counts encoded objects, not key-space capacity. Descriptive only.

<a id="en-benchmark-metric-staticVacancies"></a>

**[35] Static vacancies (399 / 1407 inventory)**：Vacancies = two-key capacity − occupied buckets U. Shown as empty/capacity (empty rate): capacity is the product of initial and final key counts, e.g. 690 for 23×30 and 529 for 23×23. Empty slots may host shortcuts, but collisions can also create vacancies; no monotonic quality ranking or awards. Research inventory differs from the runtime dictionary and onset-onset vacant buckets.

<a id="en-benchmark-metric-cktV61"></a>

**[36] CKT 6.1 v7 completion**：Corrected CKT 6.1 v7 uses five tracks, including words of 5+ characters, with capacity-specific frozen q. Classic Jiandao/Sanpin mean score is 10 at each cognitive multiplier. Untoned layout columns average final shape/tone member scores. [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) is missing; do not subtract v5.2 scores.

<a id="en-benchmark-metric-cktV61CostDoubled"></a>

**[37] CKT 6.1 v7 cognitive costs ×2**：CKT 6.1 v7 at cognitive costs ×2: scale all cognitive terms for both candidate and matching reference tracks by 2; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-cktV61CostTripled"></a>

**[38] CKT 6.1 v7 cognitive costs ×3**：CKT 6.1 v7 at cognitive costs ×3: scale all cognitive terms for both candidate and matching reference tracks by 3; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-cktV61CostQuintupled"></a>

**[39] CKT 6.1 v7 cognitive costs ×5**：CKT 6.1 v7 at cognitive costs ×5: scale all cognitive terms for both candidate and matching reference tracks by 5; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-cktV52"></a>

**[40] CKT v5.2 completion**：Keeps v5.1 routing, pools and production policies; long codes use block success/error costs: Q5=Q4(ABCD)×Q2(DE), Q6=Q4(ABCD)×Q3(DEF). Fourth-power aggregation after per-track [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) normalization, [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10. Not measured speed.

<a id="en-benchmark-metric-cktV52CostDoubled"></a>

**[41] CKT v5.2 cognitive costs ×2**：CKT v5.2 at cognitive costs ×2: scale all cognitive terms for both candidate and matching reference tracks by 2; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-cktV52CostTripled"></a>

**[42] CKT v5.2 cognitive costs ×3**：CKT v5.2 at cognitive costs ×3: scale all cognitive terms for both candidate and matching reference tracks by 3; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-cktV52CostQuintupled"></a>

**[43] CKT v5.2 cognitive costs ×5**：CKT v5.2 at cognitive costs ×5: scale all cognitive terms for both candidate and matching reference tracks by 5; keep motor costs and production policies fixed, then normalize within this version. Neither score multiplication nor policy reselection.

<a id="en-benchmark-metric-v52MotorUpperMs"></a>

**[44] v5.2 weighted motor time (ms)**：v5.2 frequency-weighted motor and error-recovery model time, then averaged with 1:3:1:1 length weights. Excludes auxiliary recall, scanning and paging cognition. Not input-method response latency.

<a id="en-benchmark-metric-v52CognitiveMs"></a>

**[45] v5.2 weighted cognitive time (ms)**：Weighted auxiliary recall and candidate handling. Defaults: 300 ms per auxiliary, 600 ms non-first decision, 50 ms per rejected candidate, 300 ms per page; page size 6. Scenario assumptions, not measured human constants.

<a id="en-benchmark-metric-v52EffectiveMs"></a>

**[46] v5.2 weighted effective time (ms)**：Weighted effective time = motor + cognitive time, ms per model item. Length weights are not a per-character denominator; 60000 divided by this is not Chinese characters per minute.

<a id="en-benchmark-metric-v52FirstAuxRate"></a>

**[47] v5.2 first auxiliary rate**：Frequency mass using auxiliary 1 in v5.2, over all items rather than previous-stage residuals; length weights 1:3:1:1. Main-code completion is not an auxiliary. Zero may mean no such stage or no demand, unlike missing data.

<a id="en-benchmark-metric-v52SecondAuxRate"></a>

**[48] v5.2 second auxiliary rate**：Frequency mass using auxiliary 2 in v5.2, over all items rather than previous-stage residuals; length weights 1:3:1:1. Main-code completion is not an auxiliary. Zero may mean no such stage or no demand, unlike missing data.

<a id="en-benchmark-metric-v52ThirdAuxRate"></a>

**[49] v5.2 third auxiliary rate**：Frequency mass using auxiliary 3 in v5.2, over all items rather than previous-stage residuals; length weights 1:3:1:1. Main-code completion is not an auxiliary. Zero may mean no such stage or no demand, unlike missing data.

<a id="en-benchmark-metric-v52SelectionRate"></a>

**[50] v5.2 terminal selection rate**：Frequency mass still non-first after all available v5.2 auxiliary stages, divided by all item mass. Not bare-code miss or the v4 two-auxiliary observation.

<a id="en-benchmark-metric-v52MeanRejectedCandidates"></a>

**[51] v5.2 mean rejected candidates**：Frequency-weighted expected rejected candidates r−1 before terminal target rank r, including zero for first choices. Not conditional on selection and not the selection rate.

<a id="en-benchmark-metric-v52MeanPageActions"></a>

**[52] v5.2 mean page actions**：Expected page actions floor((r−1)/6), frequency-weighted over all items including zeros. Cannot be recovered from mean candidate rank alone.

<a id="en-benchmark-metric-v52MeanKeys"></a>

**[53] v5.2 mean code keys**：Weighted code-string length at each modeled stopping stage, including main code and used auxiliaries. Excludes full-text punctuation, Shift, spaces and selection actions; not total physical strokes per character.

<a id="en-benchmark-metric-v52PointOptimalDefault"></a>

**[54] v5.2 point optimum ×1 (not production)**：v5.2 score after a separate auxiliary-policy search at default cognitive costs. May differ from the robust production policy. An unperformed search is missing data, not a production-score substitute.

<a id="en-benchmark-metric-v52PointOptimalDoubled"></a>

**[55] v5.2 point optimum ×2 (not production)**：v5.2 score from a separate policy search at doubled cognitive costs. Unlike the ×2 row, which retains production policies. Not measured speed.

<a id="en-benchmark-metric-terminalHome"></a>

**[56] v5.2 terminal home-row share**：Home-row share of code strokes accumulated at actual v5.2 stopping stages. Higher means less off-home-row use, a local ergonomic objective only.

<a id="en-benchmark-metric-terminalUpper"></a>

**[57] v5.2 terminal upper-row share**：Upper-row share of terminal v5.2 code strokes. Describes row distribution with home/lower shares; less is not automatically better without key/finger context. No awards.

<a id="en-benchmark-metric-terminalLower"></a>

**[58] v5.2 terminal lower-row share**：Lower-row share of terminal v5.2 code strokes, descriptive only. Row share alone does not establish comfort or speed. No awards.

<a id="en-benchmark-metric-terminalLeftPinky"></a>

**[59] v5.2 terminal left-pinky load**：Left-pinky share of terminal v5.2 code strokes, including used auxiliaries. Not the worst peak across 20 fixed contracts. Lower reduces this finger's burden.

<a id="en-benchmark-metric-terminalRightPinky"></a>

**[60] v5.2 terminal right-pinky load**：Right-pinky share of terminal v5.2 code strokes. Lower targets this finger's burden, not necessarily minimum total cost.

<a id="en-benchmark-metric-terminalMaxFinger"></a>

**[61] v5.2 terminal maximum finger load**：Largest finger share in the aggregate terminal v5.2 code load. Measures concentration; not the mean of per-item maximum finger shares.

<a id="en-benchmark-metric-terminalLeftShare"></a>

**[62] v5.2 terminal left-hand share**：Left-hand share of terminal v5.2 code strokes. Rank by absolute distance from 50%, not by raw ascending or descending share.

<a id="en-benchmark-metric-terminalDifferentKeySameFinger"></a>

**[63] v5.2 terminal different-key same-finger rate**：Weighted adjacent transitions within terminal v5.2 strings using different keys on the same finger; excludes repeated keys. Lower reduces this transition type only.

<a id="en-benchmark-metric-terminalSameFinger"></a>

**[64] v5.2 terminal same-finger rate**：Terminal v5.2 same-finger transition share, including repeated keys; therefore usually above different-key same-finger share. A local ergonomic target; repeated keys are not invariably slow.

<a id="en-benchmark-metric-terminalSameHand"></a>

**[65] v5.2 terminal same-hand rate**：Same-hand transition share within terminal v5.2 strings, complementary to alternation. Lower means more hand switching, not independently greater speed.

<a id="en-benchmark-metric-terminalAlternation"></a>

**[66] v5.2 terminal hand alternation**：Terminal v5.2 hand-switching share = 1 − same-hand share. Complementary measures, not two independent advantages to add together.

<a id="en-benchmark-metric-nativeHomeFloor"></a>

**[67] Toned native four-track home-row floor**：Minimum home-row stroke share over the four native toned shape tracks (character, word2/3/4). Higher improves the worst track's home-row use. Untoned: N/A.

<a id="en-benchmark-metric-nativeLeftPinkyPeak"></a>

**[68] Toned native four-track left-pinky peak**：Maximum left-pinky stroke share over the four native toned shape tracks. Each track uses code strokes as denominator; not the 20-contract peak.

<a id="en-benchmark-metric-nativeRightPinkyPeak"></a>

**[69] Toned native four-track right-pinky peak**：Maximum right-pinky stroke share over the four native toned shape tracks. Lower reduces this finger's worst-track burden.

<a id="en-benchmark-metric-nativeMaxFingerPeak"></a>

**[70] Toned native four-track maximum finger peak**：Maximum finger stroke share across all fingers and four native toned shape tracks. Measures worst-track load concentration.

<a id="en-benchmark-metric-nativeTYBPeak"></a>

**[71] Toned native four-track TYB peak**：Maximum combined T/Y/B reach-key share across four native toned shape tracks. Not the full load of both index fingers.

<a id="en-benchmark-metric-fourCodeCrossAffected"></a>

**[72] Four-code five-cut mean cross-length affected rate**：Mean over five standard four-key cuts (Top 500/1000/2000/5000/10000 per length) of the item share in cross-length collisions. Not actual terminal selection after auxiliaries.

<a id="en-benchmark-metric-fourCodeCrossFirstChoiceLoss"></a>

**[73] Four-code five-cut mean cross-length first-choice loss**：Mean share over the same five cuts losing their within-length first choice when other lengths join the pool. Unlike affected share, a collision with unchanged first choice is not a loss.

<a id="en-benchmark-toned"></a>

**[T]** Toned main codes include tone and use shape auxiliaries only; untoned layout columns usually aggregate shape/tone members. v5–v5.2 use eight untoned or four toned tracks, with 1:3:1:1 length weights. These are contract-specific model values; cross-contract differences do not isolate layout effects. See each numbered note.

<a id="en-benchmark-missing"></a>

**[?]** A dash means unpublished/missing; N/A means no such production contract; policy search not repeated means no separate search at that cost point. None is zero or eligible for awards. One available column does not establish superiority over missing layouts. [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) v5.2 uses reference policies shape 12/213/24 and tone 12/213/23.

<a id="en-benchmark-v52"></a>

**[V]** See the [CKT v5.2 metric definition](#en-benchmark-metric-cktV52) for the scoring method. Compound report cells follow their local explanations; motor/effective time/code-key tuples receive no single award.

#### Complete benchmark reports

See the [current layout report](reports/shenyun-comparison.md#current-layout-233f2bcf01d9) for model scores and the [5,500-character results](reports/5500字_生产方案键频总榜.md) for measured keystrokes. The [five-scheme update](reports/readme-5500-supplement.json) and the [original twelve-scheme report](reports/5500字_当前生产方案复测.md) use different revisions.


### Reports and audits

Current model comparisons, measurements by batch and historical reports are listed separately. [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts), [B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段), 声笔小鹤 and 小鹤音形 serve only as external controls.

- [Layout research and adoption](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts): frozen sources and implementation links for the layouts; the [same-column reproduction guide](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/research-history/samecol-2026-12-integration.md) distinguishes historical CKT v5.2/v5.1 searches from later v7 publications.
- [Current seven-layout / ten-scheme comparison](reports/shenyun-comparison.md#current-layout-233f2bcf01d9): production policies, auxiliary semantics, CKT v5.2 and CKT 6.1 v7, track costs and key loads; [raw JSON](reports/shenyun-comparison.json), [frozen v7 statistics](scripts/data/current-ckt61-v7.json).
- [5,500-character results for 14 Snow schemes](reports/5500字_生产方案键频总榜.md) with per-batch statistics and links to both types of heatmap.
- [Twelve-scheme 5,500-character remeasurement (f6a1958)](reports/5500字_当前生产方案复测.md): 5,500 Chinese characters and 392 punctuation marks, the full table sorted by average keystrokes, physical boundaries, independent replays, and query optimization comparisons; [raw JSON](reports/5500字_当前生产方案复测.json), [source evidence](reports/5500字_当前生产方案复测_来源与提速证据.json), [confirmation reuse evidence](reports/5500字_当前生产方案复测_确认续按采用证据.json).
- [Historical 5,500-character heatmaps and scenario replays](reports/十一场景_5500字_当前十二方案对比评测.md): figures from previous layouts and evaluation contracts; [historical key counts](reports/5500字_当前十二方案最优切分实测结果.json), [scenario replays](reports/十一场景_5500字_当前十二方案逐键对齐回放/).
- [Historical twelve-scheme 5,000-character benchmark](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md): segmentation, word-length mix and selections across ten articles; [raw JSON](reports/5000字_当前十二方案最优切分实测结果.json).
- [Classic KeyTao / Three-Code upstream integration audit](reports/经典键道三拼上游迁移审计.md): current features and candidate contracts for the two supported classic layouts.

### Dictionaries

[Snow Pinyin](https://input.tansongchen.com) follows the vocabulary scope of [Rime Ice](https://github.com/iDvel/rime-ice): roughly 1.8 million shared entries, continuous upstream synchronization, standard single-character readings, and predictable word pronunciations suitable for user-defined words. This fork additionally accepts the explicitly listed [neutral-tone word variants](scripts/data/neutral-word-readings.tsv), preserving the original full-tone entries and their weights rather than deriving neutral readings for every word.

---

<a id="繁體中文"></a>
## 繁體中文

配方： ℞ **snow-pinyin**

本倉庫專注於十套番外方案的設計、實作與評測，同時維護原有五套主方案的相容與升級，也會將適用的通用修復與功能改進回饋給主方案；各方案的教程入口與衍生關係見[輸入方案](#输入方案)。

布局搜尋、凍結設定與候選前沿見[研究倉庫的目前入口](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#current-research)，七份布局與十套衍生方案的對應關係見[採用表](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts)。本倉庫記錄生產實作、[目前模型比較](#current-benchmark)及[實際按鍵評測](#research-evidence)；複核時應分別確認搜尋合同、生產輔序與評分版本。

綠色鍵頻圖統計 2149 次主碼與標點擊鍵。紫色鍵頻圖統計 5500 個漢字及 392 個標點的全部按鍵，含輔碼、空格、Shift 與選重。圖旁版本號連至實測資料，另見[反查入口](#反查入口)與[英數編碼補充](#英数编码补充)。

[5500 字實測總榜](reports/5500字_生产方案键频总榜.md)彙總十四套冰雪方案的均鍵和鍵頻圖。冰雪竹道、冰雪竹拼、冰雪柳道、冰雪蟬道和冰雪蓮道採用 [`6c43d611` 批次](reports/readme-5500-supplement.json)，其餘九套沿用 `f6a1958` 批次。

[十二方案複測（`f6a1958`）](reports/5500字_当前生产方案复测.md)包含八套雙拼、冰雪四拼、冰雪清韻及兩套外部對照；短碼適配、舊快取複用與無損提速的驗證口徑見[評測說明](docs/benchmark-5500-refresh.md)。

[冰雪拼音](https://input.tansongchen.com)是一系列以普通話拼音為基礎的中文輸入方案，結合字音資訊、離散最佳化、頂功技術與使用習慣學習，提供自然、高效且個人化的輸入體驗。五套主方案為[冰雪四拼](https://input.tansongchen.com/snow4/)、[冰雪三拼](https://input.tansongchen.com/snow3/)、[冰雪一拼](https://input.tansongchen.com/snow1/)、[冰雪鍵道](https://input.tansongchen.com/snow-jiandao/)、[冰雪清韻](https://input.tansongchen.com/snow-qingyun/)；十套番外為[冰雪蘭拼、冰雪蘭道](docs/landao.md)、[冰雪鶴拼、冰雪鶴道](docs/hedao.md)、[冰雪蓮道](docs/liandao.md)、[冰雪鹮道](docs/huandao.md)、[冰雪竹道、冰雪竹拼](docs/zhu.md)、[冰雪柳道](docs/liudao.md)與[冰雪蟬道](docs/chandao.md)。

下載 `snow-pinyin-full.zip` 可一次安裝十五套方案；主包含五套，extra 須與同輪主包合併至同一 Rime 使用者目錄，手機主題另行安裝。鴻蒙超越使用專用 `snow-pinyin-chaoyue.zip`，詳見[安裝包說明](docs/release.md)。

> [!TIP]
> **桌面端先記住 `Ctrl+F`：隨時查看目前方案的快捷鍵總表。**
>
> Windows、macOS 與 Linux 在中文模式按 `Ctrl+F`，即可查看按功能分組的[快捷鍵表](docs/desktop-shortcuts.md)；輸入過程中也能查看，再按一次隱藏。全部十五套方案支援。macOS 使用 Control（⌃）。各方案的大寫連字與結構略碼列在 `e`／`v` [鍵位圖](docs/keymaps.md)底部說明下方。各項操作見[快捷鍵說明](#快捷键)，安裝見[安裝包說明](docs/release.md)。

### FINAL_M2_D2_CGX 21×26 雙拼

冰雪鶴道（[`snow_hedao`](snow_hedao.schema.yaml)）與冰雪鹤拼（[`snow_hepin`](snow_hepin.schema.yaml)）現共用 [FINAL_M2_D2_CGX 21×26 布局](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2126-final-m2-d2-cgx.json)，倉庫標識為 `FINAL_M2_D2_CGX`。布局在 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 上無音節重碼，M-R2 `40`，全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V `7/4/2/2`；按 21×26 原生四碼封頂、跨詞長聯合候選池與 `soft-page-fill-v2` 計分，方案專屬穩健結果為 CKT v5.1 `9.10183758460684`、CKT v5.2 `9.105623130577985`、CKT 6.1 v7 `8.81458596404546`。

五輔語義保持「折橫撇豎點→`AEUIO`、一二三四輕→`IEUAO`」，按形義序觀察聲調仍為 `42310`。冰雪鶴道的二／三／四字詞形輔序為 `12/12/24`，冰雪鹤拼的調輔序為 `21/12/21`。

**聲母—韻母映射**

![FINAL_M2_D2_CGX 21×26 雙拼聲韻鍵盤圖](docs/shenyun-final-m2-d2-cgx-keyboard.svg)

**日常八場景文稿純雙拼鍵頻圖（含標點）**

![FINAL_M2_D2_CGX 21×26 雙拼純雙拼鍵頻圖](docs/shenyun-final-m2-d2-cgx-keyboard-heat.svg)

鍵頻圖由 benchmark 頁面內建的 `r9MacroHeat` 從現行布局直接匯出，使用 2149 擊鍵的日常八場景文稿，只統計純雙拼與文稿標點，不含五輔鍵、空格及選重。

<!-- benchmark-heatmaps:shenyun-final-m2-d2-cgx -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪鹤道** · 9400 鍵，Space 351、Shift 266、選重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤道 · 5500](docs/benchmark-production-rc26-shape-5500-keyboard-heat.svg)

**冰雪鹤拼** · 9501 鍵，Space 377、Shift 278、選重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹤拼 · 5500](docs/benchmark-production-rc26-tone-5500-keyboard-heat.svg)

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

- [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 的 399 個音節全部擁有唯一雙拼碼；靜態 21×26 鍵域有 147 個空碼。按目前系統詞典的實際占用口徑執行時有 141 個 `AU` 空碼，其中 131 個為 `AA`、10 個為 `AB`。
- 單字主碼為 `AU`。繼續輸入聲母可進入 `AUA/AAA` 等詞語路由，輔碼只在相應階段追加；二／三／四字詞的方案專屬輔序以上文 `12/12/24` 與 `21/12/21` 為準。
- 冰雪鶴道的形輔鍵為 `A/E/U/I/O = 折/橫/撇/豎/點`；冰雪鹤拼的調輔鍵為 `I/E/U/A/O = 一/二/三/四/輕`。空碼補字只查詢系統詞典，不受個人詞頻影響。

#### 英數入口

兩個 21×26 方案共用同一套字母入口。21 個輔音字母通常使用「字母原鍵 + `n`」，其中 `D/X/Y` 分別使用 `db/xk/yj`；五個母音字母使用 `x` 載體。入口只借用已有漢字候選的占用桶，不消耗空碼；原漢字保持首選，大寫、小寫字母固定為第 2、3 候選。下表的「保留首選」讀取目前兩份 fixed 表；「原生首選」表示 ∅ 占位，由原生候選填充，不將歷史詞頻快照中的某個字固定為目前首選。字母映射與歷史桶稽核見[字母桶設定](config/shenyun-21x26-letter-buckets.json)。

| 字母 | 輸入碼 | 保留首選 | 字母 | 輸入碼 | 保留首選 |
| --- | :---: | :---: | --- | :---: | :---: |
| A | `xe` | 踹 | N | `nn` | 原生首選 |
| B | `bn` | 帮 | O | `xi` | 吃 |
| C | `cn` | 藏 | P | `pn` | 胖 |
| D | `db` | 原生首選 | Q | `qn` | 张 |
| E | `xp` | 吹 | R | `rn` | 让 |
| F | `fn` | 放 | S | `sn` | 原生首選 |
| G | `gn` | 刚 | T | `tn` | 躺 |
| H | `hn` | 行 | U | `xg` | 床 |
| I | `xx` | 拆 | V | `vn` | 上 |
| J | `jn` | 昂 | W | `wn` | 样 |
| K | `kn` | 抗 | X | `xk` | 戳 |
| L | `ln` | 浪 | Y | `yj` | 原生首選 |
| M | `mn` | 忙 | Z | `zn` | 脏 |

三套 21×26 方案的 0～10 數字固頂別名均已啟用。優先重用對應漢字數字已有的最短固頂碼；沒有三碼以內固頂時，使用該字的主碼加第一形輔／調輔。已有漢字首選與字母第 2、3 位保持不變，數字追加在其後；不占用聲聲空桶。

| 數字 | 冰雪鶴道 | 冰雪鹤拼 | 冰雪鹮道 |
| --- | :---: | :---: | :---: |
| 零／0 | `lee` | `lee` | `li` |
| 一／1 | `wi` | `wi` | `yv` |
| 二／2 | `jce` | `jca` | `ra` |
| 三／3 | `so` | `so` | `cm` |
| 四／4 | `sii` | `sia` | `cfi` |
| 五／5 | `yue` | `yuu` | `wye` |
| 六／6 | `lqo` | `lqa` | `lg` |
| 七／7 | `fie` | `fii` | `qve` |
| 八／8 | `bau` | `bai` | `bzu` |
| 九／9 | `jqu` | `jqu` | `jtu` |
| 十／10 | `viu` | `vie` | `sru` |

字母和數字均不侵占 `ABA` 的 `21×5×21=2205` 個狀態，既有 `AAB`、`AAAB` 路由也保持不變。

三套 21×26 方案共用 [SBS 聲輔聲混合入口](docs/sbs.md)：二字詞按「聲₁韻₁聲₂」在三碼即可選詞；三字詞按「聲₁輔₂聲₃」進入，輔序統一為 `2123`；第四鍵為聲母時轉入四字詞「聲₁輔₂聲₃聲₄」，輔序統一為 `214`。新增詞語與相同輸入的二字詞混排，最多六碼；重複字位取下一形輔，冰雪鹤拼則在聲調後取首筆。標準入口繼續沿用原輔序。

### 10aaf1dda23f 21×21 雙拼

冰雪兰道（`snow_landao`）與冰雪兰拼（`snow_lanpin`）現共用 [10aaf1dda23f 21×21 布局](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/research/config/untoned-2121-wsx4-nv-qr-frontier.json)，倉庫標識為 `10aaf1dda23f`。布局沿用與冰雪蓮道同源的 WSX4 聲母底盤，指標為 M-R2 `41`、全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V `5/2/2/5`；按傳統 21×21 原生路由與方案專屬穩健輔序計分，CKT v5.1 `9.578674234023433`、CKT v5.2 `9.579657693775648`、CKT 6.1 v7 `9.48758658795866`。

五輔語義保持「折橫撇豎點→`AVUIO`、一二三四輕→`IVUAO`」，按形義序觀察聲調同為 `42310`。冰雪兰道的二／三／四字詞形輔序為 `12/231/23`，冰雪兰拼的調輔序為 `12/213/21`；三字詞保留完整三輔鍵路由。

**聲母—韻母映射**

![10aaf1dda23f 21×21 雙拼聲韻鍵盤圖](docs/shenyun-10aaf1dda23f-keyboard.svg)

**日常八場景文稿純雙拼鍵頻圖（含標點）**

![10aaf1dda23f 21×21 雙拼純雙拼鍵頻圖](docs/shenyun-10aaf1dda23f-keyboard-heat.svg)

鍵頻圖由 benchmark 頁面內建的 `r9MacroHeat` 從現行布局直接匯出，使用 2149 擊鍵的日常八場景文稿，只統計純雙拼與文稿標點，不含五輔鍵、空格及選重。

<!-- benchmark-heatmaps:shenyun-10aaf1dda23f -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪兰道** · 9334 鍵，Space 271、Shift 304、選重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰道 · 5500](docs/benchmark-production-oc21-shape-5500-keyboard-heat.svg)

**冰雪兰拼** · 9437 鍵，Space 343、Shift 329、選重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪兰拼 · 5500](docs/benchmark-production-oc21-tone-5500-keyboard-heat.svg)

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

- [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 形成 355 個唯一碼和 43 個重碼桶（含三音節桶 `CL`），靜態鍵域有 86 個空碼；按目前系統詞典的實際占用口徑執行時有 83 個 `AA` 空碼，包含保留碼 `qz`、`zq`。
- 冰雪兰道使用形輔鍵 `A/V/U/I/O = 折/橫/撇/豎/點`，冰雪兰拼使用調輔鍵 `I/V/U/A/O = 一/二/三/四/輕`；`j/q/x` 後的 ü 系按 `v/van/ve/vn` 統一編碼。
- 兩個方案均啟用 105 個聲輔單字與 `SS/SSB/SBB` 聯合唯一去重簡詞（空槽不強填，各路徑三鍵內簡碼字詞交集為空）；大寫補韻、動態空桶和多字詞輔碼按各方案檔案中的現行規則執行。

#### 英數入口

冰雪兰道與冰雪兰拼共用字母基碼：21 個輔音字母使用「字母原鍵 + `c`」，五個母音使用 `A=xw、I=xl、O=xd、U=xh、V=xg`。冰雪兰道直接使用基碼，原漢字保持首選，大寫、小寫字母為第 2、3 候選；冰雪兰拼在基碼後追加輕聲鍵 `o`，大寫、小寫字母為第 1、2 候選。即使字母碼與真實音節重合，固定候選順序也保持不變。

數字與對應漢字共用碼位；存在漢字候選時數字追加在其後，不占用額外空碼。

| 數字 | 冰雪兰道 | 冰雪兰拼 |
| --- | :---: | :---: |
| 零／0 | `lpv` | `lpv` |
| 一／1 | `yf` | `yf` |
| 二／2 | `ry` | `ry` |
| 三／3 | `sn` | `sn` |
| 四／4 | `sfi` | `sfa` |
| 五／5 | `wh` | `wh` |
| 六／6 | `lgo` | `lga` |
| 七／7 | `qfv` | `qfi` |
| 八／8 | `bsu` | `bsi` |
| 九／9 | `jgu` | `jgu` |
| 十／10 | `efu` | `efv` |

### 帶調雙拼：冰雪蓮道與冰雪鹮道

冰雪蓮道沿用冰雪兰道的主碼路由、630 與大寫補韻；冰雪鹮道沿用冰雪鶴道的四碼頂、三鍵簡拼及候選處理。兩者將聲調融入第二碼，後續只補鍵道形輔；二、三聲同區，一聲、輕聲同區，並非五聲各自完全分離。單字最多四輔，標準一至四字詞最長六碼。聲聲空桶按標準二字詞輔序的反序逐字取兩輔至六碼。

| 屬性 | 冰雪鹮道 | 冰雪莲道 |
| --- | --- | --- |
| schema_id | [`snow_huandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_huandao.schema.yaml) | [`snow_liandao`](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/main/snow_liandao.schema.yaml) |
| Layout ID | `T2126-QAZ7-M15-RP34-ER` | `T2121-WSX4-G8-M15-NV-QR` |
| 宿主鍵域 | 21×26 | 21×21 |
| 聲調位置 | 第二碼內，不追加獨立調輔 | 第二碼內，不追加獨立調輔 |
| 形輔序（二／三／四字） | `21/12/42` | `21/231/41` |
| 形義序（折橫撇豎點） | `AEUIO` | `AVUIO` |
| 研究音節／占用桶／靜態空桶 | 1407 / 515 / 31 | 1407 / 429 / 12 |
| 執行時可用聲聲空桶 | 29 | 12 |
| 記憶下限／守門 M-T1 | 15 / 19[T](#zht-benchmark-toned) | 15 / 20[T](#zht-benchmark-toned) |
| CKT 6.1 v7 | 8.321061 | 9.080426 |
| CKT v5.2 | 8.637805[V](#zht-benchmark-v52) | 9.247780[V](#zht-benchmark-v52) |
| 鍵位圖 | [SVG](lua/snow/keymaps/snow_huandao.svg) | [SVG](lua/snow/keymaps/snow_liandao.svg) |

#### 冰雪莲道 · T2121-WSX4-G8-M15-NV-QR · WSX4-LOCAL-2debfa940067

![冰雪莲道](lua/snow/keymaps/snow_liandao.svg)

**日常八場景連續雙拼鍵頻圖（含標點）**

![冰雪莲道 · 2149](docs/liandao-keyboard-heat.svg)

直接讀取 benchmark 中同一篇 2149 擊鍵日常文稿的帶調主碼鍵頻；聲調已合入第二碼，不另計調鍵。不含後置形輔、空格與選重。

<!-- benchmark-heatmaps:liandao -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪莲道** · 9313 鍵，Space 283、Shift 320、選重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪莲道 · 5500](docs/benchmark-production-liandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

聲母／零聲母、範例、字母占用桶、固頂同碼與執行時空桶規則見[冰雪莲道](docs/liandao.md)。研究音節域空碼與執行時聲聲空桶的詞典和口徑不同，不能互相替代。配置是生成來源。

| 韻母組 | 4 聲 | 2/3 聲 | 1/5 聲 |
| --- | --- | --- | --- |
| a / ia / ua / er / ong / iong / v | `W` | `S` | `X` |
| ai / uai / ang / iang / uang | `Y` | `H` | `N` |
| an / ian / uan / van | `R` | `F` | `N` |
| ao / iao / eng / ueng | `E` | `D` | `C` |
| e / ie / ve / ei / uei / in / vn | `Q` | `L` | `Z` |
| uen / en / ing / o / io / uo / ou / iou | `P` | `K` | `M` |
| i | `T` | `G` | `B` |
| u | `W` | `J` | `B` |

#### 冰雪鹮道 · T2126-QAZ7-M15-RP34-ER

![冰雪鹮道](lua/snow/keymaps/snow_huandao.svg)

**日常八場景連續雙拼鍵頻圖（含標點）**

![冰雪鹮道 · 2149](docs/huandao-keyboard-heat.svg)

直接讀取 benchmark 中同一篇 2149 擊鍵日常文稿的帶調主碼鍵頻；聲調已合入第二碼，不另計調鍵。不含後置形輔、空格與選重。

<!-- benchmark-heatmaps:huandao -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪鹮道** · 9321 鍵，Space 311、Shift 300、選重 0 · [f6a1958](reports/5500字_当前生产方案复测.json)

![冰雪鹮道 · 5500](docs/benchmark-production-huandao-5500-keyboard-heat.svg)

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

### 擴域雙拼

#### [冰雪竹道／冰雪竹拼](docs/zhu.md) · 23×23

![冰雪竹道／冰雪竹拼 · 2149](docs/zhu-keyboard-heat.svg)

日常八場景 2149 擊鍵，含標點，不含後置輔碼、空格與選重。

<!-- benchmark-heatmaps:zhu -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪竹道** · 9400 鍵，Space 448、Shift 307、選重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹道 · 5500](docs/benchmark-production-zhudao-5500-keyboard-heat.svg)

**冰雪竹拼** · 9488 鍵，Space 456、Shift 327、選重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪竹拼 · 5500](docs/benchmark-production-zhupin-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英數入口與數字表](#英数编码补充)

#### [冰雪柳道](docs/liudao.md) · 23×23

![冰雪柳道 · 2149](docs/liudao-keyboard-heat.svg)

日常八場景 2149 擊鍵，含標點，不含後置輔碼、空格與選重。

<!-- benchmark-heatmaps:liudao -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪柳道** · 9417 鍵，Space 448、Shift 337、選重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪柳道 · 5500](docs/benchmark-production-liudao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英數入口與數字表](#英数编码补充)

#### [冰雪蝉道](docs/chandao.md) · 23×30

![冰雪蝉道 · 2149](docs/chandao-keyboard-heat.svg)

日常八場景 2149 擊鍵，含標點，不含後置輔碼、空格與選重。

<!-- benchmark-heatmaps:chandao -->

**十一場景 5500 字全按鍵鍵頻圖**

**冰雪蝉道** · 9476 鍵，Space 519、Shift 378、選重 0 · [6c43d611](reports/readme-5500-supplement.json)

![冰雪蝉道 · 5500](docs/benchmark-production-chandao-5500-keyboard-heat.svg)

<!-- /benchmark-heatmaps -->

[英數入口與數字表](#英数编码补充)

### 固頂、空桶與逐級簡碼

- 冰雪鶴道、冰雪鹤拼的現行 fixed 表各含 21 個一級簡碼、390 個二碼單字、128／128 個二簡詞和 26 個字母入口；二簡詞只占不與單字音節衝突的碼位，兩個方案沒有 630 區。
- 冰雪鶴道另有 141 個三級單字固頂，冰雪鹮道另有 128 個，均為兩碼主碼加第一形輔，與短碼固定單字不重複；先篩選通用字與目前讀音權重門檻，再按有限偏好排序，四拼短碼只作同分參考，見[選字原則](docs/fixed-candidates.md)。
- 冰雪兰道、冰雪兰拼現含 453／448 個二碼單字、83 個二簡詞、415／408 個聲聲輔簡詞，630 區均含 105 個聲輔單字與 525／525 個聲輔輔簡詞；各路徑簡碼字詞完全去重、交集為空，空槽不強填。
- 冰雪兰道、冰雪兰拼及對應經典方案的大寫字母用於三字及以上簡拼補韻：前三字可寫成 `A[U]A[U]A[U]`，第四字起只取聲母；已有四個小寫聲母後，大寫字母恢復為下一字聲母。

### 現行雙拼與原鍵道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) benchmark

下表使用目前七份生產布局（十套方案）的凍結資料，並以原鍵道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 作為外部參照。

♫ 看帶調組，★ 看無調組，🔷 看跨組，🥇 看全場。只有金牌計入[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)。靜態空碼與分布項不判優。範圍、並列和指標含義見表後逐項註釋。

| 指標 | 冰雪蝉道 T2330-COL10-M11-D1-RP75 23×30[T](#zht-benchmark-toned) | 冰雪鹮道 T2126-QAZ7-M15-RP34-ER 21×26[T](#zht-benchmark-toned) | 冰雪柳道 T2323-WSX5P-G9-M14-D1 23×23[T](#zht-benchmark-toned) | 冰雪莲道 T2121-WSX4-G8-M15-NV-QR 21×21[T](#zht-benchmark-toned) | 冰雪鹤系 FINAL_M2_D2_CGX 21×26 | 冰雪竹系 cde16cd0e256 23×23 | 冰雪兰系 10aaf1dda23f 21×21 | 原键道 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) | [首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) | 何者為佳 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 記憶帳本 M-R2／M-T1 [1](#zht-benchmark-metric-M-R2) | **11 / 14 (M-T1)** ♫♫ 🔷 🥇 | 15 / 19 (M-T1) | **14 / 19 (M-T1)** ♫ 🔹 | 15 / 20 (M-T1) | **40** ★★ | **40** ★★ | 41 | 44 | 51 | 越低越好，帶調組內先比下限，跨組先比上界 |
| 全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V [2](#zht-benchmark-metric-initialDisorderAIDV) | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **4 / 1 / 1 / 5** ♫♫ | 5 / 2 / 2 / 5 | **7 / 4 / 2 / 2** ★★ 🔷 | 4 / 1 / 1 / 5 | 5 / 2 / 2 / 5 | **3 / 0 / 0 / 4** ★★ 🔷 | 1 / 0 / 0 / 0 🥇 | A、I 為診斷；仍按 D+V 越低越好 |
| 飛鍵成分（聲母／零聲母組／韻母） [3](#zht-benchmark-metric-flyingKeyComponents) | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ♫♫ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | **0 / 0 / 0** ★★ 🔷 🥇 | 2 / 0 / 1 | 0 / 1 / 7 | 越少越好 |
| [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 邏輯稽核 [4](#zht-benchmark-metric-logicAuditFA1) | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **100.000000** ♫♫ 🔷 🥇 | **98.999608** ★★ | **98.298315** ★ | **98.298315** ★ | 97.708694 | 99.763391 | 越高越一致 |
| [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 邏輯均勻度 [5](#zht-benchmark-metric-logicUniformityLUv1r) | **75.544722** ♫ | 75.121291 | **76.344937** ♫♫ | 73.540672 | **83.486154** ★★ 🔷 🥇 | **81.361224** ★ 🔹 | 79.385336 | 78.897555 | 83.107434 | 越高越統一 |
| 已占用碼位／音節數比 U/N（399／1407 域） [6](#zht-benchmark-metric-common399UniqueCodes) | **626 / 44.492%** ♫♫ | **515 / 36.603%** ♫ | 498 / 35.394% | 429 / 30.490% | **399 / 100.000%** ★★ 🔷 🥇 | **388 / 97.243%** ★ 🔹 | 355 / 88.972% | 372 / 93.233% | 399 / 100.000% 🥇 | 比例越高越好 |
| 音節重碼桶／占比（399／1407 域） [7](#zht-benchmark-metric-common399CollisionBuckets) | **448 / 71.565%** ♫♫ | **402 / 78.058%** ♫ | 407 / 81.727% | 371 / 86.480% | **0 / 0.000%** ★★ 🔷 🥇 | **11 / 2.835%** ★ 🔹 | 43 / 12.113% | 27 / 7.258% | 0 / 0.000% 🥇 | 重碼桶占已占用碼位的比例越低越好 |
| 受影響音節／占比（399／1407 域） [8](#zht-benchmark-metric-common399AffectedSyllables) | **1229 / 87.349%** ♫♫ | **1294 / 91.969%** ♫ | 1316 / 93.532% | 1349 / 95.878% | **0 / 0.000%** ★★ 🔷 🥇 | **22 / 5.514%** ★ 🔹 | 87 / 21.805% | 54 / 13.534% | 0 / 0.000% 🥇 | 比例越低越好 |
| 頻率加權 S2 miss [9](#zht-benchmark-metric-s2FrequencyWeightedMiss) | **13.777%** ♫♫ | **15.943%** ♫ | 16.976% | 18.026% | **0.000%** ★★ 🔷 🥇 | **0.362%** ★ 🔹 | 2.068% | 0.929% | 0.000% 🥇 | 越低越好 |
| S2 補全平均碼長 [10](#zht-benchmark-metric-s2CompletionMeanKeys) | **2.843299** ♫♫ | 2.998938 | **2.980691** ♫ | 3.041932 | **2.000000** ★★ 🔷 🥇 | **2.028631** ★ 🔹 | 2.097424 | 2.072546 | 2.000000 🥇 | 越低越好 |
| S2 補全中心時間（ms） [11](#zht-benchmark-metric-s2CompletionCenterMs) | **181.361** ♫♫ | 203.165 | **201.462** ♫ | 210.609 | **69.451** ★★ 🔷 🥇 | **75.149** ★ 🔹 | 89.817 | 90.257 | 79.890 | 越低越好 |
| S2 異鍵同指率 [12](#zht-benchmark-metric-s2DifferentKeySameFingerRate) | **5.658%** ♫♫ | 7.255% | **6.395%** ♫ | 7.137% | **4.642%** ★ 🔹 | **4.519%** ★★ 🔷 🥇 | 5.989% | 11.638% | 11.343% | 越低越好 |
| 綜合補全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md) [13](#zht-benchmark-metric-cktV3) | **8.468571** ♫♫ 🔷 🥇 | **8.577115** ♫ 🔹 | 8.800965 | 8.982341 | **9.589625** ★ | **9.468346** ★★ | 9.685188 | 10.000000 | 9.461105 | 越低越好 |
| 綜合補全 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) [14](#zht-benchmark-metric-cktV4) | **8.516321** ♫♫ 🔷 🥇 | **8.683308** ♫ 🔹 | 9.069325 | 9.290216 | **9.080591** ★★ | **9.341877** ★ | 9.576771 | 10.000000 | 9.184607 | 越低越好 |
| 綜合補全 CKT v5 [15](#zht-benchmark-metric-cktV5) | **8.463503** ♫♫ 🔷 🥇 | **8.616889** ♫ 🔹 | 9.039978 | 9.253774 | **9.092312** ★★ | **9.344542** ★ | 9.578674 | 10.000000 | 9.195422 | 越低越好 |
| 綜合補全 CKT v5.1 [16](#zht-benchmark-metric-cktV51) | **8.472316** ♫♫ 🔷 🥇 | **8.625747** ♫ 🔹 | 9.035702 | 9.244934 | **9.101838** ★★ | **9.344542** ★ | 9.578674 | 9.999357 | 9.202834 | 越低越好 |
| [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量 [17](#zht-benchmark-metric-ensembleV3) | **10.877883** ♫ | **10.836324** ♫♫ | 11.033457 | 11.014355 | **10.621373** ★★ 🔷 | 10.789869 | —[?](#zht-benchmark-missing) | **10.740028** ★ 🔹 | 10.519452 🥇 | 越低越好 |
| [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量 [18](#zht-benchmark-metric-ensembleV4) | **10.925206** ♫ | **10.882708** ♫♫ | 11.092488 | 11.072641 | **10.684496** ★★ 🔷 | 10.856836 | —[?](#zht-benchmark-missing) | **10.805830** ★ 🔹 | 10.583290 🥇 | 越低越好 |
| [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量 [19](#zht-benchmark-metric-ensembleV5) | **10.070954** ♫ 🔹 | **10.034586** ♫♫ 🔷 🥇 | 10.352718 | 10.376587 | **10.315249** ★★ | **10.540694** ★ | 11.108142 | 11.478960 | 11.091225 | 越低越好 |
| [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) [20](#zht-benchmark-metric-ensembleV6CW150) | **8.479664** ♫ 🔹 | **8.358413** ♫♫ 🔷 🥇 | 8.674438 | 8.703085 | **9.368877** ★★ | **9.546709** ★ | 9.830891 | 10.000000 | 9.589632 | 越低越好 |
| 八軌綜合選重率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [21](#zht-benchmark-metric-aggregateSelectionRate) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | **0.609%** ★★ 🔷 | **1.157%** ★ 🔹 | 1.230% | 1.532% | 0.572% 🥇 | 越低越好 |
| 八軌第一輔鍵率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [22](#zht-benchmark-metric-aggregateFirstAuxRate) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | **20.616%** ★★ 🔷 | **23.481%** ★ 🔹 | 24.796% | 26.413% | 19.746% 🥇 | 越低越好 |
| 八軌第二輔鍵率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)） [23](#zht-benchmark-metric-aggregateSecondAuxRate) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | **4.387%** ★★ 🔷 | **5.893%** ★ 🔹 | 6.310% | 7.201% | 4.158% 🥇 | 越低越好 |
| 日常左右手負載／左手占比 [24](#zht-benchmark-metric-dailyLeftRightLoad) | **1097:1052 / 51.047%** ♫♫ 🔷 🥇 | **1099:1050 / 51.140%** ♫ 🔹 | 1194:955 / 55.561% | 1255:894 / 58.399% | **997:1152 / 46.394%** ★ | 1170:979 / 54.444% | 1258:891 / 58.539% | **1121:1028 / 52.164%** ★★ | 1004:1145 / 46.719% | 越接近 50% 越平衡 |
| 日常同手率 [25](#zht-benchmark-metric-dailySameHandRate) | **46.440%** ♫ | **46.347%** ♫♫ | 50.163% | 50.163% | **39.739%** ★★ 🔷 🥇 | 47.743% | 47.929% | **45.882%** ★ 🔹 | 45.416% | 越低越好；非獨立速度結論 |
| 日常平均有效距離 [26](#zht-benchmark-metric-dailyMeanEffectiveDistance) | **0.712307** ♫♫ | **0.725059** ♫ | 0.802886 | 0.811285 | 0.685068 | **0.680112** ★ 🔹 | 0.697238 | **0.679555** ★★ 🔷 🥇 | 0.701172 | 越低越好 |
| 20 合同 QAZ 左小指組峰值 [27](#zht-benchmark-metric-leftPinkyQAZPeak20Contracts) | **11.380%** ♫♫ 🔷 🥇 | **12.539%** ♫ 🔹 | 16.156% | 16.131% | 17.637% | **16.786%** ★★ | **16.786%** ★★ | 17.160% | 16.661% | 越低越好 |
| 20 合同 P 區右小指組峰值 [28](#zht-benchmark-metric-rightPinkyPeak20Contracts) | 7.273% | **3.355%** ♫♫ | 7.683% | **4.146%** ♫ | **3.150%** ★ 🔹 | 9.690% | 4.551% | **2.774%** ★★ 🔷 | 1.888% 🥇 | 越低越好 |
| 20 合同最大單指峰值 [29](#zht-benchmark-metric-maxFingerPeak20Contracts) | **24.301%** ♫♫ 🔷 🥇 | 28.218% | **24.933%** ♫ 🔹 | 25.504% | 35.359% | **26.136%** ★★ | **28.705%** ★ | 29.531% | 29.271% | 越低越好 |
| 日常純雙拼移動手分數（含標點） [30](#zht-benchmark-metric-dailyEightScenarioMovingHand) | **130.460** ♫♫ | **126.615** ♫ | 111.396 | 112.315 | **136.979** ★ 🔹 | 135.893 | 134.550 | **138.672** ★★ 🔷 🥇 | 135.310 | 越高越好 |
| S2 主鍵區占比 [31](#zht-benchmark-metric-homeShareS2) | **43.767%** ♫♫ | 41.966% | **42.319%** ♫ | 40.977% | 40.342% | **52.882%** ★★ 🔷 🥇 | **51.374%** ★ 🔹 | 49.001% | 36.600% | 越高越好 |
| 20 合同 TYB 雙食指組峰值 [32](#zht-benchmark-metric-indexFingerTYBPeak20Contracts) | **12.121%** ♫♫ 🔷 🥇 | **12.779%** ♫ 🔹 | 17.811% | 17.811% | **12.840%** ★★ | **13.448%** ★ | 14.902% | 14.733% | 12.358% | 越低越好 |
| 完整兩形輔主鍵區下限（字／二字詞） [33](#zht-benchmark-metric-homeFloor20Contracts) | **28.147%** ♫♫ | **27.713%** ♫ | 27.039% | 26.826% | 29.717% | **36.468%** ★★ 🔷 🥇 | **34.748%** ★ 🔹 | 30.815% | 24.243% | 越高越好 |
| 音節域大小（無調／帶調） [34](#zht-benchmark-metric-legalSyllables) | 1407 | 1407 | 1407 | 1407 | 399 | 399 | 399 | 399 | 399 | 觀察分布，不單獨判優 |
| 靜態空碼（399／1407 音節域） [35](#zht-benchmark-metric-staticVacancies) | 64 / 690 (9.275%) | 31 / 546 (5.678%) | 31 / 529 (5.860%) | 12 / 441 (2.721%) | 147 / 546 (26.923%) | 141 / 529 (26.654%) | 86 / 441 (19.501%) | 69 / 441 (15.646%) | 277 / 676 (40.976%) | 觀察分布，不單獨判優 |
| 綜合補全 CKT 6.1 v7 [36](#zht-benchmark-metric-cktV61) | **8.083844** ♫♫ 🔷 🥇 | **8.321061** ♫ 🔹 | 8.858649 | 9.080426 | **8.814586** ★★ | **9.280927** ★ | 9.487587 | 10.000000 | —[?](#zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×2 [37](#zht-benchmark-metric-cktV61CostDoubled) | **7.570406** ♫♫ 🔷 🥇 | **7.862209** ♫ 🔹 | 8.574709 | 8.847927 | **8.659377** ★★ | **9.244386** ★ | 9.480619 | 10.000000 | —[?](#zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×3 [38](#zht-benchmark-metric-cktV61CostTripled) | **7.232724** ♫♫ 🔷 🥇 | **7.563570** ♫ 🔹 | 8.381683 | 8.689242 | **8.585231** ★★ | **9.226908** ★ | 9.481779 | 10.000000 | —[?](#zht-benchmark-missing) | 越低越好 |
| CKT 6.1 v7 認知成本 ×5 [39](#zht-benchmark-metric-cktV61CostQuintupled) | **6.800724** ♫♫ 🔷 🥇 | **7.185562** ♫ 🔹 | 8.132017 | 8.483301 | **8.518130** ★★ | **9.211382** ★ | 9.489765 | 10.000000 | —[?](#zht-benchmark-missing) | 越低越好 |
| 綜合補全 CKT v5.2 [40](#zht-benchmark-metric-cktV52) | **8.486449** ♫♫ 🔷 🥇 | **8.637805** ♫ 🔹 | 9.040715 | 9.247780 | **9.105623** ★★ | **9.346135** ★ | 9.579658 | 10.000000 | 9.208870 | 越低越好 |
| CKT v5.2 認知成本 ×2 [41](#zht-benchmark-metric-cktV52CostDoubled) | **8.035743** ♫♫ 🔷 🥇 | **8.246902** ♫ 🔹 | 8.732539 | 9.003823 | **9.045474** ★★ | **9.280379** ★ | 9.556647 | 10.000000 | 9.120877 | 越低越好 |
| CKT v5.2 認知成本 ×3 [42](#zht-benchmark-metric-cktV52CostTripled) | **7.729547** ♫♫ 🔷 🥇 | **7.983877** ♫ 🔹 | 8.510064 | 8.826406 | **9.028431** ★★ | **9.236348** ★ | 9.542242 | 10.000000 | 9.082275 | 越低越好 |
| CKT v5.2 認知成本 ×5 [43](#zht-benchmark-metric-cktV52CostQuintupled) | **7.321479** ♫♫ 🔷 🥇 | **7.634934** ♫ 🔹 | 8.208090 | 8.584482 | **9.023525** ★★ | **9.180734** ★ | 9.525817 | 10.000000 | 9.048291 | 越低越好 |
| v5.2 加權運動耗時（ms） [44](#zht-benchmark-metric-v52MotorUpperMs) | **337.633** ♫♫ 🔷 🥇 | **339.680** ♫ 🔹 | 342.880 | 345.708 | **340.210** ★★ | **341.728** ★ | 346.820 | 358.648 | 344.268 | 越低越好 |
| v5.2 加權認知耗時（ms） [45](#zht-benchmark-metric-v52CognitiveMs) | **51.297** ♫♫ 🔷 🥇 | **55.632** ♫ 🔹 | 77.858 | 83.360 | **78.809** ★★ | **93.320** ★ | 98.764 | 107.694 | 75.256 | 越低越好 |
| v5.2 加權有效耗時（ms） [46](#zht-benchmark-metric-v52EffectiveMs) | **388.930** ♫♫ 🔷 🥇 | **395.312** ♫ 🔹 | 420.738 | 429.068 | **419.019** ★★ | **435.049** ★ | 445.584 | 466.343 | 419.524 | 越低越好 |
| v5.2 第一輔鍵率 [47](#zht-benchmark-metric-v52FirstAuxRate) | **14.578%** ♫♫ 🔷 🥇 | **15.788%** ♫ 🔹 | 20.411% | 21.925% | **20.616%** ★★ | **23.481%** ★ | 24.796% | 26.413% | 19.746% | 越低越好 |
| v5.2 第二輔鍵率 [48](#zht-benchmark-metric-v52SecondAuxRate) | **2.131%** ♫♫ 🔷 🥇 | **2.352%** ♫ 🔹 | 4.465% | 4.742% | **4.350%** ★★ | **5.823%** ★ | 6.209% | 7.087% | 4.116% | 越低越好 |
| v5.2 第三輔鍵率 [49](#zht-benchmark-metric-v52ThirdAuxRate) | **0.000%** ♫♫ 🔷 🥇 | **0.000%** ♫♫ 🔷 🥇 | 0.646% | 0.669% | **0.000%** ★★ 🔷 🥇 | **0.764%** ★ | 0.814% | 1.060% | 0.000% 🥇 | 越低越好 |
| v5.2 終局選重率 [50](#zht-benchmark-metric-v52SelectionRate) | **0.177%** ♫♫ 🔷 🥇 | **0.184%** ♫ 🔹 | 0.195% | 0.204% | 0.589% | **0.470%** ★★ | **0.499%** ★ | 0.604% | 0.553% | 越低越好 |
| v5.2 平均掃描排除候選數 [51](#zht-benchmark-metric-v52MeanRejectedCandidates) | **0.002199** ♫ 🔹 | **0.002133** ♫♫ 🔷 🥇 | 0.002370 | 0.002487 | 0.007462 | **0.005922** ★★ | **0.006245** ★ | 0.007673 | 0.007006 | 越低越好 |
| v5.2 平均翻頁次數 [52](#zht-benchmark-metric-v52MeanPageActions) | 0.000008 | **0.000000** ♫♫ 🔷 🥇 | **0.000006** ♫ | 0.000007 | 0.000012 | **0.000007** ★ | **0.000006** ★★ 🔹 | 0.000011 | 0.000009 | 越低越好 |
| v5.2 平均編碼按鍵數 [53](#zht-benchmark-metric-v52MeanKeys) | **3.746022** ♫♫ 🔷 🥇 | 3.762088 | **3.755215** ♫ 🔹 | 3.773361 | 3.836429 | **3.800681** ★★ | **3.818193** ★ | 3.845605 | 3.816075 | 越低越好 |
| v5.2 單倍成本點最優（非生產輔序） [54](#zht-benchmark-metric-v52PointOptimalDefault) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 越低越好 |
| v5.2 加倍成本點最優（非生產輔序） [55](#zht-benchmark-metric-v52PointOptimalDoubled) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 未重選輔序[?](#zht-benchmark-missing) | 越低越好 |
| v5.2 終局主鍵區占比 [56](#zht-benchmark-metric-terminalHome) | **44.052%** ♫♫ | 41.602% | **42.598%** ♫ | 40.366% | 38.208% | **45.710%** ★★ 🔷 🥇 | 44.043% | **44.760%** ★ 🔹 | 36.394% | 越高越好 |
| v5.2 終局上排占比 [57](#zht-benchmark-metric-terminalUpper) | 31.472% | 33.776% | 34.115% | 36.379% | 39.611% | 31.653% | 33.274% | 32.858% | 40.950% | 觀察分布，不單獨判優 |
| v5.2 終局下排占比 [58](#zht-benchmark-metric-terminalLower) | 24.476% | 24.622% | 23.288% | 23.256% | 22.180% | 22.636% | 22.684% | 22.382% | 22.656% | 觀察分布，不單獨判優 |
| v5.2 終局左小指負載 [59](#zht-benchmark-metric-terminalLeftPinky) | **7.072%** ♫♫ 🔷 🥇 | **8.407%** ♫ 🔹 | 8.512% | 8.583% | 10.236% | **8.472%** ★★ | **8.522%** ★ | 9.785% | 8.520% | 越低越好 |
| v5.2 終局右小指負載 [60](#zht-benchmark-metric-terminalRightPinky) | 6.088% | **3.139%** ♫♫ | 6.747% | **3.655%** ♫ | **2.507%** ★ 🔹 | 7.869% | 3.315% | **2.004%** ★★ 🔷 | 1.539% 🥇 | 越低越好 |
| v5.2 終局最大單指負載 [61](#zht-benchmark-metric-terminalMaxFinger) | **23.364%** ♫♫ 🔷 🥇 | 27.387% | **24.165%** ♫ 🔹 | 24.252% | 27.985% | **25.388%** ★★ | **25.631%** ★ | 26.453% | 27.032% | 越低越好 |
| v5.2 終局左手占比 [62](#zht-benchmark-metric-terminalLeftShare) | **52.105%** ♫♫ 🔷 🥇 | **52.407%** ♫ 🔹 | 54.947% | 57.514% | **53.831%** ★ | **53.765%** ★★ | 57.412% | 57.638% | 53.750% | 越接近 50% 越平衡 |
| v5.2 終局異鍵同指率 [63](#zht-benchmark-metric-terminalDifferentKeySameFinger) | **8.632%** ♫♫ 🔹 | 10.000% | **9.195%** ♫ | 9.707% | **8.956%** ★ | **8.357%** ★★ 🔷 🥇 | 9.551% | 10.536% | 10.581% | 越低越好 |
| v5.2 終局同指率 [64](#zht-benchmark-metric-terminalSameFinger) | **11.933%** ♫♫ 🔷 🥇 | 13.693% | **13.087%** ♫ | 13.674% | **12.635%** ★ | **12.374%** ★★ 🔹 | 13.506% | 16.442% | 15.933% | 越低越好 |
| v5.2 終局同手率 [65](#zht-benchmark-metric-terminalSameHand) | **47.382%** ♫♫ | **48.691%** ♫ | 48.809% | 48.880% | **43.210%** ★★ 🔷 🥇 | **46.592%** ★ 🔹 | 47.071% | 49.134% | 47.045% | 越低越好 |
| v5.2 終局交替率 [66](#zht-benchmark-metric-terminalAlternation) | **52.618%** ♫♫ | **51.309%** ♫ | 51.191% | 51.120% | **56.790%** ★★ 🔷 🥇 | **53.408%** ★ 🔹 | 52.929% | 50.866% | 52.955% | 越高越好 |
| 帶調原生四軌主鍵區下限 [67](#zht-benchmark-metric-nativeHomeFloor) | 37.317% | 35.628% | **40.261%** ♫♫ 🔷 🥇 | **37.672%** ♫ 🔹 | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 越高越好 |
| 帶調原生四軌左小指峰值 [68](#zht-benchmark-metric-nativeLeftPinkyPeak) | **7.774%** ♫♫ 🔷 🥇 | 10.461% | 9.394% | **9.304%** ♫ 🔹 | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌右小指峰值 [69](#zht-benchmark-metric-nativeRightPinkyPeak) | 7.076% | **3.393%** ♫♫ 🔷 🥇 | 9.212% | **4.418%** ♫ 🔹 | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌最大單指峰值 [70](#zht-benchmark-metric-nativeMaxFingerPeak) | **25.829%** ♫♫ 🔷 🥇 | 27.837% | **26.012%** ♫ 🔹 | 27.836% | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 越低越好 |
| 帶調原生四軌 TYB 峰值 [71](#zht-benchmark-metric-nativeTYBPeak) | 15.546% | **15.503%** ♫ 🔹 | 15.517% | **15.448%** ♫♫ 🔷 🥇 | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 不適用[?](#zht-benchmark-missing) | 越低越好 |
| 四碼五截面平均跨詞長受影響率 [72](#zht-benchmark-metric-fourCodeCrossAffected) | **4.256%** ♫♫ 🔷 🥇 | **4.555%** ♫ 🔹 | 5.795% | 6.510% | **5.251%** ★★ | **5.948%** ★ | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | 越低越好 |
| 四碼五截面平均跨詞長首選損失率 [73](#zht-benchmark-metric-fourCodeCrossFirstChoiceLoss) | **1.319%** ♫♫ 🔷 🥇 | **1.334%** ♫ 🔹 | 1.801% | 2.003% | **1.821%** ★★ | **1.943%** ★ | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | —[?](#zht-benchmark-missing) | 越低越好 |

♫♫／♫ 表示帶調組第一／第二名（最多 4 列）。★★／★ 表示無調組第一／第二名（最多 4 列）。🔷／🔹 表示跨組第一／第二名（最多 8 列）。音符、星標和菱形均排除[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)。🥇 表示含首道在內的全場最優值（最多 9 列）。各範圍按未捨入原值獨立排名，並列第一後跳過第二名。靜態空碼、音節域大小和上下排分布不判優。其餘跨合同模型分只表示所列任務成本，不等於真人速度。詳見逐項註釋。

竹系 v5.2 發布分為 9.344919。為統一各欄詞軌的參考值，本表用同一組 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 逐軌耗時複算，預設分為 9.346135，各費用倍率也採用此口徑。冰雪蟬道的 v7 沿用發布頁的 21×26 帶調軌權。

CKT 6.1 v7 採已修正五軌模型（含五字以上詞），依鍵域凍結 q；每個費用倍率下經典鍵道／三拼的主分均值為 10，無調布局欄為形、調兩成員最終主分的算術平均。[首道 B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 缺同口徑 v7 資料，顯示「—」。CKT 5.2 沿用原四軌及各模式歸一化，不跨代作差；[v7 指標註釋](#zht-benchmark-metric-cktV61)說明計分方法，各方案得分與五軌成本見布局比較報告。

#### 本表指標註釋（繁體中文）

<a id="zht-benchmark-metric-M-R2"></a>

**[1] 記憶帳本 M-R2／M-T1**：無調 M-R2 逐項計入非原鍵聲韻映射和額外路由規則；帶調顯示 M-T1「壓縮規則下限／保守關聯上界」，不是分數比值。組內先比下限，再比上界。跨組用上界與 M-R2 比較，相同再比下限，均取低值。跨帳本排名僅為模型估算。兩種帳本都不衡量實際學習時間。

<a id="zht-benchmark-metric-initialDisorderAIDV"></a>

**[2] 全聲母／字母聲母／傳統聲母／韻母亂序度 A/I/D/V**：D 計 18 個傳統單字母聲母的原鍵偏移；I 在 D 外加入 W/Y，A 再加入 A/E/O 零聲母載體；V 計 a/e/i/o/u 五類基礎韻母的偏移。保留原鍵但另加飛鍵也算偏移；帶調 V 在任一合法聲調偏移即計一次。只按 D+V 排名，A/I 為診斷。

<a id="zht-benchmark-metric-flyingKeyComponents"></a>

**[3] 飛鍵成分（聲母／零聲母組／韻母）**：依次為聲母、零聲母組、韻母中需要按上下文切換物理鍵的成分數，按三項之和判優；不是擊鍵次數或飛鍵頻率。

<a id="zht-benchmark-metric-logicAuditFA1"></a>

**[4] [FA-1](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 邏輯稽核**：按四種拆分模板分組，統計組內最常見物理鍵所覆蓋的頻率比例；100 表示該稽核模板下完全一致。帶調把韻部條件化為「韻部＋聲調」；高分不等於易學程度或速度。

<a id="zht-benchmark-metric-logicUniformityLUv1r"></a>

**[5] [LU-v1r](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 邏輯均勻度**：規則一致性綜合分：55% 因子一致、30% 韻部規則支持、15% 聲類規則性，滿分 100。帶調沿用模板及權重並條件化韻部；不是鍵頻均勻度。

<a id="zht-benchmark-metric-common399UniqueCodes"></a>

**[6] 已占用碼位／音節數比 U/N（399／1407 域）**：原稱「唯一碼」的 U 實為不同的已占用兩鍵碼位數，不是無碰撞音節數。比例為 U÷音節數：無調除以 399，帶調除以 1407。組內和跨組都按比例取高值，避免把 515/1407 判成勝過 399/399。

<a id="zht-benchmark-metric-common399CollisionBuckets"></a>

**[7] 音節重碼桶／占比（399／1407 域）**：重碼桶含至少兩個音節。占比為重碼桶數除以已占用碼位數 U，組內和跨組都取低值。音節域不同，占比僅反映各自編碼任務中的衝突範圍。

<a id="zht-benchmark-metric-common399AffectedSyllables"></a>

**[8] 受影響音節／占比（399／1407 域）**：所有重碼桶內的音節總數及其占音節域的比例，包含各桶首選；不是「多出來的重碼數」N−U。分母無調為 399、帶調為 1407，組內和跨組都按比例取低值。

<a id="zht-benchmark-metric-s2FrequencyWeightedMiss"></a>

**[9] 頻率加權 S2 miss**：S2 為裸兩鍵音節軌；miss 為按凍結音節頻率加權、目標不在該桶首選的質量占比。帶調按同一無調音節的聲調頻率拆分權重；不是重碼桶占比，也不是實際打字錯誤率。

<a id="zht-benchmark-metric-s2CompletionMeanKeys"></a>

**[10] S2 補全平均碼長**：為消除音節桶重碼，桶內所有音節（含首選）統一追加等寬五進位編號後綴，再按音節頻率平均碼長；後綴使用各方案五鍵列舉，不是實際形輔或重複加調。

<a id="zht-benchmark-metric-s2CompletionCenterMs"></a>

**[11] S2 補全中心時間（ms）**：上述規則補全碼串的 CKT 模型中心耗時，單位毫秒；帶調取來源的 sound.upperMs。同表比較任務成本，不能解釋為輸入一個漢字的真人耗時。

<a id="zht-benchmark-metric-s2DifferentKeySameFingerRate"></a>

**[12] S2 異鍵同指率**：裸音節兩鍵中，兩鍵不同但分配給同一手指的頻率加權比例；不含相同鍵連按。減少它是局部人體工學目標，不單獨證明更快。

<a id="zht-benchmark-metric-cktV3"></a>

**[13] 綜合補全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)**：逐詞長獨立候選池的歷史補全成本模型，使用舊 CKT 與輔碼、選重認知成本，按 1:3:1:1 詞長權重及四次冪歸一化彙總，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 為 10；不含 v4 的跨詞長聯合競爭。

<a id="zht-benchmark-metric-cktV4"></a>

**[14] 綜合補全 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)**：引入原生路由、四碼聯合候選池、逐級補輔、掃描和翻頁成本的模型分。運動耗時＋認知耗時逐軌相對 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 歸一化，再取加權四次冪均值；越低代表本模型任務成本越小。

<a id="zht-benchmark-metric-cktV5"></a>

**[15] 綜合補全 CKT v5**：延續 v4 的補全任務，以 v5 長碼運動／錯誤模型計分；無調彙總形、調輔八軌，帶調使用純形四軌。各代分數的模型和參考不同，不能跨版本直接相減。

<a id="zht-benchmark-metric-cktV51"></a>

**[16] 綜合補全 CKT v5.1**：v5.1 在本代發布的路由、候選池和輔序下計分；保留方案專屬生產輔序。它是 v5.2 的對照基線，不能把更換輔序帶來的收益稱為純聲韻布局收益。

<a id="zht-benchmark-metric-ensembleV3"></a>

**[17] [A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量**：[A7E-v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 為該歷史版本對凍結編碼合同的綜合當量，混合公開擊鍵當量與幾何模型；不是補全 [CKT v3](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/POST_R11_EXPLORATION.md)。僅同版本同口徑橫比，缺測不補零。

<a id="zht-benchmark-metric-ensembleV4"></a>

**[18] [A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量**：[A7E-v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 按本代凍結權重、參考前沿及四階廣義均值彙總，公開擊鍵當量與幾何模型各占一半。不是 [CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)，也不是毫秒。

<a id="zht-benchmark-metric-ensembleV5"></a>

**[19] [A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 系綜當量**：[A7E-v5](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能) 僅用舊 CKT 對 20 個固定編碼合同計分，沿用本代權重、長碼保護和凍結參考；不是原生逐級補全 CKT v5。

<a id="zht-benchmark-metric-ensembleV6CW150"></a>

**[20] [A7E-v6-CW150](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#代表方案性能)**：19 個字詞合同（不含抽象 S2），各軌 CKT 加「150 ms×非首選率」，按字詞平衡權重及四次冪均值彙總，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10；150 ms 是情景參數。

<a id="zht-benchmark-metric-aggregateSelectionRate"></a>

**[21] 八軌綜合選重率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 終止階段仍不是首選的頻率質量占比；在形／調輔兩模式、單字至四字八軌中按 1:3:1:1 彙總。不是 v5.2 選重率；帶調缺少對應彙總時留空。

<a id="zht-benchmark-metric-aggregateFirstAuxRate"></a>

**[22] 八軌第一輔鍵率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 八軌中實際需要第一輔鍵的頻率加權比例，詞長權重 1:3:1:1；較低表示較少觸發該步驟，不代表總體速度一定更快。

<a id="zht-benchmark-metric-aggregateSecondAuxRate"></a>

**[23] 八軌第二輔鍵率（[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md)）**：[CKT v4](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/CKT_v4_SPEC.md) 八軌中實際需要第二輔鍵的頻率加權比例，詞長權重 1:3:1:1；它是所有詞條中的比例，不是已用第一輔詞條中的條件比例。

<a id="zht-benchmark-metric-dailyLeftRightLoad"></a>

**[24] 日常左右手負載／左手占比**：同一八場景文稿共 2149 擊鍵，依次顯示左手次數:右手次數／左手占比。含標點，不含輔碼、空格及選重；僅以接近 50% 衡量雙手均衡。

<a id="zht-benchmark-metric-dailySameHandRate"></a>

**[25] 日常同手率**：該日常文稿相鄰擊鍵由同一手完成的比例；低值表示更多換手。連按、滾動和鍵距仍會影響速度，不能單獨用它作速度結論。

<a id="zht-benchmark-metric-dailyMeanEffectiveDistance"></a>

**[26] 日常平均有效距離**：moving-hand 模型逐鍵追蹤手的位置，取日常文稿的平均有效移動距離；為模型距離單位，不是公分，也不是耗時。

<a id="zht-benchmark-metric-leftPinkyQAZPeak20Contracts"></a>

**[27] 20 合同 QAZ 左小指組峰值**：20 個凍結編碼合同各自的 Q/A/Z 左小指鍵組擊鍵占比，再取最大值；分母是該合同總擊鍵，不是字數。降低它用於避免最壞場景負擔。

<a id="zht-benchmark-metric-rightPinkyPeak20Contracts"></a>

**[28] 20 合同 P 區右小指組峰值**：20 合同各自 P 區右小指鍵組的擊鍵占比最大值，包含模型分配的右側標點鍵；不能只看字母 P 的次數。

<a id="zht-benchmark-metric-maxFingerPeak20Contracts"></a>

**[29] 20 合同最大單指峰值**：在每個合同統計每根手指的擊鍵占比，再跨 20 合同和手指取最大值；降低它只表示減少負載集中，不保證其餘手指更舒適。

<a id="zht-benchmark-metric-dailyEightScenarioMovingHand"></a>

**[30] 日常純雙拼移動手分數（含標點）**：同一 2149 鍵日常文稿的 moving-hand 綜合模型分，按上游定義越高越好；包括標點，排除輔碼、空格和選重，不是每分鐘字數。

<a id="zht-benchmark-metric-homeShareS2"></a>

**[31] S2 主鍵區占比**：裸兩鍵音節軌在模型主行鍵區上的擊鍵占比，按凍結音節權重統計；較高表示較多擊鍵留在主行，不是整體速度排名。

<a id="zht-benchmark-metric-indexFingerTYBPeak20Contracts"></a>

**[32] 20 合同 TYB 雙食指組峰值**：20 合同中 T/Y/B 三個遠伸食指鍵的合計擊鍵占比最大值；不是雙食指所有鍵的總負載，低值表示較少使用這組遠鍵。

<a id="zht-benchmark-metric-homeFloor20Contracts"></a>

**[33] 完整兩形輔主鍵區下限（字／二字詞）**：來源保留的含形輔主行下限：min(C4-Snow.home, WX-Snow-12.home)，即完整兩形輔的單字／二字詞兩合同中較低的主行擊鍵占比；並非把 20 合同全部取最小，也不是 v5.2 逐級停碼終局值。

<a id="zht-benchmark-metric-legalSyllables"></a>

**[34] 音節域大小（無調／帶調）**：無調採用 [Common399](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#common399) 的 399 個音節，帶調採用 1407 個合法帶調音節；這是被編碼對象的數量，不是鍵域容量，不單獨判優。

<a id="zht-benchmark-metric-staticVacancies"></a>

**[35] 靜態空碼（399／1407 音節域）**：空碼＝兩鍵鍵域容量−已占用碼位 U。顯示「空碼數／容量（空碼率）」；分母按布局取聲母鍵數乘韻母鍵數，例如 23×30 為 690，23×23 為 529。空碼可留作快捷入口，但同域重碼增加也會騰出空碼，故不籠統判大／小優劣，不頒獎。研究音節域不同於實際系統詞典，不等於執行時聲聲空桶。

<a id="zht-benchmark-metric-cktV61"></a>

**[36] 綜合補全 CKT 6.1 v7**：修正後的 CKT 6.1 v7 使用單字、二／三／四／五字以上詞五軌及按鍵域凍結的 q；每檔認知倍率下，經典冰雪鍵道／冰雪三拼主分均值為 10。無調布局欄取形、調兩成員最終主分算術平均。[B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段) 缺測；不與 v5.2 作差。

<a id="zht-benchmark-metric-cktV61CostDoubled"></a>

**[37] CKT 6.1 v7 認知成本 ×2**：CKT 6.1 v7 的認知成本 ×2 情景：候選與對應參考軌的全部認知項同時乘 2，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 2，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-cktV61CostTripled"></a>

**[38] CKT 6.1 v7 認知成本 ×3**：CKT 6.1 v7 的認知成本 ×3 情景：候選與對應參考軌的全部認知項同時乘 3，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 3，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-cktV61CostQuintupled"></a>

**[39] CKT 6.1 v7 認知成本 ×5**：CKT 6.1 v7 的認知成本 ×5 情景：候選與對應參考軌的全部認知項同時乘 5，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 5，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-cktV52"></a>

**[40] 綜合補全 CKT v5.2**：保持 v5.1 路由、候選池及生產輔序，長碼採用分塊成功／錯誤成本：Q5=Q4(ABCD)×Q2(DE)，Q6=Q4(ABCD)×Q3(DEF)。各軌相對 [S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 歸一化後按四次冪均值彙總，[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)=10；不是實測速度。

<a id="zht-benchmark-metric-cktV52CostDoubled"></a>

**[41] CKT v5.2 認知成本 ×2**：CKT v5.2 的認知成本 ×2 情景：候選與對應參考軌的全部認知項同時乘 2，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 2，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-cktV52CostTripled"></a>

**[42] CKT v5.2 認知成本 ×3**：CKT v5.2 的認知成本 ×3 情景：候選與對應參考軌的全部認知項同時乘 3，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 3，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-cktV52CostQuintupled"></a>

**[43] CKT v5.2 認知成本 ×5**：CKT v5.2 的認知成本 ×5 情景：候選與對應參考軌的全部認知項同時乘 5，運動項及生產輔序不變，再按本版本歸一化；不是總分直接乘 5，也不是重新搜尋輔序。

<a id="zht-benchmark-metric-v52MotorUpperMs"></a>

**[44] v5.2 加權運動耗時（ms）**：v5.2 逐軌頻率加權的編碼運動與誤擊恢復模型耗時，再按 1:3:1:1 詞長權重平均；不含輔碼回憶、掃描及翻頁認知項，不是輸入法回饋延遲。

<a id="zht-benchmark-metric-v52CognitiveMs"></a>

**[45] v5.2 加權認知耗時（ms）**：加權輔碼回憶與候選處理成本。預設每次輔碼 300 ms、非首選決策 600 ms、每排除候選 50 ms、每翻頁 300 ms，頁長 6；這些是情景係數，不是真人測量常數。

<a id="zht-benchmark-metric-v52EffectiveMs"></a>

**[46] v5.2 加權有效耗時（ms）**：加權有效耗時＝加權運動耗時＋加權認知耗時，單位 ms／模型字詞項。詞長權重不是漢字字數分母，不能直接用 60000 除它得出每分鐘字數。

<a id="zht-benchmark-metric-v52FirstAuxRate"></a>

**[47] v5.2 第一輔鍵率**：v5.2 中實際使用第 1 輔鍵的詞條頻率質量占比，分母為全體詞條，非上一級殘餘詞條；按 1:3:1:1 彙總。四碼補主碼階段不算輔鍵；0 可能表示合同無此階段或語料無需使用，不能與缺測混淆。

<a id="zht-benchmark-metric-v52SecondAuxRate"></a>

**[48] v5.2 第二輔鍵率**：v5.2 中實際使用第 2 輔鍵的詞條頻率質量占比，分母為全體詞條，非上一級殘餘詞條；按 1:3:1:1 彙總。四碼補主碼階段不算輔鍵；0 可能表示合同無此階段或語料無需使用，不能與缺測混淆。

<a id="zht-benchmark-metric-v52ThirdAuxRate"></a>

**[49] v5.2 第三輔鍵率**：v5.2 中實際使用第 3 輔鍵的詞條頻率質量占比，分母為全體詞條，非上一級殘餘詞條；按 1:3:1:1 彙總。四碼補主碼階段不算輔鍵；0 可能表示合同無此階段或語料無需使用，不能與缺測混淆。

<a id="zht-benchmark-metric-v52SelectionRate"></a>

**[50] v5.2 終局選重率**：v5.2 所有可用輔碼走完後，目標仍非首選的頻率加權比例。分母為全體詞條質量，而非重碼詞條；不同於裸碼 miss 或 v4 兩輔觀察面。

<a id="zht-benchmark-metric-v52MeanRejectedCandidates"></a>

**[51] v5.2 平均掃描排除候選數**：每項終局目標排名 r 之前需排除的候選數 r−1 的頻率加權期望，包含首選項的 0；不是僅對選重項求平均，也不等於選重率。

<a id="zht-benchmark-metric-v52MeanPageActions"></a>

**[52] v5.2 平均翻頁次數**：頁長為 6，每項翻頁次數 floor((r−1)/6) 的頻率加權期望，包含不用翻頁的 0；不能從平均候選排名直接推算。

<a id="zht-benchmark-metric-v52MeanKeys"></a>

**[53] v5.2 平均編碼按鍵數**：模型各項實際停止階段的編碼串長度（主碼與已用輔碼）的加權均值，不含完整實戰中的標點、Shift、空格和選重動作；不是每漢字實際總按鍵數。

<a id="zht-benchmark-metric-v52PointOptimalDefault"></a>

**[54] v5.2 單倍成本點最優（非生產輔序）**：只在預設認知成本點另行搜尋輔序所得的 v5.2 最優情景分，可能不是生產穩健輔序；「未重選輔序」是缺測，不能拿生產分代填。

<a id="zht-benchmark-metric-v52PointOptimalDoubled"></a>

**[55] v5.2 加倍成本點最優（非生產輔序）**：只在兩倍認知成本點重新搜尋輔序所得的 v5.2 分數；與保持生產輔序的「認知成本 ×2」行不同，不代表實測速度。

<a id="zht-benchmark-metric-terminalHome"></a>

**[56] v5.2 終局主鍵區占比**：在 v5.2 各詞條實際停止編碼處累計擊鍵後，主行鍵占總編碼擊鍵的比例；越高表示更少離開主行，僅為局部目標。

<a id="zht-benchmark-metric-terminalUpper"></a>

**[57] v5.2 終局上排占比**：v5.2 終局編碼擊鍵在鍵盤上排的比例；與主行、下排共同說明分布。不能脫離鍵位和手指負載，直接認為越少越好，故不頒獎。

<a id="zht-benchmark-metric-terminalLower"></a>

**[58] v5.2 終局下排占比**：v5.2 終局編碼擊鍵在鍵盤下排的比例，只展示分布；不能僅憑上下排比例判定舒適度或速度，故不頒獎。

<a id="zht-benchmark-metric-terminalLeftPinky"></a>

**[59] v5.2 終局左小指負載**：v5.2 終局編碼中歸屬左小指鍵組的擊鍵占比；含實際用到的輔鍵，不是 20 固定合同的最壞峰值。低值表示減輕此指負擔。

<a id="zht-benchmark-metric-terminalRightPinky"></a>

**[60] v5.2 終局右小指負載**：v5.2 終局編碼中歸屬右小指鍵組的擊鍵占比；低值為該指減負目標，不保證總成本最優。

<a id="zht-benchmark-metric-terminalMaxFinger"></a>

**[61] v5.2 終局最大單指負載**：v5.2 終局各指擊鍵占比的最大值，用來觀察負載是否過度集中；不是對每個詞條的最大值逐項平均。

<a id="zht-benchmark-metric-terminalLeftShare"></a>

**[62] v5.2 終局左手占比**：v5.2 終局總編碼擊鍵中左手承擔的比例，按與 50% 的絕對差排名；不是比例越低越好，也不是比例越高越好。

<a id="zht-benchmark-metric-terminalDifferentKeySameFinger"></a>

**[63] v5.2 終局異鍵同指率**：v5.2 停碼編碼串內相鄰兩鍵不同但同指的加權比例，排除同鍵連按；低值只代表減少這類同指動作。

<a id="zht-benchmark-metric-terminalSameFinger"></a>

**[64] v5.2 終局同指率**：v5.2 終局相鄰鍵同指比例，包括同鍵連按；因此通常高於異鍵同指率。低值是局部同指減負目標，並非每種同鍵連按都慢。

<a id="zht-benchmark-metric-terminalSameHand"></a>

**[65] v5.2 終局同手率**：v5.2 終局編碼串內相鄰擊鍵同手的比例；與交替率互補。表中低值只表示較多換手，不單獨斷言更快。

<a id="zht-benchmark-metric-terminalAlternation"></a>

**[66] v5.2 終局交替率**：v5.2 終局相鄰擊鍵在左右手間切換的比例，等於 1−同手率；與同手率是一對互補指標，不能當作兩份獨立優勢相加。

<a id="zht-benchmark-metric-nativeHomeFloor"></a>

**[67] 帶調原生四軌主鍵區下限**：只看帶調生產方案的單字、二／三／四字純形四軌，取各軌主行擊鍵占比的最小值；越高表示最差軌仍較少離開主行。無調不適用。

<a id="zht-benchmark-metric-nativeLeftPinkyPeak"></a>

**[68] 帶調原生四軌左小指峰值**：帶調原生純形四軌中左小指擊鍵占比的最大值；分母為各軌編碼擊鍵，非 20 合同峰值。

<a id="zht-benchmark-metric-nativeRightPinkyPeak"></a>

**[69] 帶調原生四軌右小指峰值**：帶調原生純形四軌中右小指擊鍵占比的最大值；低值表示最壞軌的此指負擔更少。

<a id="zht-benchmark-metric-nativeMaxFingerPeak"></a>

**[70] 帶調原生四軌最大單指峰值**：跨帶調原生純形四軌及所有手指取擊鍵占比最大值；觀察最壞軌的負載集中程度。

<a id="zht-benchmark-metric-nativeTYBPeak"></a>

**[71] 帶調原生四軌 TYB 峰值**：帶調原生純形四軌中 T/Y/B 遠伸食指鍵組的合計擊鍵占比最大值；不等於兩根食指總負載。

<a id="zht-benchmark-metric-fourCodeCrossAffected"></a>

**[72] 四碼五截面平均跨詞長受影響率**：各詞長 Top 500/1000/2000/5000/10000 五個標準四碼截面中，參與跨詞長碰撞的詞條比例，再對五截面平均；不是實際補輔終局選重率。

<a id="zht-benchmark-metric-fourCodeCrossFirstChoiceLoss"></a>

**[73] 四碼五截面平均跨詞長首選損失率**：同樣五截面中，因為加入其他詞長競爭而失去本詞長首選的詞條比例，取五截面平均；與「參與碰撞」不同，首選未變的詞不計損失。

<a id="zht-benchmark-toned"></a>

**[T]** 帶調主碼含聲調，後置為純形輔；無調布局欄通常彙總形／調輔兩成員。v5～v5.2 無調八軌、帶調純形四軌，詞長權重 1:3:1:1。表中是相應任務合同的模型值，不能將跨合同差異單獨歸因於聲韻布局；各行邊界見編號註釋。

<a id="zht-benchmark-missing"></a>

**[?]** 「—」表示未發布或缺測，「不適用」表示不存在該生產合同，「未重選輔序」表示未做該成本點的獨立搜尋；均不是 0，不參評。單一有效欄只能說明已知值，不能證明優於缺測方案。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts) 的 v5.2 參考輔序為形 12/213/24、調 12/213/23。

<a id="zht-benchmark-v52"></a>

**[V]** [CKT v5.2 指標定義](#zht-benchmark-metric-cktV52)說明模型評分口徑。報告的逐軌複合儲存格以表前說明為準，不對運動／有效耗時／按鍵數這類複合值頒單一獎牌。

#### 完整測評報告

模型分數見[目前布局比較報告](reports/shenyun-comparison.md#current-layout-233f2bcf01d9)，實際按鍵見[5500 字實測總榜](reports/5500字_生产方案键频总榜.md)。[五套雙拼逐鍵統計](reports/readme-5500-supplement.json)與[原十二方案複測](reports/5500字_当前生产方案复测.md)取自不同版本。


### 研究報告與稽核資料

現行模型比較、分批實測和歷史報告分別列出。[S005](https://pingshunhuangalex.gitbook.io/rime-xkjd/learn-xkjd/layouts)、[B04](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#探索阶段)、聲筆小鶴與小鶴音形僅作為外部對照。

- [布局研究與目前採用對照](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/README.md#production-layouts)：布局的凍結設定、搜尋證據與本倉庫實作入口；[同列研究複現說明](https://github.com/more-14-different/shuangpin-layout-benchmark/blob/main/docs/research-history/samecol-2026-12-integration.md)區分歷史 CKT v5.2／v5.1 搜尋與後續 v7 發布。
- [目前七布局／十生產雙拼方案比較](reports/shenyun-comparison.md#current-layout-233f2bcf01d9)：生產輔序、五輔語義、CKT v5.2 與 CKT 6.1 v7、逐軌耗時與鍵位負載；[原始 JSON](reports/shenyun-comparison.json)、[v7 凍結原始統計](scripts/data/current-ckt61-v7.json)。
- [十四套冰雪方案 5500 字實測總榜](reports/5500字_生产方案键频总榜.md)彙總各批次按鍵統計及兩類鍵頻圖。
- [十二方案 5500 字真實按鍵復測](reports/5500字_当前生产方案复测.md)：5500 漢字與 392 標點，包含按均鍵升序排列的完整統計表、真實邊界與獨立回放驗證、查詢器提速對照；[原始 JSON](reports/5500字_当前生产方案复测.json)、[來源證據](reports/5500字_当前生产方案复测_来源与提速证据.json)、[確認續按採用證據](reports/5500字_当前生产方案复测_确认续按采用证据.json)。
- [歷史 5500 字熱力圖與場景回放](reports/十一场景_5500字_当前十二方案对比评测.md)：保留舊布局和舊評測口徑的圖表；[歷史鍵頻 JSON](reports/5500字_当前十二方案最优切分实测结果.json)、[逐場景回放](reports/十一场景_5500字_当前十二方案逐键对齐回放/)。
- [歷史十二方案 5000 字評測](reports/十篇五百字_当前十二方案最优切分及字词比率报告.md)：十篇文稿的最優切分、字詞比例與選重；[原始 JSON](reports/5000字_当前十二方案最优切分实测结果.json)。
- [經典鍵道、三拼上游遷移稽核](reports/经典键道三拼上游迁移审计.md)：仍在發布的兩套經典布局如何接入目前功能與候選合同。

### 詞庫說明

[冰雪拼音](https://input.tansongchen.com)的收詞範圍與[霧凇拼音](https://github.com/iDvel/rime-ice)相同，包含約 180 萬共享詞條、持續上游同步、規範單字讀音，以及適合自動造詞的穩定詞語讀音。本倉庫另按[明確名單](scripts/data/neutral-word-readings.tsv)補充常用詞輕聲兼讀，保留原本調詞條及其權重，不對全部詞語自動派生輕聲。

## 方案标识升级

本次统一方案英文标识；旧版用户升级前请阅读[方案标识迁移说明](docs/schema-id-migration.md)，尤其注意兰道／键道、兰拼／三拼的旧标识复用，先迁移个人补丁再重新部署。
