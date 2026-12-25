# 原有五套方案升级与旧固顶迁移

## 升级前先核对

以下差异以上游 `ec256a5` 为基线。升级前先在旧版执行用户资料同步，再备份整个 Rime 用户目录，保留原方案包、个人补丁和词库。用同一来源、同一次发布的方案与公共文件一起部署。若旧补丁指定了笔画棱镜、拆分词典或整张按键表，请先在副本中核对下表。

| 方案 | 对既有用法的影响 | 升级时检查 |
| --- | --- | --- |
| 冰雪键道 | 二简和三码固顶重新分配。例如 `ba` 的固顶首项由「不能」变为「办」。 | 检查形辅、笔画反查和个人固顶。 |
| 冰雪三拼 | 一、二、三、四、轻声的调键从 `v i u o a` 变为 `i v u a o`。字母保留码也有变化。 | 按新调键核对旧码。当前 `zaa` 固顶「在建」，`zao` 固顶「资料」。 |
| 冰雪一拼 | 方括号默认用于以词定字。新增方案专属固顶。「不是、但是、还是、就是、于是」退出原有五个码位的次选，首项不变。 | 习惯方括号翻页时可用下文补丁。仅恢复翻页可在个人补丁的 `patch` 下设置 `key_binder/bracket_paging: true`。 |
| 冰雪四拼、冰雪清韵 | 部分「×是」词退出固顶表，专属固顶库名保持不变。 | 参照[自适应追加「是」](adaptive-append-shi.md)核对常用组合。 |

固顶表的首项只描述内置表。删除某个固顶码后，词典或其他输入路径仍可能提供该词。冰雪键道、冰雪三拼、冰雪一拼的 `menu/alternative_select_keys` 均由 `null` 改为 `_23890`。冰雪键道、冰雪三拼的半角标点配置将 `;`、`/` 分别映射到「的」「了」，`|`、`\` 分别映射到「；」「、」。

### 固顶表变化有多大

以下按上游 `ec256a5` 和本分支 `28fc17b4` 的内置表统计。按制表符读出编码和候选，同码多行取末行，与 `snow.table_from_tsv` 一致。首项变化只比较两版都存在的编码。退出固顶表的字词仍可能由普通词典提供，实机排序还会受到个人固顶和学习记录影响。

| 方案 | 旧编码数 | 新编码数 | 退出 | 新增 | 同码首项变化 | 仅后续候选变化 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 冰雪四拼 | 1328 | 1320 | 8 | 0 | 0 | 0 |
| 冰雪键道 | 2755 | 1172 | 1585 | 2 | 696 | 29 |
| 冰雪三拼 | 1098 | 1097 | 59 | 58 | 810 | 0 |
| 冰雪清韵 | 7984 | 7980 | 4 | 0 | 0 | 0 |
| 冰雪一拼 | 1425 | 1425 | 0 | 0 | 0 | 5 |

冰雪三拼两版的编码总数接近，但大量保留编码已换首项。例如 `zaa` 从「怎么着」变为「在建」，`zao` 从「怎么办」变为「资料」。旧固顶要逐码核对。边缘音节仍有完整输入路径，见[边缘音节实码](marginal-syllables.md)。

### 旧补丁引用的依赖

| 补丁所用方案 | 引用位置 | 旧值 | 新值 |
| --- | --- | --- | --- |
| 冰雪键道 | `stroke/prism` | `snow_jiandao_bihua` | `snow_landao_bihua` |
| 冰雪三拼 | `stroke/prism` | `snow_jiandao_bihua` | `snow_lanpin_bihua` |
| 冰雪三拼 | `translator/shape_mapping` | `radical_sanpin.txt` | `radical_sanpin_classic.txt` |
| 冰雪键道 | `translator/shape_elements` | `snow_jiandao_chaifen` | `snow_landao_chaifen` |

只在个人补丁实际覆盖这些字段时修改。若原有 `snow_jiandao_bihua.custom.yaml` 同时供两套方案使用，分别核对后将需要的设置合入 `snow_landao_bihua.custom.yaml` 和 `snow_lanpin_bihua.custom.yaml`。这些依赖还供其他方案使用，重新部署后也要核对受影响方案的笔画反查。主方案仍叫 `snow_jiandao` 和 `snow_sanpin`，请保持各自的主补丁文件名。

## 按方案恢复编辑键

以下可选补丁恢复所列快捷键，当前编码、标点、选重键、固顶和词库保持不变。默认不加载。

以冰雪键道为例，在 Rime 用户目录的 `snow_jiandao.custom.yaml` 中写入以下内容，再重新部署。已有 `patch` 时只合并其中的引用，避免重复定义。已有自定义 `key_binder/bindings` 时先核对，它会与本补丁的整张绑定表冲突。

```yaml
patch:
  __include: snow_upstream_keys:/snow_jiandao
