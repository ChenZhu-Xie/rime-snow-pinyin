# 冰雪莲道

独立鼻音与 `ê` 的原读音入口、二码「嗯」及完整编码见[特殊音节输入](marginal-syllables.md)。

![冰雪莲道](../lua/snow/keymaps/snow_liandao.svg)

冰雪莲道（`snow_liandao`）使用冻结的 `T2121-WSX4-G8-M15-NV-QR`「21×21 WSX四列 · n/v联动 QR型」布局，替换 `CR-REF-7e650f7a4c`。声调合入双拼第二码，后续只补形笔辅；顶功、缓冲造词、部件与笔画反查、大写补韵、尾字键和候选处理继续沿用冰雪兰道，简码分配按新音码独立重算。

## 冻结来源

来源为用户指定的 `shuangpin-layout-benchmark/a7_CKT_R11.html` 实际发布记录，导入时仓库提交为 `73616aad9c436a0ac0aa15af5588d040f136d6e8`，布局内部 ID 为 `WSX4-LOCAL-3adc870fdde4`。原始配置为 `research/config/toned-2121-wsx4-nv-qr.json`，发布审计为 `research/notes/2026-12-08-wsx4-nv-qr-r11-publication.json`。本仓库保存[原始码表与来源摘要](liandao-wsx4-source.json)、[生产配置](../config/snow-jiandao-toned-mapping.json)及[分步迁移记录](liandao-wsx4-migration.md)；日常生成和 CI 不依赖外部仓库或本机 HTML。

普通声母的位移为 `k→S`、`p→C`，翘舌声母为 `zh/ch/sh→K/P/E`；A/E/O 零声母统一用 R，W/Y 保留原键。研究记忆口径 lower/guard 为 `15/20`，普通声母位移 D 为 `2`。页面发布的纯形辅序为 `21/231/14`，与替换前相同；CKT v6.1 v7 为 `9.104904989764613`，这是指定页面的标准码模型成绩，不能替代本地方案的真实候选与延迟验证。

## 带调布局

四声走上排，二、三声走中排，一声和轻声走下排。拼音先还原 `iu/ui/un` 为 `iou/uei/uen`，还原 y/w 的完整韵母及 j/q/x 的 ü；同一韵组中的韵母共用相应声调区的键，不追加独立调辅。

| 韵组 | 所含韵母 | 四声 | 二、三声 | 一声、轻声 |
| --- | --- | --- | --- | --- |
| a/ou | a、ia、ua、ou、iou | W | S | X |
| ao/eng/er/ü | ao、iao、eng、ueng、er、ü | E | D | C |
| i | i | T | G | B |
| ai/ang | ai、uai、ang、iang、uang | Y | H | N |
| en/n/ng/o/ong | en、in、ing、uen、ün、o、io、uo、ong、iong | Q | K | M |
| e/ei | e、ie、üe、ei、uei | P | L | Z |
| u | u | W | J | B |
| an | an、ian、uan、üan | R | F | N |

例如「冰」`bing1→bm`、「雪」`xue3→xl`、「拼」`pin1→cm`、「测试」`ce4 shi4→cpet`。「掐」与「秋」均为 `qx`，此处固顶「秋」；「枪」与「千」均为 `qn`，固顶「千」；字母 I/i 占 `xl` 第二、三位，首位为「写」。

| 占桶口径 | 替换前 CR-REF | 当前 WSX |
| --- | ---: | ---: |
| 1407 个研究读音占用桶 | 433 | 426 |
| 研究读音重码桶 | 392 | 378 |
| 研究读音静态空桶 | 8 | 15 |
| 本地运行时声声空桶 | 7 | 13 |

研究读音和本地词典的口径不同。运行时使用 `vacancy.lua` 的整组低频兜底音节表，不按单条读音频率判空。当前运行时空桶为 `fg/ft/gg/gt/hg/ht/jj/qj/rg/wg/wt/xj/yj`；其中 `ft` 没有合适通用固顶词，仍保留声声查询。实际音节占用桶和全部 26 个字母入口不回收为声声桶。旧版 `rf`、`sg` 等已被音节占用，不能继续按旧声声码输入。

## 形辅、简码与候选分工

五辅按「折、横、撇、竖、点」为 `AVUIO`，对应调序 `IVUAO`，保持 `42310` 语义。纯形笔辅继续使用 `radical_jiandao.txt` 和冰雪兰道拆分词典。

