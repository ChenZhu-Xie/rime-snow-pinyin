# 大写连接与普通简词的分配

冰雪鹤道、冰雪鹤拼、冰雪鹮道各有 21 个声母键和 21 个大写连接键。单声母加大写连接键共 441 个入口，计入 Shift 后每词三键。每套方案的 441 个首选互不重复，也不占用单字 `[` 的首选。两码核心加大写连接键需要四键，保留自然首选，允许与短入口重复。例如冰雪鹮道的 `cJ` 与 `coJ` 都可首选「曾经」。操作和对应键位见[大写连接](connector-trial.md)。

## 首选与让位

[连接字表](../config/connector-trial.json)定义匹配字桶、后备匹配字和默认追加字。[短连接首选](../config/connector-first-choices.json)保存审阅过的短入口和单字 `[` 首选。生成器按实际方案读音和角色核验可达性；大写短连接的指定词及后备匹配词须为合格二字词，词频至少五万。只有完整匹配落空才使用默认追加。

先分配短连接和单字 `[`，再安排普通 SS、SSB 等简词。两码核心的大写连接不参与独占分配。运行时按 `lua/snow/connector_firsts/` 恢复各入口首选，按 `lua/snow/shortcut_owners/` 判断普通简词让位。让位只调整顺序，保留候选和原始权重。除[易记快捷入口](easy-shortcuts.md)列出的例外，标准四码二字词及其补辅继续保留。

## 生成与验证

按下列顺序生成。连接索引分片和首选表由同一生成器重建，随安装包分发。归属表、固顶和空桶提示随代码提交。生成命令可分别追加 `--check` 验证已有产物。修改连接字表后还须更新[键位图](keymaps.md)。

```powershell
bun scripts/generate-connectors.ts
bun scripts/align-fixed-with-sipin.ts
bun scripts/generate-shortcut-owners.ts
bun scripts/generate-shenyun-hints.ts
bun scripts/generate-connector-doc.ts
bun scripts/audit-connector-allocation.ts
bun test ./scripts/connector-allocation.test.ts ./scripts/connector-shortcuts.test.ts ./scripts/generate-connectors.test.ts
lua spec/shortcut_priority.test.lua
lua spec/connector.test.lua
```

审计按方案核对非空入口、可见层、首选位置与普通简词交集。统计中的「别名」表示多个入口共用同一首选，包含不独占词语的长入口。真实候选排序、补辅和上屏由 GitHub Actions 双内核测试验证。
