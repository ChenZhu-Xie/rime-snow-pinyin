# 冰雪蝉道

冰雪蝉道（`snow_chandao`）是冰雪鹮道的 23×30 带调扩域版。使用完整版或主包加 extra，在方案列表启用冰雪蝉道，重新部署后可在选单用 `cd` 查找。独立学习库是 `snow_chandao_col10_m11_d1_rp75`。

![冰雪蝉道键位图](../lua/snow/keymaps/snow_chandao.svg)

## 声韵和顶屏

冻结布局 [T2330-COL10-M11-D1-RP75](../config/snow-chandao-mapping.json) 来自 R11 的带调布局表，布局哈希为 `65d506a444d91596`。十个韵组各占一列，上排二、三声，中排四声，下排一声、轻声。声母 k、zh、sh、ch 分别在 `;`、`s`、`k`、`v`，a、e、o 起头的零声母用 `/`，y、w 保留。五辅按折横撇竖点为 AEUIO，按一二三四轻为 IEUAO，两序互映为 42310。

`,` 和 `.` 可以在第二、第四键作韵。当前段能完整译出时优先作韵。首键、连续按韵、补辅后或无法译出时，先确认已有候选，再按当前标点设置输出。分号与斜杠也参与声韵编码，不承担「的」「了」尾字直出。

| 输入 | 预期 |
| --- | --- |
| `t,`、`f.` | 天、飞 |
| `t,,`、`f..`、`t,.` | 天，、飞。、天。 |
| `jbt,`、`jbt,.` | 今天、今天。 |
| `r.` | 人。 |
| `/,`、`;.` | 安、亏 |
| `wM`、`b:` | 我们、不可 |
| `b[`、`bK` | 不是、不时 |
| `yy`、`yye` | 一样、原因 |

## 飞码与简码

单字用声韵加至多四形辅。二、三、四字词分别按 21、21、13 追加两辅，如「冰雪」`bcxoeo`、「输入法」`krfwue`、「人工智能」`rgsniu`。「输入法」打到 `krf` 即为首选，续打成 `krfw` 时首选是「输入服务」，「输入法」居第二。四声母后可大写续写长词，如「科学发展观」`;xfsG`。声辅声保留混合入口，如「输入法」`kufeoa`。没有单独的声辅字和声辅辅词区。

[大写连字](../lua/snow/keymaps/snow_chandao_connectors.png)使用本布局的 23 个声母键，Shift 加分号、斜杠对应 `:`、`?`。大写连字与 `[`、声声、声声辅按实际按键成本去重。529 个单声母大写连接的首选互异，也与方括号首选互斥。普通匹配字共 43 个，后备字只保留实际承担短连字首选的 17 个，每键合计最多 4 个。四键长连接保留自然首选，不用长入口扩充后备字。另见[大写略码](../lua/snow/keymaps/snow_chandao_abbreviations.png)。

- 研究表 1407 个带调音节占 626 桶，余 64 桶。运行词典按实际单字读音统计，余 53 桶，其中 50 个是声声空桶。声声空桶反向按 12 逐字各取两辅至六码。
- 一简、二简先分配。三级单字先锁定一万档，再用八千档、五千档分别补 27、69 个空位。31 个完整六码重码字可换辅到空位，原码仍可用。如「托」原码 `tmiuue`，补充入口 `tmuiue`。
- 声声固顶 50 词，声声辅固顶 249 词。`/fa` 的候选主要是专名、低频称谓，保留自然排序。字母用 26 个已有音节桶，保持大写第二、小写第三，如 `bm` 的「帮 B b」。

## ABA、ABAU 与补辅

A 代表 23 个声母键，B 代表五辅键，U 代表 30 个声韵键。第二键在二字词中作第一字韵母，在三、四字词中作第二字首辅。[混合入口](sbs.md)与标准码共用候选，补辅时不保证同一词始终排第一。

| 目标 | ABA | ABAU | 补一辅 | 补两辅 | 取辅顺序 |
| --- | --- | --- | --- | --- | --- |
| 学校 | `xox` | `xoxa` | `xoxae` | `xoxaeo` | 21 |
| 可以 | `;oy` | `;oyr` | `;oyra` | `;oyrae` | 21 |
| 输入法 | `kuf` | `kufe` | `kufeo` | `kufeoa` | 2123，含第二键 |
| 人工智能 | 与三字词共用前缀 | `resn` | `resni` | `resnia` | 214，含第二键 |

## 单字首选复核

