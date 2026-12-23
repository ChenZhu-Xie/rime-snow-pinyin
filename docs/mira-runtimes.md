# 可核验的 Mira 双内核

十一套方案分别在两个真实内核上验证候选。版本差异、排序修复与定向回归见[兼容性说明](librime-legacy-compatibility.md)。

## 问题与替代方式

2026-12-08 复核发现上游 `latest` 中 `mira-rime1.13.1`、`mira-rime1.17` 的摘要同为 `f34343088419f4888f238ce705f1abbb4f9c807f6811a2e3bda51c66689413b5`。文件名不能作为实际内核版本证据。本仓库只修改自己的构建与测试，不覆盖上游资产。

版本锁位于 [mira-runtimes.json](../config/mira-runtimes.json)：

| 部分 | 精确版本／提交 |
| --- | --- |
| 旧内核 | librime 1.13.1，`1c23358157934bd6e6d6981f0c0164f05393b497` |
| 新内核 | librime 1.17.0，`33e78140250125871856cdc5b42ddc6a5fcd3cd4` |
| 测试器 | Mira `2de1926298536d78d803de6d07f3dbb4a1f51a3e` |
| Lua 插件 | librime-lua `68f9c364a2d25a04c7d4794981d7c796b05ab627` |
| Lua ABI | 两边统一 5.4，隔离内核版本变量 |

## 验证链

`.github/workflows/mira-runtime.yml` 在 GitHub Actions 的两个独立任务中从锁定提交构建；构建失败立即停止，不退回系统内核。每次 checkout 都核对实际 HEAD，Mira 链接构建前用 pkg-config 核对版本。

测试器只增加 `--runtime-info` 诊断入口，不改变原有按键、候选采集和 Lua 断言逻辑。它直接读取当前进程的 `RimeApi::get_version()`、已注册的 `lua` 模块及 Lua 状态中的 `_VERSION`，用动态符号定位实际 librime 路径。验证器要求库位于本任务的隔离目录，防止意外加载系统库。生成的 `manifest.json` 同时记录三个源码提交、二进制及内核库 SHA-256。动态链接时 Mira 文件本身允许相同，独立性要求针对实际加载的内核库。

构建后的比较任务要求两个版本均存在、版本及提交匹配、内核库哈希不同；只改二进制名字或内嵌标签不能通过。每个方案任务恢复缓存后再次验证实际进程、库路径和哈希，再运行候选用例；跨工作目录恢复只允许库绝对路径变化，其余证明字段必须相同。缓存按版本、平台和构建／锁文件内容隔离。

源码构建在 CI 内每版本一次，以两路编译限制构建内存；方案矩阵等待两个运行时及独立性比较通过后再开始。证明保存为该运行的 `mira-runtime-proof-1.13.1` 和 `mira-runtime-proof-1.17.0` 构件，并写入各任务摘要。

## 复跑与限制

手动运行「Build verified Mira cores」只检查双内核构建和证明；运行「测试」或「功能与词典检查」则继续验证实际方案。禁止在本机运行 Mira 的仓库约定不变；构建和运行时校验命令在操作文件或启动子进程之前检查 Linux 与 `GITHUB_ACTIONS=true`，本机只能执行身份验证器单元测试、工作流静态校验及纯 JSON 证据比较，实际构建和候选运行均由 Actions 完成。

单元测试覆盖错误内核版本、Lua ABI／模块、源码提交、外部库路径、缺失版本及相同内核哈希的拒绝行为。构建证明只能说明当前锁和构建产生的运行时；历史相同资产的候选结果不能补称为旧内核验证通过。

## 验证证据

[构建与独立性校验](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/48036815022)提供两个运行时的证明。首次矩阵、内核库摘要和上游对照样例保存在[研究快照](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/28bbd30cfce67f14027329d278610002eeaee734/docs/mira-runtimes.md)。
