# CKT 6.1 Rust 常驻评分器

这是当前 base＋99% 合同的等价移植，沿用 `ckt61-stream.ts` 的竞争、前缀后置、六槽词长平衡、加辅选路、五／六码错误风险修正及长尾扩展。不是 5.2 的逐档删除竞争者算法。只支持当前 search 参数；显式拒绝旧 `legacyEngineering`。不运行退火或真实 Rime 引擎。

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
