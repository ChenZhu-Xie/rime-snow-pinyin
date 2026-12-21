# 上游快捷键与旧固顶迁移

## 按方案恢复编辑键

以下补丁以 rimeinn/rime-snow-pinyin 的 ec256a5 为准。它只改所选方案的按键，保留当前布局、标点、候选和学习库。默认不加载。修改前先备份自己的补丁和用户目录。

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

## 从上游经典两套迁移手动固顶

冰雪键道、冰雪三拼的方案专属固顶库从原方案 ID 改为 `snow_jiandao_classic_sb1`、`snow_sanpin_classic_sb1`。不要重命名数据库目录。原固顶码可能已分给其他字词，尤其是冰雪三拼调键与字母保留码。冰雪四拼和冰雪清韵的专属库名未变，冰雪一拼在上游没有对应的专属固顶库。公共拼音学习词频不适用这个转换流程。

1. 在旧版执行用户资料同步并备份。只选对应方案的文本快照，例如 `snow_sanpin.userdb.txt`。工具要求 UTF-8、旧版专属固顶的「编码、词条、c=… d=0 t=1」格式，拒绝未知格式。没有这样的快照时请保留原库，不要用普通词频导出代替。
2. 从仓库根目录执行下列第一条命令，路径换成自己的副本。用纯文本编辑器查看核对表，第一列初始为空，只为选中的记录填写新方案实际可用的目标字母码。最后一列是旧码在新版固顶表中的内容，方便辨认冲突。旧记录的取消和屏蔽状态不迁移。脚本不会推断调键或验证自选目标码能否在当前方案打出。
3. 第二条命令生成标准便携固顶文件。每个目标码的顺位为 1 到 18，缺位写作 `∅`。同码同位冲突或同码重复词会中止。两个命令都只创建新文件，拒绝覆盖已有文件。

```powershell
bun scripts/migrate-user-fixed.ts review snow_sanpin "D:\backup\snow_sanpin.userdb.txt" "D:\backup\review.tsv"
bun scripts/migrate-user-fixed.ts convert snow_sanpin "D:\backup\review.tsv" "D:\backup\snow_sanpin.user_fixed.tsv"
```

4. 先备份目标环境。在个人方案补丁的 `patch` 下设置 `translator/fixed_export_dir: "D:/backup"` 并部署，避免交换文件与实时镜像同名互相覆盖。选择「并集导入」，再触发「导入固顶」。导入前会备份当前增量，备份失败即中止。并集保留未列出的编码，**列出的每个码会按文件内容重设整槽**，要保留的原有候选也须列入。导入后逐码确认，再移除临时目录设置并部署。需要回滚时使用导入前备份恢复旧状态。