```

| 方案 | 补丁文件 | 引用值 |
| --- | --- | --- |
| 冰雪四拼 | `snow_sipin.custom.yaml` | `snow_upstream_keys:/snow_sipin` |
| 冰雪键道 | `snow_jiandao.custom.yaml` | `snow_upstream_keys:/snow_jiandao` |
| 冰雪三拼 | `snow_sanpin.custom.yaml` | `snow_upstream_keys:/snow_sanpin` |
| 冰雪清韵 | `snow_qingyun.custom.yaml` | `snow_upstream_keys:/snow_qingyun` |
| 冰雪一拼 | `snow_yipin.custom.yaml` | `snow_upstream_keys:/snow_yipin` |

启用后，`Ctrl+J` 切换缓冲，`Ctrl+U` 切换 Unicode 注解，`Ctrl+B/F` 左右移动，`Ctrl+P/N` 上下选择，`Ctrl+Y/V` 翻页，`Ctrl+;` 固顶，`Ctrl+'` 加词。冰雪一拼的并击 `jio` 仍切换缓冲，方括号用于翻页。冰雪键道与冰雪清韵用 `Ctrl+T` 切换拆分。该配置关闭桌面浮窗按键，避免占用编辑键。移除引用、恢复原补丁后重新部署即可撤销。

### 编辑键补丁的边界

- 补丁会把 `Ctrl+Y` 和 `Ctrl+U` 交还翻页和 Unicode 注解。编码导航也会让出 `Ctrl+I`、`Ctrl+O`，后续行为由输入法和前端决定。数字字位导航与部首筛选保持不变。需要取消当前输入时可用 `Ctrl+G`，有候选时 `Ctrl+[` 可能先由固顶上移处理。
- 仅想停用桌面浮窗时，可在个人补丁的 `patch` 下将 `shortcuts/key` 和 `keymap/key` 分别设为 `""`。前者控制 `Ctrl+F`，后者控制冰雪四拼的 `e` 及冰雪键道、冰雪三拼的 `v`。单独停用浮窗不会把 `Ctrl+F` 改绑为右移。
- 仅使用编辑键补丁时，冰雪键道与冰雪三拼仍保留[四主码词长直选](word-length-selection.md)。中文普通输入段恰好四个主码且光标在末尾时，`<` 和 `>` 用于选词。要输入书名号，可先结束当前输入段再按标点键。冰雪四拼、冰雪一拼和冰雪清韵不使用这项直选。

### 分开恢复半角标点和书名号

冰雪键道、冰雪三拼可在各自的 `.custom.yaml` 中按需合并以下两项。两项均可单独使用，也可与前面的编辑键补丁放在同一个 `patch` 下。修改后重新部署。

```yaml
patch:
  punctuator/half_shape/+:
    __include: snow_upstream_keys:/half_shape
  word_length/disable_selection: true
```

- 仅保留 `punctuator/half_shape/+` 及其下的引用，半角模式下 `;`、`/`、`|` 分别输出「；」「/」「｜」。其他标点保持原设置，四主码词长直选仍生效。已有同名映射时请合并，避免重复定义。
- 仅保留 `word_length/disable_selection: true`，四主码时的 `<`、`>` 也交回标点处理，`;` 和 `/` 仍输入「的」「了」。此项适用于全部八套双拼，不要删除其他组件共用的 `word_length/layout`。
- 移除相应补丁并重新部署即可恢复默认行为。两项都不改变调键、候选顺序或个人固顶库。

## 从上游经典两套迁移手动固顶

