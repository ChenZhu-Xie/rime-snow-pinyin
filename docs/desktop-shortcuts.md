# 桌面快捷键表

中文模式下按 `Ctrl+F` 显示或隐藏当前方案的快捷键表，输入过程中也可查看；macOS 使用 Control（⌃）。十一套方案支持，操作说明见[方案教程](https://input.tansongchen.com)，桌面 helper 的安装与构建见[键位图](keymaps.md)。

大写连字与结构略码列在 `e`／`v` [键位图](keymaps.md)底部两行说明下方，使用同一份连接配置与略码数据。

冰雪四拼和关闭「大写连接」的冰雪鹤道、冰雪鹤拼、冰雪鹮道，在候选不足四字时，补辅后仍可用大写结构略码。例如冰雪鹤道输入 `jplio` 得到「举例」，再按 `G` 上屏「举个例」。冰雪四拼飞码下按声母数判断，已有四个声母时大写声母优先续写长词；其余三套的裸四声母及已有大写续写链同样保留长词续写。

## 实现与生成

`lua/snow/keymap.lua` 的 `shortcuts` 处理器复用桌面 helper，通过独立命令、心跳和锁管理快捷键窗口。表格从仓库默认配置生成，不读取用户补丁；中文模式接管唤起键并排除其输入统计，西文模式和手机端放行。配置 `shortcuts/key: Control+r` 可修改唤起键，空字符串关闭，重新部署后生效。

分组逻辑位于 `scripts/lib/desktop-shortcuts.ts`。方案包提供 `lua/snow/shortcuts/*.svg`，可选桌面包另含启用标记、平台程序及 Windows 启动 DLL。

```powershell
just desktop-shortcuts --check
lua spec/desktop_shortcuts.test.lua
bun test ./scripts/fixed-corpus/test/desktop-shortcuts.test.ts
cargo test --locked --manifest-path tools/keymap-helper/Cargo.toml
```

重建表格用 `just desktop-shortcuts`。桌面启动测试的 Windows 参数为 `-Shortcuts`，其他平台为 `--shortcuts`；真实 Rime 候选仅在 GitHub Actions 双内核中验证。
