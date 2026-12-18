# 大写连接每键一字补缺 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修正一字版实验的 `[` 避重和低质填槽问题，保留好词并通过局部挪词链补缺。

**Architecture:** 新建独立实验模块实现有初始匹配的增广分配；新脚本读取当前资源并生成新的输出目录，保留旧实验快照。生产配置保持原样。

**Tech Stack:** Bun、TypeScript、当前方案 SpellingAlgebra 和系统词库。

**Spec:** [设计](../specs/2026-12-18-connector-one-fallback-design.md)。

## Global Constraints

- `[` 所有登记首选词从大写候选中排除；每键最多新增一字。
- 不使用「请别／泣别」或低于 50000 权重的词凑覆盖。
- 本地不执行 Mira；操作仅限已存在的独立 worktree。

## Review Focus

- `[` 词不会因合并 fallback 或默认追加重新进入。
- fdB／fB 的挪词链保留全部已分配好词，外部入口不变。
- 空池和无解不冒充完整覆盖，不修改生产词典。
- 每键新增字及每个字的明确读音都必须回到实际物理键。
- 新生成长核心入口单列，不计入冻结入口补缺收益。

### Task 1：分配与资格算法

Files: `scripts/experiments/connector-one-fallback-core.ts`、同名 `.test.ts`。

- [x] 先写 `[` 排除、弱词过滤、初始好词保留、跨位置挪词和无法补齐的失败测试；执行确认失败。
- [x] 实现 `allocateGoodThenFallback(base, additions, reserved)`，返回初始／最终分配及未解入口；使用增广链保留原覆盖。
- [x] 执行全部新测试，并穷举小图与独立暴力最大匹配比较。

### Task 2：新一字版实验与报告

Files: `scripts/experiments/study-connector-one-fallback.ts`、`docs/connector-fallback-study.md`、`justfile`。

- [x] 从当前原始可见连接池和通用二字词生成同键 fallback 池；读取 `connector_firsts/*` 的 `[` 首选保留集。
- [x] 对每键仅选一个新字；按新增 441 覆盖、全部已有入口新增覆盖、匹配权重作确定性排序。
- [x] 输出 441 行分配、提案、未解入口和好词移动明细；不让逐桶最高频候选冒充实际匹配。
- [x] 本地执行实验，断言全部分配排除 `[`、`请别／泣别`，初始好词保留、每键预算不超 1、同键读音正确。
- [x] 自查差异、代码审阅、定向测试、提交本任务路径并同步双端，核对提交一致。

## 执行记录

- 设计与执行范围承接用户已选每键一字实验；复用现有独立 worktree，没有操作其他 agent 的工作分支。
- 先看到新模块缺失及质量门槛／弱词回归失败，再实现并通过；最终 10 项测试、8983 次断言通过。
- 初次一万门槛会纳入三头／福报，试验收紧至五万并记录于设计；另人工排除米高／起板。
- 三套 441 行及输入摘要验证通过：406／407／428；[ 首选排除、同键读音、每键一字与唯一匹配均校验。
- 独立只读代码审阅未发现待修复实质问题；本地未运行 Mira，未修改生产字桶或固顶。
- 按已有仓库约定提交当前任务路径并推送独立分支；不合并、不发布。