冰雪键道、冰雪三拼的方案专属固顶库从原方案 ID 改为 `snow_jiandao_classic_sb1`、`snow_sanpin_classic_sb1`。不要重命名数据库目录。原固顶码可能已分给其他字词，尤其是冰雪三拼调键与字母保留码。冰雪四拼和冰雪清韵的专属库名未变，冰雪一拼在上游没有对应的专属固顶库。冰雪键道与冰雪兰道、冰雪三拼与冰雪兰拼共享的是 `snow_pinyin` 的拼音学习词频，各自按编码保存的手动固顶互相独立。下面的转换只处理手动固顶，不处理公共拼音学习词频。

1. 在旧版执行用户资料同步并备份。只选对应方案的文本快照，例如 `snow_sanpin.userdb.txt`。工具要求 UTF-8、旧版专属固顶的「编码、词条、c=… d=0 t=1」格式，拒绝未知格式。没有这样的快照时请保留原库，不要用普通词频导出代替。
2. 从仓库根目录执行下列第一条命令，路径换成自己的副本。用纯文本编辑器查看核对表，第一列初始为空，只为选中的记录填写新方案实际可用的目标字母码。最后一列是旧码在新版固顶表中的内容，方便辨认冲突。旧记录的取消和屏蔽状态不迁移。脚本不会推断调键或验证自选目标码能否在当前方案打出。
3. 第二条命令生成标准便携固顶文件。每个目标码的顺位为 1 到 18，缺位写作 `∅`。同码同位冲突或同码重复词会中止。两个命令都只创建新文件，拒绝覆盖已有文件。

```powershell
bun scripts/migrate-user-fixed.ts review snow_sanpin "D:\backup\snow_sanpin.userdb.txt" "D:\backup\review.tsv"
bun scripts/migrate-user-fixed.ts convert snow_sanpin "D:\backup\review.tsv" "D:\backup\snow_sanpin.user_fixed.tsv"
```

4. 先备份目标环境。在个人方案补丁的 `patch` 下设置 `translator/fixed_export_dir: "D:/backup"` 并部署，避免交换文件与实时镜像同名互相覆盖。在「固顶文件位置」确认箭头左侧为指定目录，选择「并集导入」，再触发「导入固顶」。导入前会备份当前增量，备份失败即中止。并集保留未列出的编码，**列出的每个码会按文件内容重设整槽**，要保留的原有候选也须列入。导入后逐码确认，再移除临时目录设置并部署。需要回滚时使用导入前备份恢复旧状态。

## 源码安装与测试配置

在与目标版本一致的 Git 工作树根目录运行以下命令。首次安装及切换版本后均应重建索引，避免沿用上一版已有的非空文件。

```sh
git submodule update --init deps/rime-radical-pinyin
bun install --cwd scripts --frozen-lockfile
bun scripts/prepare-runtime-assets.ts
```

- **从源码打包**　运行 `bun scripts/package-release.ts --output-dir=output/source-install`，将其中的 `snow-pinyin-full.zip` 解压到 Rime 用户目录。完整包包含十一套方案、部件反查和运行时索引。
- **软链开发**　运行 `bun scripts/link.ts link`。如果小狼毫已经把当前工作树作为用户目录，脚本会跳过同源文件，补齐部件反查依赖。软链和 `sync` 都会自动生成缺失或为空的索引。
- **Plum 安装**　配方安装源码中的方案、词典和 Lua 资源，并下载部件反查依赖。Plum 不执行索引生成脚本。将上面生成的 `lua/snow/brackets/`、`lua/snow/sbb_candidates/`、`lua/snow/connectors/` 和 `lua/snow/connector_firsts/` 复制到用户目录下的同名路径。缺少索引时，单字连接、声辅辅候选或大写连接等功能可能不完整。

在用户目录的 `default.custom.yaml` 中启用所需方案并重新部署。不要把 `spec/fixtures/default.yaml` 复制到用户目录。它只为隔离测试提供基础配置，直接把仓库根目录作为 Mira 的测试源不再等价于隔离部署。调试单个部署时，在 GitHub Actions 的「测试」工作流中指定方案和部署名，例如 `snow_sipin` 和 `popping`，工作流会准备独立配置并使用两个内核验证。
