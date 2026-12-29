# 带调方案韵母底板统一实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 冰雪莲道、冰雪鹮道、冰雪柳道的桌面明暗键位图与三前端手机键面统一显示韵母底板。

**Architecture:** 保留声调整键底色与韵组字色；每行韵母使用贴合实际字体轮廓的无边框圆角底板，亮色浅米白、暗色深灰。桌面生成后按文字轮廓插入底板；手机扩展已有轮廓测量规则至全部亮色键面。

**Tech Stack:** TypeScript、Bun、Resvg、SVG；沿用现有三前端皮肤生成器。

**Spec:** 用户已确认的统一方案，以及 `docs/keymaps.md` 的韵母显示约定。

## Global Constraints

- 仅修改三套带调双拼的视觉资源，不改变输入编码、候选行为或其他方案的配色。
- 每条韵母独立衬底；无韵母的纯形辅键、空键不加底板。
- 不在本机运行 Mira；本地进行静态、生成与皮肤验证。
- 沿用当前工作分支与已授权的双远端提交推送流程，不引入额外审批或代理。

## Review Focus

- 短韵母 `i` 与 `u` 的宽度差由字体轮廓决定。
- 多行韵母底板互不遮挡，并完整位于键内。
- 冰雪柳道 `;`、`/` 获得底板，`,`、`.` 保持空键。
- 暗色底板不保留亮色填充；桌面与手机使用共用配色。
- 非带调方案不引入韵母底板。

### Task 1: 统一生成并验证

**Files:** `scripts/generate-keymaps.ts`、`scripts/skin/toned-keycaps.ts`、相关键位图与键面测试、`lua/snow/keymaps/` 三套带调图、`docs/keymaps.md`。

**Interfaces:** 保持现有生成命令、`renderTonedKeycap()` 与 `tonedDetails` 配色接口。

- [x] 扩展现有手机底板尺寸测试至三套、明暗两色，并加入桌面完整覆盖、边界及非带调隔离检查；确认新断言失败。
- [x] 手机所有韵母使用既有底板；桌面按实际轮廓插入底板，再进行既有暗色转换。
- [x] 重生成三套明暗 SVG／PNG，更新显示约定并检查实际图像；长韵母按测得轮廓做必要的横向收紧，完整保留键内边距。
- [x] 运行相关静态回归、类型与生成一致性检查，实际生成三前端皮肤。
- [x] 审阅最终差异，按仓库约定在本次交付中提交并推送 GitHub 与 Gitee，核对两端提交一致。

验证结果：两个新增覆盖先分别因缺少桌面、亮色手机底板失败；实现后 62 项相关测试通过，类型、格式、全部键位图生成一致性检查通过。三前端皮肤生成与明暗预览覆盖三套方案；本机未运行 Mira。
