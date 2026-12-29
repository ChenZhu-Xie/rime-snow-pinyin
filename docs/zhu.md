# 冰雪竹道与冰雪竹拼

两套方案共用 23×23 无调声韵布局。熟悉冰雪兰道的用户可选冰雪竹道，熟悉冰雪兰拼的用户可选冰雪竹拼。与冰雪柳道一样，分号和斜线都参与编码。冰雪柳道将声调合入韵码，竹系的第二键只表示韵母。

在完整包或主包叠加 extra 后，将 `snow_zhudao`、`snow_zhupin` 加入 `schema_list`，重新部署。选单里可搜 `zd` 或 `zp`。两套方案分别使用 `snow_zhudao_cde16cd0e256_sb1`、`snow_zhupin_cde16cd0e256_sb1` 学习库。沿用兰系的笔画反查与拆分资源。

## 怎么打

`zh`、`ch`、`sh` 分别在 K、分号、E，原声母 k 移到斜线，零声母 A／E／O 在 R。分号也打 ui、ü，斜线也打 uan、ün。独立输入 `d`、`l` 首选「的」「了」，连打分号或斜线不会追加尾字。三字及以上的补韵用大写键，分号和斜线的 Shift 键位分别是 `:` 和 `?`。

| 输入目标 | 冰雪竹道 | 冰雪竹拼 |
| --- | --- | --- |
| 吃、看 | `;`、`/` | `;`、`/` |
| 穿、亏、吹、款 | `;/`、`/;`、`;;`、`//` | 同左 |
| 吃法 | `;ffl` | `;ffl` |
| 可以 | `/ao` | `/ua` |
| 冰雪 | `btxk` 或 `btxkov` | `btxk` 或 `btxkiu` |
| 吹玻璃、穿山甲 | `;:bl`、`;?ej` | 同左 |
| 输入法、人工智能 | `erf`、`rgkn` | 同左 |
| 二／三／四字词补辅字位 | 形辅 `12/231/23` | 调辅 `12/213/41` |

![冰雪竹道](../lua/snow/keymaps/snow_zhudao.svg)

![冰雪竹拼](../lua/snow/keymaps/snow_zhupin.svg)

## 布局与固顶复核

[冻结映射](../config/shenyun-23x23-mapping.json)取自评测仓库 `research/config/untoned-2323-d1-ksl-mnemonic-pareto-ckt61-v7.json` 的 `cde16cd0e256 [C1]`。五辅按折横撇竖点为 `AVUIO`，一二三四轻为 `IVUAO`。按兰系相同的 399 个常用音节，独立声韵码由 355 个增至 388 个，涉及重码的音节由 87 个降到 22 个。按完整单字词典排除运行时兜底音节后，529 个位置中占用 393 个，留下 136 个声声空桶。

一简、声辅字、普通声韵字依次分配，声辅辅优先于声声和声声辅。两套各分配 115 个声辅字。冰雪竹道有 575 个声辅辅二字词，冰雪竹拼有 573 个二字词和 `toa`「他们自己」，`cou` 的候选主要是「×的」，保留空位。冰雪竹道二简和声声辅分别为 124、680 个，冰雪竹拼为 125、671 个。详见[机器审计](../config/shengbi-shortcuts.json)和[声辅字表](shengbi.md)。

按实际标准四码首选分流。冰雪竹道用 `eov`「实施」、`ruv`「人物」、`koo`「证实」、`;au`「初始」、`zii`「字幕」，原四码分别首选「事实」「任务」「正式」「出示」「字母」。冰雪竹拼用 `kua`「指导」、`rav`「人士」、`liv`「链接」，原四码分别首选「知道」「认识」「连接」。可用声辅顶一简拆打的「出发」「那个」「自从」不再占冰雪竹道的声辅辅位。

按[隔离采集流程](character-first-choice.md)用 Windows 小狼毫 DLL、空学习库、顶功模式和规范表读音复核。冰雪竹道从 8,067 个首选字起步，通过 38 个只追加完整六码的换辅入口补齐，原有拆分码和短前缀保留。例如「奄」可打 `ynvuai`。按冻结字频加权，以下均码只计算单字可首选的最短输入，不计确认、选重或组词。

| 方案 | 规范表读音可首选 | 超过六码 | 最长 | 加权均码 |
| --- | ---: | ---: | ---: | ---: |
| 冰雪竹道 | 8,105 | 0 | 6 | 1.529690 |
| 冰雪竹拼 | 8,105 | 359 | 10 | 1.531715 |

## 重建与验证

从仓库根目录依次运行。正式候选回归由 GitHub Actions 在两版内核上运行。

```sh
bun scripts/generate-layout-algebra.ts
bun scripts/check-pinyin-dict.ts
bun scripts/align-fixed-with-sipin.ts
bun scripts/generate-liandao-shortcut-owners.ts
bun scripts/generate-shengbi-doc.ts
bun scripts/audit-fixed-vocabulary.ts
bun scripts/generate-append-shi.ts
bun scripts/generate-brackets.ts
bun scripts/generate-sbb-candidates.ts
bun scripts/generate-keymaps.ts
bun test scripts/fixed-corpus/test/zhu.test.ts scripts/fixed-corpus/test/jiandao-toned.test.ts scripts/fixed-corpus/test/shengbi.test.ts
```
