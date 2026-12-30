# 冰雪竹道与冰雪竹拼

两套方案共用 23×23 无调声韵布局。熟悉冰雪兰道的用户可选冰雪竹道，熟悉冰雪兰拼的用户可选冰雪竹拼。与冰雪柳道一样，分号和斜线都参与编码。冰雪柳道将声调合入韵码，竹系的第二键只表示韵母。

在完整包或主包叠加 extra 后，将 `snow_zhudao`、`snow_zhupin` 加入 `schema_list`，重新部署。选单里可搜 `zd` 或 `zp`。两套方案分别使用 `snow_zhudao_cde16cd0e256_sb1`、`snow_zhupin_cde16cd0e256_sb1` 学习库。沿用兰系的笔画反查与拆分资源。

## 怎么打

`zh`、`ch`、`sh` 分别在 K、分号、E，原声母 k 移到斜线，零声母 A／E／O 在 R。分号也打 ui、ü，斜线也打 uan、ün。独立输入 `d`、`l` 首选「的」「了」，连打分号或斜线不会追加尾字。三字及以上的补韵用大写键，分号和斜线的 Shift 键位分别是 `:` 和 `?`。

冰雪竹道的字母入口保留中文首选，按 `2` 选大写、`3` 选小写，例如 `cc2` 输入 `C`、`cc3` 输入 `c`。冰雪竹拼用空格选大写、`2` 选小写，例如 `cco` 加空格输入 `C`、`cco2` 输入 `c`。两套的零至十均为汉字首选、数字次选。声辅辅提示排在数字之后，竹道 `sv2` 输入 `3`，竹拼 `yi2` 输入 `1`。

| 输入目标 | 冰雪竹道 | 冰雪竹拼 |
| --- | --- | --- |
| 以、已 | `yfa`、`yfav` | `yf`、`yfu` |
| 一、乙 | `yf`、`yfaa` | `yi`、`yfua` |
| 高、搞、月、越 | `gz`、`gi`、`yk`、`ykv` | `go`、`gz`、`yk`、`yka` |
| 与、要、也 | `y;`、`yv`、`ya` | `y;`、`ya`、`yu` |
| 问题、发展、在此 | `wt`、`fk`、`zci` | `wt`、`fk`、`zcu` |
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

一简选定后，声辅选字同时考虑声韵桶内的替代字，再分配普通声韵二简。三类简词联合去重，先为审阅过的声声词、声声辅词保留归属，其他词优先分配声辅辅。两套各分配 115 个声辅字。冰雪竹道有 575 个声辅辅二字词，冰雪竹拼有 573 个二字词和 `toa`「他们自己」，`cou` 的候选主要是「×的」，保留空位。冰雪竹道二简和声声辅分别为 124、680 个，冰雪竹拼为 125、671 个。详见[机器审计](../config/shengbi-shortcuts.json)和[声辅字表](shengbi.md)。

按实际标准四码首选分流。冰雪竹道用 `eov`「实施」、`ruv`「人物」、`koo`「证实」、`;au`「初始」、`zii`「字幕」，原四码分别首选「事实」「任务」「正式」「出示」「字母」。冰雪竹拼用 `kua`「指导」、`rav`「人士」、`liv`「链接」，原四码分别首选「知道」「认识」「连接」。可用声辅顶一简拆打的「出发」「那个」「自从」不再占冰雪竹道的声辅辅位。

### C1 固顶复核

竹道的「搞」按扌首形放在 `gi`，让「高」取 `gz`，「刚」回到 `gm`，「岗」延长到 `gmi`。竹拼用点起笔的 `go` 输入「高」，「该」回到 `gk`，「改」延长到 `gku`。「一」改用一声 `yi`，数字 `1` 仍在第二候选，随后显示五个声辅辅提示。「约」改走 `yki`，「一个」可用 `yig` 拆打。两套保留「也」「要」的可顶声辅，「月」接替「越」的普通二简。竹道的「已」多打一辅，换取「以」三码首选。

两套把「问题」交给声声 `wt`，原来的「外套」分到竹道 `wtv`、竹拼 `wta`。竹拼的「发展」由 `fua` 转到 `fk`，腾出的声辅辅给「父母」，「复制」仍能用标准码 `fhkf` 首选。二简后可能需要空格，不能把少一个编码键直接算成省一次按键。竹道的「无限、支出、那时」和竹拼的「支出、实践」分别从「无线、指出、那是」和「指出、时间」的标准码桶分流。两套把「在此」放在声声辅，标准码 `zkcf` 仍首选「再次」。竹道的「自从」可用 `zu` 接 `c` 或标准码 `zfcd`，竹拼的「自此」保留标准码 `zfcf`。

### 「与」和「要」的前置机会

取独立成词、下一词首字符为汉字的次数，除以独立成词次数，估计后续有声母可顶出的比例。书面样本取 [UD Chinese GSDSimp](https://github.com/UniversalDependencies/UD_Chinese-GSDSimp) 训练集的分词，任务对话取 [CrossWOZ](https://github.com/thu-coai/CrossWOZ) 测试集双方消息，用 jieba 默认词典关闭 HMM 分词。保留句界与标点。两类样本分别为 3,997 句和 8,476 条消息。用冻结字频乘这一比例估计独立输入时的相对收益，未模拟长词切分、下一键及标点自动确认。

| 样本 | 与 | 要 | 与的加权机会 | 要的加权机会 |
| --- | ---: | ---: | ---: | ---: |
| 百科 | 378/391 | 63/63 | 98,082 | 577,690 |
| 任务对话 | 55/55 | 247/257 | 101,455 | 555,212 |

百科样本内「与」的原始机会更多。按通用字频，「与」的权重是 101,455，「要」是 577,690。即使「与」每次均可顶出，「要」只须超过 17.56% 就占优。竹拼 `yu` 还要与「也」竞争，其权重为 1,066,007。保留原声辅分工。

### 单字首选

按[隔离采集流程](character-first-choice.md)用 Windows 小狼毫 DLL、空学习库、顶功模式和规范表读音复核。冰雪竹道从 8,067 个首选字起步，通过 38 个只追加完整六码的换辅入口补齐，原有拆分码和短前缀保留。小狼毫 0.18.0 复核改动前的 `de088d80` 时有 5 个字未首选。本次为「蜾、黼、葺、鸷、𬀩」追加换辅入口，合计 43 条。例如「奄」可打 `ynvuai`。按冻结字频加权，以下均码只计算单字可首选的最短输入，不计确认、选重或组词。

| 方案 | 规范表读音可首选 | 超过六码 | 最长 | 加权均码 |
| --- | ---: | ---: | ---: | ---: |
| 冰雪竹道 | 8,105 | 0 | 6 | 1.528929 |
| 冰雪竹拼 | 8,105 | 359 | 10 | 1.528046 |

## 键频图

冰雪竹道和冰雪竹拼共用[日常主码图](zhu-keyboard-heat.svg)。在 [5500 字实测总榜](../reports/5500字_生产方案键频总榜.md)的 `6c43d611` 批次中，[冰雪竹道](benchmark-production-zhudao-5500-keyboard-heat.svg)共按键 9400 次，[冰雪竹拼](benchmark-production-zhupin-5500-keyboard-heat.svg)共按键 9488 次。两张全按键图分别计入各自的辅码、空格、Shift、标点和选重。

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
