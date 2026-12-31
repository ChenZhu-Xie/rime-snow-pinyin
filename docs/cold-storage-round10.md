# 第十批五辅历史实验与部署缓存冷存

批次 `20261231T141232Z-d5b22092-a8499c` 在 `main` 的 `d5b2209239a9da3847acdd3aa3b979e599abfbe4` 上执行。历史产物的具体生成提交未知。归档时工作树干净，子模块版本记录在批次索引中。

将 8,213 个文件共 31,969,780,747 字节（29.77 GiB）逐文件复制到 N 盘。整批比对文件集合、长度和两盘 SHA-256，封存后再按清单复查源文件并移除。回执记录 8,213 项成功、0 项失败。冷盘保存唯一归档副本，未创建链接。

| 原位置（相对 `output/`） | 迁移范围 |
| --- | --- |
| `five-audit/joint`、`five-audit/perm/tprior`、`five-audit/perm/traces` | 历史联合搜索、后置前菜单与路径记录 |
| `five-audit/v7` | 仅八套布局各自编号 0 至 6 的 56 个 JSON 输入，脚本、误差配置和结果保留 |
| `poly9`、`poly-final`、`eight17`、`eight18`、`words19` | 历史多音字、词表和布局实验快照 |
| `rime-deployments` | 仓库输出目录中的历史部署缓存 |

另外清理了 AK1 至 AK9 生成的 72 份临时菜单，共 2,645,655,801 字节。它们未计入迁移文件数，重建输入、实验结果和脚本保留，摘要及重建命令见 `ak-temp.json`。保留 AL 在研数据、文本评测缓存、正式发布包、实际用户目录、Git 分支和工作树。

逐文件清单、计划、恢复说明与回执同时位于 `output/cold-storage/20261231T141232Z-d5b22092-a8499c/` 和 `N:/snow_pinyin/rime-snow-pinyin/20261231T141232Z-d5b22092-a8499c/`。查阅 [Git 总索引](cold-storage/catalog.json) 的 `original` 与 `coldRelative` 映射，用 `just cold-storage verify 20261231T141232Z-d5b22092-a8499c --full` 复核。恢复时复制到独立新目录，按清单核验后再运行。不要在冷盘原件中运行实验。