按[单字采集流程](character-first-choice.md)在小狼毫 0.18.0 的隔离 DLL 环境关闭学习、开启顶功，对比本轮调整前后的最短首选码。使用冻结字频加权，均码不含确认、翻页和选重。共同字集只统计两版都有首选的字。另列连续拆打估算，假定下一字按声母键，一、二码另加一个确认空格，三至六码可顶，未模拟段尾和标点。

| 读音 | 可首选字数 | 共同字集加权均码 | 调整后全表均码 | 全表连续拆打估算 |
| --- | ---: | ---: | ---: | ---: |
| 规范表 | 8086 → 8105 | 1.513518 → 1.512577 | 1.512586 | 2.430222 |
| 词典全部 | 8093 → 8105 | 1.512512 → 1.511584 | 1.511593 | 2.429543 |

规范读音一至六码依次为 23、614、2206、3319、1664、279 字。二码 `bi`、`to`、`w.` 调整为「版、腿、微」，「板、铁、危」保留 `bie`、`toi`、`w.u`。利用「中、还、勒、哄」的其他首选入口，给「众、环、列、恒」补 `s;i`、`hie`、`lle`、`hpo`。另增 19 个换辅入口，31 个换辅均已核对空格确认上屏。大写连字、声辅声和声声辅简词不计入单字均码。四套混合辅序复算见[声辅声评测](sbs.md#混合辅序复算)。

## 5500 字实测

[最新批次](../reports/readme-5500-supplement.json)使用 `6c43d611` 的运行资源，按[十一场景口径](benchmark-5500-refresh.md)统计，独立回放 200 段全部通过。见[全按键键频图](benchmark-production-chandao-5500-keyboard-heat.svg)和[实测总榜](../reports/5500字_生产方案键频总榜.md)。旧批次 `233ff85f` 为 9477 键，本批次第三场景少 1 键。

| 汉字 | 总按键 | 每汉字按键 | 空格 | Shift | 选重 | 翻页 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5500 | 9476 | 1.72291 | 519 | 378 | 0 | 0 |

按场景顺序分别为 700、903、1022、796、845、744、855、877、876、929、929 键。语料 SHA-256 为 `352a1a5dfad308ef27d2f15efe58af226dd31ea8cc61ccb906a13df5dd57356c`。[历史复测](../reports/5500字_当前生产方案复测.md)中冰雪鹮道为 9321 键，两次评测的版本、布局和运行环境有差异，不能据此单独判断扩域的收益。

单方案复测时在 PowerShell 设置 `$env:BENCHMARK_CORPUS='mixed5500'`、`$env:BENCHMARK_PHYSICAL='1'`、`$env:BENCHMARK_SHORTEST='0'`，运行 `& scripts/experiments/benchmark-long-corpus.ps1 -Parallelism 1 -OutputBase output/cd5500-verified -Schemes chandao`，再用 `bun scripts/experiments/verify-long-replay.ts chandao output/cd5500-verified` 独立回放。符号连字按实际 Shift 键计数，回放保留词尾的 `?`。

## 重建与校验

通常直接使用仓库内的冻结映射。需要从原始研究仓库核对时，运行 `python scripts/experiments/import-chandao.py <benchmark 仓库路径>`，源文件及校验值见映射头部。以下命令在仓库根目录运行，生成脚本可加 `--check` 只读校验。

```sh
bun scripts/generate-chandao.ts
bun scripts/generate-letter-buckets.ts --chandao
bun scripts/align-fixed-with-sipin.ts --schema=snow_chandao
bun scripts/generate-chandao-swaps.ts
bun scripts/generate-connectors.ts --schema=snow_chandao
bun scripts/align-fixed-with-sipin.ts --schema=snow_chandao
bun scripts/generate-shortcut-owners.ts --schema=snow_chandao
bun scripts/generate-shenyun-hints.ts
bun scripts/generate-append-shi.ts --schema=snow_chandao
bun scripts/generate-easy-shortcuts.ts
bun scripts/generate-keymaps.ts
bun scripts/generate-desktop-shortcuts.ts
bun scripts/generate-keymap-covers.ts
bun scripts/check-pinyin-dict.ts
bun test ./scripts/fixed-corpus/test/chandao.test.ts
lua spec/chandao-punct.test.lua
```

改动单字分配后先更新换辅和连接索引，再用最新连字归属重算简词。真实候选由 GitHub Actions 运行双内核 Mira，覆盖[逐键用例](../spec/snow_chandao.test.yaml)和自动生成的连接、简码归属审计。
