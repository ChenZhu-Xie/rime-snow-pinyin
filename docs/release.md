# 发布与安装包

发布由 [release.yml](../.github/workflows/release.yml) 执行，必须通过十五套方案的双内核功能门禁、性能门禁和桌面键位图 helper 构建。

## 通用包

- `snow-pinyin.zip`：原有五套方案、公共词典、反查依赖、共享 Lua 运行库和三平台桌面 helper，可独立安装。
- `snow-pinyin-extra.zip`：冰雪兰拼、冰雪兰道、冰雪鹤拼、冰雪鹤道、冰雪莲道、冰雪柳道、冰雪竹道、冰雪竹拼、冰雪鹮道、冰雪蝉道及专用配置、固顶、索引和键位图。先安装同一轮发布的主包，再解压 extra 到同一个 Rime 用户目录，加入所需方案并重新部署。
- `snow-pinyin-full.zip`：主包与 extra 的完整合并，包含全部十五套方案及公共依赖，可独立安装。元书用户直接下载或导入这一份 ZIP，选择导入后的方案目录，启用所需方案并重新部署，无需依次导入两包。

三个 ZIP 均直接以方案文件和 `lua/` 为根目录，没有额外包装目录。extra 与主包没有重名文件，也不复制公共大词典或 Lua 运行库；不能单独安装，不能假定能叠加到任意旧版上游包。元书分别导入两个 ZIP 不保证自动合并，手机用户优先使用完整版。经典冰雪键道、冰雪三拼共用的两份笔画棱镜虽然带 `snow_landao`／`snow_lanpin` 前缀，仍随主包提供。依赖按 YAML 引用展开，不只按文件名前缀拆分。

## 皮肤、预览与鸿蒙

`snow-pinyin-skins-hamster.zip`、`snow-pinyin-skins-trime.zip`、`snow-pinyin-skins-chaoyue.zip` 分别提供元书、同文、超越皮肤，各含十组布局、亮暗配色、九宫格与十份键位图。超越合集内为十份可独立导入的主题 ZIP，详见[鸿蒙皮肤](chaoyue-skins.md)。皮肤不携带方案或公共词典，不分主包与番外包。

`snow-pinyin-build.zip` 是合并全部方案的网页预览编译包，保留笔画反查，排除腾讯扩展词库、备用候选表和桌面原生程序。鸿蒙超越通过应用注册文件安装专用包，不能使用普通 ZIP 的叠加安装方式，因此 `snow-pinyin-chaoyue.zip` 保持十五套方案的完整包，并继续通过双内核及缺分包源码兜底验证。

## 本地检查

```powershell
bun install --cwd scripts --frozen-lockfile
bun scripts/prepare-runtime-assets.ts
bun test ./scripts/package-release.test.ts ./scripts/package-chaoyue.test.ts ./scripts/publish-gitee-release.test.ts ./scripts/workflows.test.ts
bun scripts/package-release.ts
```

本地产物位于忽略的 `output/release-packages/`。正式发布使用 `--require-helpers --output-dir=.`，要求 CI 矩阵提供 Windows、macOS、Linux helper、Windows 启动 DLL 和固顶目录查询 DLL。打包器确认五个文件均非空后，在主包与完整版的 `lua/snow/bin/` 加入 `desktop-v4.enabled`。不带桌面程序的试包、网页版、鸿蒙包和 extra 不提供该标记。本地试包不替代正式附件。

`lua/snow/brackets/*.txt`、`lua/snow/connectors/*.txt` 是从已跟踪词典和生成器重建的运行时索引，在 `send` 只随安装包分发，不进入 Git；`main` 保留原有索引快照。`link.ts`、测试暂存、鸿蒙打包和性能采集会在缺失或文件为空时生成相应索引。主包和完整版按所含方案检查固顶表、共享 Lua 组件、运行时索引及 YAML 依赖，缺件或空文件会中止打包。上传前要求八个 ZIP 都是非空的普通文件。修改词典或生成规则后显式重跑生成命令，CI 的 `--check` 检查保证其与当前配置一致。下载源码后手动部署前也须先生成索引。

版本号只由 `bun scripts/version.ts <版本>` 更新。发布前获取上游标签，沿用上游最新标签，不独立递增。发布仅推送本 fork 的 GitHub 与 Gitee；每次推送前运行 `git swap auto`，使用显式 SSH URL，推送后确认两端提交一致。正式发布应逐项下载两端八个附件并核对哈希。

每次发布或补传完整版后，在本机固定保留 `output/release-packages/snow-pinyin-full.zip`，作为最新正式完整版的唯一副本。CI 发布也要将正式附件下载回本机；确认新包与 GitHub、Gitee 两端的 SHA-256 一致后，用新包替换旧包，清理本次临时 full 副本，不保留带日期或版本后缀的历史完整版。新包下载或核验失败时保留旧包，排除故障后再替换。

旧发布 ZIP、试包、编译包、皮肤包、构建中间包及下载校验副本不作长期归档，热盘和冷盘使用同一保留原则；历史阶段以 Git 源码、依赖版本、构建脚本及必要的未提交补丁恢复。清理前先识别并保护最近提交及 CI 对应的本地产物，优先按发布附件及其内部主题包的 SHA-256 确认归属，不只比较文件名或日期；源码快照、语料、用户备份和实验原始证据另行判断。已封存批次中的发布 ZIP 按明确清理范围移除，原始封存证据保留，新增有效清单与删除回执，见 [2026-12-18 清理记录](release-zip-cleanup-20261218.md)。

