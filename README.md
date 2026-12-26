# 冰雪拼音

> 优雅、高效、个性化的中文输入体验

冰雪拼音是一系列基于 [Rime](https://rime.im) 的中文输入方案，涵盖音码、音形码和形码，通过顶功、并击和个性化词频提升输入效率。

[使用文档](https://input.tansongchen.com) · [方案总览](https://input.tansongchen.com/snow) · [下载最新版](https://github.com/rimeinn/rime-snow-pinyin/releases/latest) · [QQ 群](https://qm.qq.com/q/vI6avK1YT6)

## 输入方案

以下五套为默认方案，点击名称查看教程。

| 方案 | 特点 | schema_id |
| --- | --- | --- |
| [冰雪四拼](https://input.tansongchen.com/snow4/) | 音码、主打词组、二三四码顶 | `snow_sipin` |
| [冰雪三拼](https://input.tansongchen.com/snow3/) | 音码、主打词组、三四码顶 | `snow_sanpin` |
| [冰雪一拼](https://input.tansongchen.com/snow1/) | 音形码、字词均衡、一码顶、并击 | `snow_yipin` |
| [冰雪键道](https://input.tansongchen.com/snow-jiandao/) | 音形码、字词均衡、三四码顶 | `snow_jiandao` |
| [冰雪清韵](https://input.tansongchen.com/snow-qingyun/) | 形码、主打单字、前缀码 | `snow_qingyun` |

### 番外方案

六套番外随安装包提供，按需在 `default.custom.yaml` 中启用。原五套的固顶、快捷键及默认方案列表保持不变。番外共用独立的学习词典 `snow_extra_pinyin`，个人固顶按方案保存。

| 方案 | 编码 | schema_id |
| --- | --- | --- |
| 冰雪兰道 | 21×21 双拼、形辅 | `snow_landao` |
| 冰雪兰拼 | 21×21 双拼、调辅 | `snow_lanpin` |
| 冰雪莲道 | 21×21 带调双拼、形辅 | `snow_liandao` |
| 冰雪鹤道 | 21×26 双拼、形辅 | `snow_hedao` |
| 冰雪鹤拼 | 21×26 双拼、调辅 | `snow_hepin` |
| 冰雪鹮道 | 21×26 带调双拼、形辅 | `snow_huandao` |

番外用 `Ctrl+B` 切换缓冲，`Ctrl+J` 和 `Ctrl+K` 移动候选，输入 `~~` 查看方案菜单。固顶导出使用 v2 格式，词内空格和百分号会转义，可导入 v1 文件。

## 下载安装

1. 安装所在平台的 Rime 前端，例如 Windows 小狼毫、macOS 或 Linux 小企鹅、iOS 或 Android 元书、Android 同文、HarmonyOS 超越输入法；下载入口见[使用文档](https://input.tansongchen.com/#下载安装)。
2. 从[发布页面](https://github.com/rimeinn/rime-snow-pinyin/releases/latest)下载 `snow-pinyin.zip`，解压到 Rime 用户文件夹，使 `snow_*.schema.yaml` 和 `lua/snow/` 直接位于其中。
3. 在 `default.custom.yaml` 的 `patch/schema_list` 中加入所需方案，执行「重新部署」，再从方案选单中选择。

例如，启用冰雪四拼和冰雪三拼：

```yaml
patch:
  schema_list:
    - schema: snow_sipin
    - schema: snow_sanpin
```

已有配置时，将设置合并到同一个 `patch` 下，并保留原来需要的方案。首次部署需等待大词库编译完成。

冰雪四拼、冰雪三拼和冰雪键道可用 `u` 引导部件全拼反查，例如输入 `uwangyan` 查「琰」（王＋炎），候选旁显示 `yan3`；冰雪清韵用反引号引导，例如 `` `wangyan ``。此入口同时保留原有笔画反查，冰雪清韵还可查拼音。部件词库来自 [rime-radical-pinyin](https://github.com/mirtlecn/rime-radical-pinyin)，发布包已包含所需文件。

### 从源码构建

安装包已经包含生成的索引。直接从 Git 检出时，先安装 [Bun](https://bun.sh/)，在仓库根目录运行以下命令。

```sh
git submodule update --init deps/rime-radical-pinyin
bun install --cwd scripts --frozen-lockfile
bun scripts/prepare-runtime-assets.ts
```

构建后使用本地 Plum 配方，或将根目录的 `snow_*.yaml`、`snow_*.fixed.txt`、`lua/snow/` 和子模块的 `radical_pinyin.{schema,dict}.yaml` 复制到 Rime 用户目录。直接从远程源仓库安装的 Plum 配方不含番外索引。使用 `bun scripts/link.ts link` 或 `sync` 会自动生成索引。

六套番外以方案 YAML 和固顶表为准。`scripts/data/connector-firsts.tsv` 保存连接首选，`shortcut-extras.tsv` 保存固顶表无法推导的简码和末位按键代价。两张表只有一列数据时三套 21×26 共用。后备连接词按通用和仅基础词典两类保存在 `connector-words.txt` 和 `connector-base-words.txt` 中。改动这些来源后须重新生成索引。

## 手机皮肤

从同一发布页面按所用输入法下载皮肤包，包含七组布局及亮暗配色：

| 前端 | 下载文件 | 使用方式 |
| --- | --- | --- |
| 同文（Android） | `snow-pinyin-skins-trime.zip` | 将所需 `.trime.yaml` 放入 Rime 用户文件夹，重新部署并选择主题 |
| 元书（iOS、Android） | `snow-pinyin-skins-hamster.zip` | 两个平台使用同一皮肤包，导入所需 `.cskin` 并启用 |

皮肤与输入方案需分别安装，布局应与方案匹配；这些触屏布局未提供冰雪一拼专用的并击键盘。布局预览、选择与导入说明见[手机皮肤](https://input.tansongchen.com/#手机皮肤)。

## 更新与个性化

更新前备份用户文件夹并执行 Rime 同步，再用新版方案包覆盖并重新部署。个人设置写入 `*.custom.yaml`，避免直接修改随安装包分发的文件；配置和自建词库需另行备份。

常见问题、补丁配置和数据同步见[使用文档](https://input.tansongchen.com/)，开发脚本与维护约定见 [AGENTS.md](AGENTS.md)。
