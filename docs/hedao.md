# 冰雪鹤道与冰雪鹤拼的 FINAL_M2_D2_CGX 布局

独立鼻音与 `ê` 的原读音入口、二码「嗯」及完整编码见[特殊音节输入](marginal-syllables.md)。

![冰雪鹤道](../lua/snow/keymaps/snow_hedao.svg)

![冰雪鹤拼](../lua/snow/keymaps/snow_hepin.svg)

两套方案支持四声母长词补全、以大写声母显式续写第五字及以后，以及四主码阶段的 `<`／`>` 词长直选；操作和触发边界见[四主码词长直选](word-length-selection.md)。

两套方案与冰雪鹮道共用 [SBS 声辅声混合入口](sbs.md)：二字词可在「声₁韵₁声₂」三码选词，三字词新增 `2123` 辅序、四字词新增 `214` 辅序，均可继续补至六码；标准入口的原辅序保持独立。

两个生产方案共用 `FINAL_M2_D2_CGX`「冰雪神韵·21×26 FINAL_M2_D2_CGX · v7稳健辅序」。本次从 `shuangpin-layout-benchmark`（`main` 提交 `73616aad`）冻结声韵映射与 CKT 6.1 v7 稳健辅序；不改动冰雪兰道／冰雪兰拼的 UED 布局、冰雪莲道、冰雪鹮道或其他方案。

活动映射见[生产配置](../config/shenyun-21x26-mapping.json)，冻结的 399 音节原码表及来源摘要见[冻结来源](shenyun-final-m2-d2-cgx-source.json)，扩展读音见[完整映射](shenyun-final-m2-d2-cgx-mapping.json)。来源摘要包含来源提交、配置 SHA-256、HTML SHA-256 和原始码表摘要，CI 不需要访问本机 HTML。

声母 `q→F`、`x→Y`（普通声母 `s` 回归 `S` 键，`D=2`），翘舌声母 `zh→Q`、`ch→X`、`sh→V`；零声母载体为 `A/E/O→J`、`W→Y`、`Y/YU→W`。韵母使用完整 26 键（保持原 9 个韵母配对不拆，`V=2`），详见配置和[键位图](shenyun-final-m2-d2-cgx-keyboard.svg)。五辅保持形义序「折横撇竖点」`AEUIO`、声调序「一二三四轻」`IEUAO`，满足 `42310` 语义往返不变量。

冰雪鹤道继续使用键道形辅，二／三／四字词辅序为 `12/12/24`；冰雪鹤拼继续使用声调与笔画，词语调辅序更新为 CKT 6.1 v7 稳健最优 `21/12/21`；五字及以上显式长词统一按末两字 `PL`（倒数第二字、末字）追加最多两辅。声声空桶按二字词标准辅序的反序逐字取两辅至六码（鹤道 `21` 反序取形辅 `2211`、鹤拼 `12` 反序取调笔 `1122`，显示时字位下标紧跟各待补字母）；鹤道单字最多四辅，鹤拼单字可在声调后继续追加完整笔画；四码顶、缓冲、学习、反查、大写与 `]` 连字、统一二字简码分工（各路径交集为空）沿用当前实现。两个固定编码用户词典隔离为 `snow_shenyun_shape_final_m2_d2_cgx`、`snow_shenyun_tone_final_m2_d2_cgx`；公共拼音学习仍使用 `snow_pinyin`。

## 迁移前后审计

| 口径 | 迁移前 RC26 | 迁移后 FINAL_M2_D2_CGX |
| --- | ---: | ---: |
| Common399 唯一码／重码桶 | 399／0 | 399／0 |
| Common399 静态空码 | 147 | 147 |
| 扩展音节唯一码（旧416／现421音节） | 413 | 413 |
| 扩展域重码桶／受影响音节 | 3／6 | 7／15 |
| 运行时 AU 空桶 | 142 | 141 |
| 运行时 AA／AB 空桶 | 129／13 | 131／10 |
| 普通声母／元音位移 D／V | 3／1 | 2／2 |

静态映射与运行时空桶使用不同口径。运行时只看系统词典，忽略词频为 0 或 1 的大字集兜底读音，不计个人学习。`FINAL_M2_D2_CGX` 的 `qz`、`zq` 均为空桶。字母只借用占用桶，汉字仍为首选（无合格通用汉字的桶以 `∅` 透传原生首选），大写／小写为第二／三选；共同尾键为 `n`，`D/X/Y` 例外为 `db/xk/yj`。当前两份固顶表保留 21 个一简和 26 个字母入口；二码单字、二简词、声声辅简词及三级单字均先通过通用白名单并与大写／`[` 连接词统一去重，不强求满表，现行数量见[通用固顶审计](../reports/通用固顶词汇审计.md)，动态短路径边界见[短路径归属](shortcut-ownership.md)。

## 三级单字固顶

冰雪鹤道经逐字复测在 `xri` 补入「串」，其余同桶字保留原有最短首选长度。完整形辅补位和冰雪鹤拼调笔排序结果见[八套双拼单字效率复核](../reports/shuangpin-character-efficiency.md)。

三级形辅单字按本方案实际音码与第一形辅分桶，先保留较短单字入口，再以当前读音常用度和有限的广泛搭配偏好选字。现行布局独立选择，低频桶不强填；撤销固顶不删除词典候选。具体门槛、去重及验证见[单字固顶选字原则](fixed-candidates.md)。

## 生成与验证

```powershell
bun scripts/generate-layout-algebra.ts
bun scripts/生成神韵映射.ts
bun scripts/generate-letter-buckets.ts
bun scripts/generate-connectors.ts --schema=snow_hedao
bun scripts/generate-connectors.ts --schema=snow_hepin
bun scripts/align-fixed-with-sipin.ts
bun scripts/generate-shortcut-owners.ts
bun scripts/generate-shenyun-letters.ts --check
bun scripts/generate-shenyun-hints.ts
bun scripts/generate-keymaps.ts
bun scripts/导出神韵热力图.ts '<a7_CKT_R11.html 的路径>' --21x26
bun scripts/生成神韵对比.ts
bun scripts/更新神韵README.ts
bun scripts/check-pinyin-dict.ts
bun run --cwd scripts test:corpus
bun run --cwd scripts typecheck
cargo test --manifest-path tools/keymap-helper/Cargo.toml
bun scripts/generate-skins.ts output/final-m2-d2-cgx/skins
```

生成器核对冻结来源码表摘要和全部 Common399 编码，回归再从两份实际 schema 展开代数，核对 399 个音节的全部五调。真实候选只在推送后的 GitHub Actions 中验证，同时覆盖 librime 1.13.1 和 1.17；本机不运行 Mira。功能与性能验证通过后重新部署即可生效，软链安装无需另外复制文件。

候选索引由 `bun scripts/prepare-runtime-assets.ts` 从生产词典重建，安装包、软链、测试暂存及性能采集共用该入口。