| 词长 | 标准主码 | 形辅顺序 | 标准最长码 |
| --- | --- | --- | --- |
| 单字 | 声韵两码（已含调） | 本字前四辅 | 6 |
| 二字 | 两字各取声韵 | `21`，各取首辅 | 6 |
| 三字 | 三字各取声母 | `231`，各取首辅 | 6 |
| 四字 | 四字各取声母 | `14`，各取首辅 | 6 |
| 五字及以上 | 首四字小写声母＋后续大写声母 | `PL`（倒数第二字、末字），各取首辅 | N+2 |

「冰雪」为 `bmxlvo`（雪 v、冰 o）；「输入法」为 `erfuav`（入 u、法 a、输 v）；「人工智能」为 `rgknia`（人 i、能 a）。三字词最多三辅，四字词最多两辅；达到上限后继续按形辅不增长编码。

声声空桶按标准二字词辅序 `21` 的反序 `12`，先连续取第一字两辅，再连续取第二字两辅，最多六码。例如「如果」为 `rg→rga→rgau→rgaui→rgauia`（如 au、果 ia）。`rg` 固顶「如果」，`rgi` 固顶「若干」；为了简码归属唯一，「如果」不再出现在其他三键声声入口，四码以上的补辅路径继续保留并让位。

各级单字固顶、一简字与 105 个声辅字互不重复；数字别名跟随已有最短固顶，不能让数字汉字重复占声韵位和补辅位。声声 SS、声声辅 SSB、声辅辅 SBB 联合去重：先分 SBB 再分 SS／SSB，当前 SS 为 13 个、SSB 为 65 个、SBB 为 525 个，声辅辅采用通用二字词，未分配 0 槽。分配仍遵守通用字词白名单和频率门槛，完整表见[声笔字](shengbi.md)及[机器审计](../config/shengbi-shortcuts.json)。

一简字和声辅字在其他单字路径让出首位并保留候选。三键以内的声声简词回收属于其他简码的重复路径；更长声声补辅路径只让位并保留，普通四码二字词及其补辅继续可用。比如 `hav` 的「合法」仍可走标准 `hlfs`、`hlfsai`。用户自定义固顶仍可覆盖默认规则。首选后置会让已经在较短码首选的字词让出更长码首位，因此目标已为首选时应直接上屏。

固定编码用户词典改为 `snow_liandao_wsx4_nv_qr_sb1`；旧库保留，防止旧物理码的学习记录串入新布局。原生 `snow_pinyin` 用户词频继续沿用。

## 大写、连字、英数与反查

前三个声母后可用大写第二码补韵，例如「输入法」`eBrWfS`；已有四个小写主码后，大写声母接续下一个字。大写不计为额外主码，`rgkn` 与 `rKgMkTn` 均可用 `<` 选择「人工智能」；`sxfk` 可用 `>` 优先选择五字以上词「科学发展观」。规则见[四主码词长直选](word-length-selection.md)。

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

候选测试为 `spec/snow_liandao.test.yaml`，按部署隔离学习状态；纯 Lua 回归为 `spec/jiandao-toned-shape.test.lua` 和 `spec/liandao-shortcuts.test.lua`。候选审计另外穷举 2667 个物理入口并逐项检查全部 557 个已分配二字简词的首选归属。真实候选必须由 GitHub Actions 在 librime 1.13.1／1.17 上验证；延迟门禁还需至少 200 轮的真实运行。禁止在本机运行 Mira。

最初用户要求逐步提交但不推送，随后已授权 push 并运行 Actions。真实候选迁移修复、碰撞与简词归属审计和完整延迟结果见[布局迁移 Actions 验收](layout-migration-ci.md)。旧命名资产重复的问题已改为独立源码构建；完成兼容与测试合同修正后，莲道的真实 librime 1.13.1／1.17.0 候选均通过，见[旧内核兼容性验收](librime-legacy-compatibility.md)。5000／5500 字实测尚未重跑；页面模型指标与 2149 击键日常键频已同步，旧 CR-REF 实测图仍明确标为旧布局。小狼毫重新部署即可加载修改；软链安装无需复制或同步文件。

候选索引由 `bun scripts/prepare-runtime-assets.ts` 从生产词典重建，安装包、软链、测试暂存及性能采集共用该入口。
