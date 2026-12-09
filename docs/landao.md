# 冰雪兰道与冰雪兰拼的 10aaf1dda23f 布局

两套方案在四主码阶段支持 `<` 选择四字词首选、`>` 优先选五字及以上词并以二字词兜底；补韵大写不计主码，完整规则见[四主码词长直选](word-length-selection.md)。

两个生产方案共用冻结的 `10aaf1dda23f`（「雪拼音·WSX4 M41 · 10aaf1dda23f · 4对v7稳健辅序」）无调 21×21 声韵布局，替换原 `UED-3158ce08b5bc`。声母、韵母和辅序均来自用户指定的 `shuangpin-layout-benchmark/a7_CKT_R11.html`（SHA-256 `438fcc8db3a24ef3000b3fd18f541436b081d254cfa14261e396345418ccaf46`）内嵌 payload；不是只替换方案名称或键位图。

来源分支为 `main`，提交为 `4741e73ee92fe7ec90a6556182afd9d8497c9440`。仓库保留 [421 音节原始码表与语义合同](shenyun-10aaf1dda23f-source.json)、[生产配置](../config/shenyun-21x21-mapping.json)和[扩展映射](shenyun-10aaf1dda23f-mapping.json)，后续生成与 CI 不依赖本机 HTML。

声母沿用与冰雪莲道同源的 WSX4 底盘：位移为 `p→C`、`k→S`，翘舌声母为 `zh→K`、`ch→P`、`sh→E`；`A/E/O` 共用 `R`，`W/Y` 使用原键。五辅保持形义序「折横撇竖点」`AVUIO`、声调序「一二三四轻」`IVUAO`，按形义序观察声调为 `42310`。

冰雪兰道采用纯形辅序 `12/231/23`，冰雪兰拼采用调辅序 `12/213/21`。这是页面 CKT 6.1 v7 稳健筛选给出的各自生产辅序（冰雪兰拼四字词辅序由 `23` 调整为 `21`）。二字词最多两辅，三字词最多三辅，四字词最多两辅；声声空桶仍按二字词标准辅序的反序逐字取两辅，最多六码。字位导航同步使用新辅序。

| 范围 | UED-3158ce08b5bc 布局 | 10aaf1dda23f 布局 |
| --- | --- | --- |
| Common399 唯一码／重码桶／静态空码 | 351／48／90 | 355／43／86 |
| 416 扩展音节唯一码／重码桶／静态空码 | 360／55／81 | 364／51／77 |
| 当前系统单字词频大于 1 的运行时空桶 | 87 | 83 |
| 二简词／声声辅简词（兰道；兰拼） | 81／— | 83／205；83／196 |

Common399 与扩展域不同于运行时空桶：运行时忽略词频为 0 或 1 的大字集兜底读音。`qz`、`zq` 在新布局中继续为空。两套方案均采用 105 个声辅单字（冰雪兰道取首位形辅，冰雪兰拼取一至四声、轻声键在轻声字和点起笔字间联合择优）与 SS／SSB／SBB 联合唯一去重的二字简词：三键以内的声声入口回收属于其他简码的重复简词，确保各简码路径字词交集为空，无合适候选的槽位留空不强填；一简字与声辅字在其他单字路径让位，简词仅在声声空桶四码及更长补辅路径让位，标准四码二字词及其补辅保留。规则与完整字表见[声笔字](shengbi.md)；字母继续沿用共享 `c` 列及 `x` 载体（冰雪兰道维持汉字／词首选、大写第二、小写第三；冰雪兰拼追加轻声键 `o` 并在 7 个空桶字母位 `pco/fco/zco/rco/wco/yco/xwo` 隔离声声辅竞争），数字按对应汉字的新音码生成。部件提示、自适应「×是」表、简码归属表、README、桌面 SVG 和移动端 PNG 与声韵配置同步。

固定编码用户词典现分别为 `snow_landao_10aaf1dda23f_sb1` 和 `snow_lanpin_10aaf1dda23f_sb1`，旧库保留，避免旧布局记录污染新音码与声笔字。原生拼音词典学习仍共用 `snow_pinyin`。冰雪莲道按自己的带调音码独立维护，不受本次迁移影响。

部首音码也按方案隔离：冰雪兰拼使用从现行布局生成的 `radical_sanpin.txt`，经典冰雪三拼使用从自身代数生成的 `radical_sanpin_classic.txt`。不能因为历史文件名相同而共用已迁移的声韵表；例如口部首在兰拼使用 `s`，经典三拼仍使用 `k`，竹部首分别为 `k`、`q`。两份表由同一生成器维护，并逐项核对全部 201 个部首。

兰拼的字母伪音节在汉字简拼与去调派生之后才转换，确保 `gc` 只查询汉字，`gco` 才提供 `G/g`；普通汉字的简拼、去调及带调入口保留。性能用例的整句和词长直选也须按当前布局重编码，不能只迁移单词场景。

所有支持 `;` 上屏当前文本并追加「的」的方案，一级简码 `d` 均首选「都」：冰雪四拼、冰雪兰道、冰雪兰拼、冰雪键道、冰雪三拼、冰雪莲道、冰雪鹤道、冰雪鹤拼和冰雪鹮道。

本地验证命令：

```powershell
bun scripts/generate-layout-algebra.ts --check
bun scripts/生成神韵映射.ts --check
bun scripts/生成神韵固顶词.ts --check
bun scripts/align-fixed-with-sipin.ts --check
bun scripts/generate-liandao-shortcut-owners.ts --check
bun scripts/generate-shengbi-doc.ts --check
bun scripts/generate-radical-codes.ts --check
bun scripts/generate-append-shi.ts --check
bun scripts/生成三拼简词.ts --check
bun scripts/验证神韵双拼.ts
bun scripts/check-pinyin-dict.ts
bun scripts/generate-keymaps.ts --check
bun run --cwd scripts benchmark:comparison:check
bun scripts/更新神韵README.ts --check
bun run --cwd scripts test:corpus
```

真实候选与性能由推送后的 GitHub Actions 验证，功能用例同时覆盖 librime 1.13.1 和 1.17。本机不运行 Mira。确认验证通过后，小狼毫重新部署即可使用新布局；软链安装无需复制或同步仓库文件。

冰雪兰道的一级简码 `l` 保持为「来」，与 `/` 的独立「了」及尾字追加分工；「了」仍可走正常音节编码，不再重复占用一简。对应单字固顶由生成器顺移，避免「来」同时占用一码和两码首选。冰雪一拼的 `;/` 为标点，不套用这项规则。
