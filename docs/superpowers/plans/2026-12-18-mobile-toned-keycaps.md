# 带调手机键面 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 两款七列手机皮肤与各自电脑图采用一致的声韵调辅语义。

**Architecture:** `scripts/skin/toned-keycaps.ts` 从已跟踪 SVG 解析每键语义并渲染共用键面小图，三个后端只绑定资源、原生颜色和既有动作。按图集批量栅格化并缓存，避免每键重复加载字体。

**Tech Stack:** TypeScript、Bun、Resvg、UPNG、现有 YAML 后端。

**Spec:** `docs/superpowers/specs/2026-12-18-mobile-toned-keycaps-design.md`

## Global Constraints

- 只更新两款带调主键盘，保留原生主字母及全部动作；不改方案映射或 Lua。
- 同韵小字分别着色、实际声调决定底色，不能按手机位置推断声调。
- 本机不运行 Mira；正式资源不被试包覆盖。

## Review Focus

- 兼韵键缺字或整键只剩一种韵色：对全部冻结韵组逐键核验。
- 形辅兼韵键错用纯辅紫色：核验鹮道 E 与莲道 V。
- 上档状态丢失图片或按键动作：覆盖原生主字母、上滑和长按。
- 暗色与按下态不可读或无反馈：检查变色一致性并查看预览。
- 安装包漏图或使用错误后端目录：实际生成并回读资源引用。

## Task 1: 共用语义与三后端

**Files:** 新增 `scripts/skin/toned-keycaps.ts`、`scripts/fixed-corpus/test/toned-keycaps.test.ts`；修改 `types.ts`、`toned-layouts.ts`、`hamster.ts`、`trime.ts`、`chaoyue.ts`。

**Interfaces:** `tonedKeyAppearance(schema, key, dark)` 返回桌面语义；`keycapImageName(key, dark, pressed)` 命名资源；`tonedKeycapImages(config, dark)` 返回 PNG 字典；`renderTonedKeycap(key, dark, pressed)` 生成可检查的 SVG。

- [x] 写测试：鹮道 Q/A/Z 为绿蓝黄，莲道 W/S/X 为蓝绿黄；跨列兼韵完整；五辅与初始映射正确；三前端资源和输入动作正确。
- [x] 运行测试，确认旧的按列配色不能通过。
- [x] 实现共用解析、手机排版、图集和三后端绑定；保留图片失败时的原生主字母。
- [x] 通过语义与后端测试、既有键位图／皮肤测试、类型与格式检查。

## Task 2: 生成与交付

**Files:** 更新 `docs/chaoyue-skins.md` 及 CI 相关测试命令。

- [x] 生成三个后端并查看两套的亮暗预览，核对包内引用。
- [x] 审阅完整差异，修复会影响声韵调辅或动作的缺口。
- [x] 提交本轮改动，推送两端并比较提交，运行皮肤专项 CI；报告真机边界。

## 执行记录

- 用户已明确「go ahead」，按已确认设计直接执行，不另设确认步骤；复用当前专用分支。

- 语义与后端测试先验证旧按列配色和原生字号／暗色关联失败，再实现并通过。
- 独立审阅发现并修正：暗色源键／声母色差、元书字母覆盖小字、Linux 生成前字体依赖；增加中文字根像素守卫。解析的形辅字段完整性也已收紧。
- 实际生成并查看两套三前端亮暗预览；回读每套 104 张键面在三个后端的路径、字节、元书描述及同文状态引用一致。
- Windows 系统 zip 的中文及间隔点目录编码经回读复现失败，增加 -UN=UTF8 并用同一回读测试确认通过。
- 本机不运行 Mira；CI 仅采用 skins_only 专项。
- 本地 72 项相关测试、类型检查、格式检查、桌面图生成一致性和三端包内资源检查通过。实现提交 `e89fcae` 已推送两端并核对一致。
- 首轮皮肤专项 CI 的 Linux 已通过；Windows 仅因 runner 缺系统 `zip` 导致新增回读测试失败，补齐该依赖并增加单 runner 补跑参数，其他平台成功结果保留。
- Intel macOS 的语义、图片及中文字体检查通过，元书回读暴露 ZIP 缺少明确 UTF-8 声明；将 `-UN=UTF8` 统一用于各平台，单独补跑 Intel macOS。Windows 的有效打包参数不变。