当前发布物也按 SHA-256 去重，每种内容只留一份，优先保留主仓库中的规范副本；其他工作树、临时生成目录和校验下载目录中的相同 ZIP 可以移除。完整皮肤合集与供单款导入的主题 ZIP 用途不同，可以各留一份。

## 双端 CI 发布

标签推送及手动指定 `release_tag` 的发布流程均将同一批八个 ZIP 上传到 GitHub `ChenZhu-Xie/rime-snow-pinyin` 与 Gitee `xie-chenzhu/rime-snow-pinyin`，其中包含新增的完整版。GitHub 仍使用工作流自带的 `GITHUB_TOKEN`；Gitee 使用本 fork 的 Actions secret `GITEE_TOKEN`，需具备目标仓库 Release 与附件的读写权限。未配置时发布明确失败，不静默跳过 Gitee。

发布工作流默认只有仓库内容读取权限，仅 `build` 任务可写 GitHub Release。上传前核对八个 ZIP 的文件名和大小，保留 `release-packages-<构建提交 SHA>` 构件，内含同批 ZIP、`release-source.txt` 和 `release-sha256.txt`。独立的 `mirror` 任务从同一次运行下载该构件，核对构建提交和 SHA-256 后，仅在同步步骤使用 `GITEE_TOKEN`。

若 GitHub 已发布而 Gitee 同步失败，先排除故障，再在原运行中只重跑失败的 `mirror` 任务。该任务会先下载 GitHub 全部八个附件与构件逐项比对，全部一致后才修改 Gitee。若构件已过期或该标签的附件已被后续发布替换，停止重试旧批次，先核实最新发布记录和两端附件。

Gitee 复用 GitHub Release 的标签、标题和正文；不存在则创建，已存在则更新并只替换同名附件，保留其他附件和 Release。标签须按原流程推送到两端，手动重建附件不移动标签。GitHub 上传成功后调用 `bun scripts/publish-gitee-release.ts`，从 GitHub Release 读取元数据，上传当前构建的同一批文件并下载核对 SHA-256。

手动发布的 `skip_macos_validation` 默认关闭，仅在用户明确豁免时启用。启用后功能门禁只省略 macOS 桌面与皮肤验证，Windows、Linux、十五套方案双内核候选、性能、鸿蒙及交叉内核门禁继续执行，三个平台 helper 仍从本次源码编译。发布说明须记录豁免，不能宣称 macOS 验证通过。

## Git 与远端边界

分支和标签通过 SSH 推送。每次 GitHub 或 Gitee Git 操作前运行：

```powershell
git swap auto
git remote get-url --push --all origin
```

预期的两个 push URL 为：

```text
git@git-swap-github-chenzhu-xie:ChenZhu-Xie/rime-snow-pinyin.git
git@git-swap-gitee-more-14-different:xie-chenzhu/rime-snow-pinyin.git
```

推送后分别以显式 SSH URL 执行 `git ls-remote`，确认目标分支或标签与本地 commit 一致。SSH 只能传输 Git 对象，不能创建 Release 页面或上传附件。

## 同标签只覆盖资产且不触发 CI

仅当用户明确要求“tag 不变、覆盖资产、不触发 CI”时使用本地重建流程。不得 push、删除、重建或移动标签，也不得手动 dispatch 工作流；从用户指定的 commit 干净重建八个发布物。

GitHub 必须显式指定 fork，避免 `gh` 根据上游关系解析到错误仓库：

```powershell
gh release upload <tag> --repo ChenZhu-Xie/rime-snow-pinyin <八个资产路径> --clobber
```

Gitee 按下一节替换附件。若资产来自比未变标签更新的 commit，发布报告必须记录资产构建 commit，并明确 GitHub/Gitee 自动生成的源码归档仍对应标签 commit。

## Gitee Release API

Gitee Release 的鉴权独立于 Git SSH 和 Git Credential Manager。专用 token 位于 `$HOME/.config/gitee/credentials.yml`，使用 `yq eval -r '.token'` 读取到内存，以 `Authorization: Bearer <token>` 请求 API；不得把 token 写入命令输出、日志、仓库或发布说明。

API 基址为 `https://gitee.com/api/v5/repos/xie-chenzhu/rime-snow-pinyin`：

- Release 不存在时：`POST /releases`，提交 tag、标题和 UTF-8 发布说明。
- Release 已存在时：取得 release ID；如需同步标题或正文，用 UTF-8 JSON 请求 `PATCH /releases/{release_id}`。
- 覆盖附件时：列出附件，针对同名旧附件执行 `DELETE /releases/{release_id}/attach_files/{attach_file_id}`，再将当前文件以 multipart 请求 `POST /releases/{release_id}/attach_files`。

不要为了替换附件删除整个 Release；这会破坏已有链接、时间和元数据。

## 发布后核验

1. 检查 GitHub 与 Gitee 的 peeled tag commit 完全一致，且等于预期 commit。
2. 检查两端 Release 的标签、标题、正文和八个附件名。
3. 从两个公开 Release 分别下载八个附件，与本地构建逐一比较 SHA-256；只看上传成功响应不算完成。
4. 检查 GitHub Actions 是否符合本次模式：正常新标签和 CI 重建同标签资产应有对应的发布工作流；明确要求不触发 CI 的本地重建不应产生新运行。
5. 报告发布链接、标签 commit、资产构建 commit、十六次下载校验结果，以及任何“标签源码归档与新资产来自不同 commit”的例外。

## 文档边界

本 fork 的行为、安装说明、快捷键、词库、皮肤及统计变化，只同步到本仓库维护的 README、`docs/`、方案配置和 Release 说明，并检查下载链接指向本 fork。上游作者的网站不是本 fork 发布的前置条件，也不是默认发布目标。
