# CKT 6.1 Rust 常驻评分器

当前搜索配置为 `ckt61-progressive-annealing-v2`：`firstKeyMs=0`，并通过 `ckt61-single-policy.json` 统一移出 26 个一键直出字的全部单字评分与字符竞争。它们不作为零成本目标留在分母；多字词保持原定义。`prepare-ckt61-progressive.ts` 自动应用该政策，最新重算由 `score-ckt61-progressive.ts` 写入 `output/ckt61-progressive/scores-v2/`。旧吞吐和等价性脚本仍记录各自旧合同，不与新分数混比。

历史上游 `upstreamMotor` 对不足两键返回 `null`，v3–5.2 通过排除固定一键字避免对它们计价；没有把真实一键动作视为零成本。`firstKeyMs` 是本地扩展参数，在未传配置的历史参考模式默认 120 ms；当前搜索配置明确为零，完整参考和逐档模式都支持该参数。

## 退火近似

`options.algorithm="progressive"` 启用 5.2 风格逐档近似；默认 `abaSelectable=true`、`lengthBalance=true`。它按阶段首次首选／最后档结束，阶段内优先最小排名再运动成本，同文本读音组全部结束后才移除文本竞争者。当前合同的任务、权重、五轨、错误风险及四次幂基准保留；该近似和允许 ABA 的输入政策与旧标准码完整模型分开标注。未给 `algorithm` 时继续使用完整参考。

Rust 近似预编译阶段、路径和候选边索引，每次请求重建变化码桶及排名，不缓存最终布局得分。候选键压入三个 64 位整数，支持本轮最长 29 键，超过 30 键显式拒绝。候选排名写入数值边索引后由路径直接读取；均匀分页按生产六槽／120 候选批次执行，仅含单一词长组时等价跳过。`lengthBalance=false` 用于独立测量分页成本。`allOutcomes=true` 仅用于校验逐任务结果，常规计时关闭此字段；`profile=true` 返回建桶、分页和选路细分，分页为建桶的子集。

先运行 `bun scripts/experiments/benchmark-ckt61-progressive.ts <方案ID> [benchmark仓库]`，逐任务对照 `output/ckt-equivalence/<方案ID>/progressive.bin`，再串行预热计时。`prepare-ckt61-progressive.ts <方案ID>` 导出严格校验 ABA 归属键的更新模板，并附带「现有标准两键单字路径上的生产固顶」元数据；`standardFixed=true` 才启用该诊断，新增声笔简码不纳入路径。归属与固顶仍基于冻结生产表，不能当作重新求解所有新布局的最优分配。

`options.auditTasks=[任务序号]` 返回指定任务的详细选码。二进制第五参数可传 `scripts/data/ckt61-search-approximation.json`，为普通 JSONL 请求设置近似默认参数；逐请求 `options` 可覆盖这些值。必须用同一政策重算两经典方案作为归一基准。

`prepare-ckt61-progressive.ts <方案ID> --sbs-competition` 补齐声辅声入口的纯竞争项，生成 `.sbs.json` 输入，仍不新增目标省键路径。该选项用于原先遗漏声辅声竞争的 21×26 输入；21×21 仅更新标准两键固顶元数据。先用 `validate-ckt61-progressive-production.ts` 校验生产修正输入，再用 `benchmark-ckt61-progressive-final.ts` 做同轮速度对照。

经用户明确授权，本轮真实生产菜单使用本机 `rime.dll`，由 `probe-ckt61-dll.ts` 在独立临时部署、禁用全部学习的条件下采集。`default`／`no-length-balance`／`no-fix` 只更改诊断副本；不读写正在使用的用户词典，不启动桌面 GUI。没有使用 Mira 或 GitHub Actions。默认候选和两个消融的完整结果见 `output/ckt61-progressive/dll/`。

完整参考模式是 base＋99% 合同的等价移植，沿用 `ckt61-stream.ts` 的竞争、前缀后置、六槽词长平衡、加辅选路、五／六码错误风险修正及长尾扩展。近似模式使用前文的逐档删除流程。两者只支持当前 search 参数，显式拒绝旧 `legacyEngineering`；评分器本身不运行退火或真实 Rime 引擎。

从仓库根目录构建（输出到忽略目录）：

```powershell
cargo build --release --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target
cargo test --manifest-path scripts/experiments/ckt61-rust/Cargo.toml --target-dir output/ckt61-speed/rust-target
bun scripts/experiments/export-ckt61-rust.ts output/ckt61-base99/templates/rc26-shape.compact.bin output/ckt61-rust/rc26-shape.json
```

导出器校验紧凑模板记录的运动来源哈希，将 TypedArray 转为可移植 JSON。模板和运动快照必须冻结配套使用；不要在导出后替换运动表。Rust 程序参数依次为模板 JSON、benchmark 的 `tools/ckt_v4_upstream_role_tables.json`、`research/.cache/ckt-long-code-audit-20261118/error-profile-all-roles.json`。

启动输出 `ready`，随后 stdin 每行接收一条 JSON，stdout 返回相同 `id` 的响应。请求格式与 Bun 当前 search 模式一致：`{"id":"0","layout":{"initial":"abcdefghijklmnopqrstuvwxyz","final":"abcdefghijklmnopqrstuvwxyz"},"options":{"shiftRunMs":0}}`。允许声母／韵母物理组换位或合并；固定字和辅码键不跟随。`forceRebuildLong:true` 用于验证长词桶复用；`references:{costs:{"classic-shape":[...],"classic-tone":[...]},q:[...]}` 提供五轨经典基准时返回四次幂主分。无基准时只返回各轨原始统计，`score` 为 null。`profile:true` 返回菜单基础处理、前缀后置及 ABA 子集耗时；具体候选 `audit` 由 Bun 参考端提供。

21×26 模板必须包含 ABA 中间菜单。新静态编译默认生成；旧模板先用 `augment-ckt61-aba.ts` 升级并重新打包，完整迁移与验证可运行 `node scripts/experiments/benchmark-ckt61-aba.js [benchmark仓库]`。新增前缀不会进入可选打法，生产简词归属仅用来确定中间首选。`disableAba:true` 是消融诊断，不是正式评分选项。正式结果见 `output/ckt61-aba/report.md`，以下旧迁移流程仅用于历史复现。

运行 `node scripts/experiments/benchmark-ckt61-rust.js [benchmark仓库]`，按方案串行导出及校验八方案，额外对鹤系两成员验证四种变化布局和长词强制重建；保存 `output/ckt61-rust/results.json`。再次设置 `CKT61_TIMING_ONLY=1` 运行同命令，只对鹤系比较 Rust、Bun、原版 5.2 Rust，保存 `timing.json`。运行 `bun scripts/experiments/report-ckt61-route-audit.ts` 和 `node scripts/experiments/report-ckt61-rust.js` 生成例子及报告。已有 5.2 release 程序和八方案紧凑模板是先决条件；比较期间不要并行编译或运行其他基准。

一次请求的计时包括临时集合析构；不包含常驻启动和 JSON 解析。最终得分不缓存。Windows 响应的 `memory` 包含请求完成后的工作集和进程初始化以来峰值；其他平台为 null。单进程串行，不建立跨布局增长的菜单缓存。
