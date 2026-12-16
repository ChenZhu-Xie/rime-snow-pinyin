# 桌面快捷键表

Windows 小狼毫、macOS 鼠须管和 Linux Fcitx／IBus 下，在中文模式按 `Ctrl+F`，弹出当前方案的快捷键表，再按一次隐藏；有未完成的编码时也能查看，保留输入码、光标和候选，帮助键不计入中文输入统计。

十一套发布方案全部支持，包括没有键位图的冰雪一拼和冰雪清韵；手机端不启用。

`F` 可记作 Find，键位只需 Ctrl 加一个字母，仓库原有方案绑定未占用该组合；macOS 使用 Control（⌃）而非 Command（⌘）。中文模式下该组合交给输入法，应用的 `Ctrl+F` 查找需切到西文模式使用，也可以修改下面的配置。

## 表格内容

同功能的按键放在同一组，六组分别是「候选选择与翻页」「输入码编辑与定位」「上屏与以词定字」「模式、开关与帮助」「历史、用户词与固定词」「方案专属入口」，每行同时标明必要的使用条件。

表格从各方案的仓库默认配置读取处理器、翻译器、按键绑定和继承关系，按实际功能筛选：冰雪一拼显示功能并击，不显示输入历史、反查或键位图；十一套方案均用空格确认当前高亮候选、`2/3/8/9/0` 选择本页第 2～6 项。冰雪清韵显示 `Shift+Tab` 临时单字切换，不显示简繁开关；八套双拼区分四主码词长直选规则和单字连接条件。

六组快捷键下方使用浅蓝底的独立横表，大写键横向排列，对应文字放在下方：冰雪鹤道、冰雪鹤拼、冰雪鹮道按各自配置列出 21 个大写后置连字键的「匹配字桶」和「兜底追加」。同格并列字属于同一字桶，`→` 表示前桶无完整匹配时依次回退，`—` 表示该键只做兜底追加。

冰雪四拼另外列出大写结构略码的生成形式，如「词的词」「词着词着」；冰雪鹤道、冰雪鹤拼、冰雪鹮道也列出关闭「大写连接」后可用的结构略码。其他方案注明大写补韵、续写或并击用途，不套用固定后接字。

表格提供默认配置参考，不实时读取用户的 `.custom.yaml`；自定义按键以实际部署结果为准。

## 窗口与安装

浮窗复用[键位图](keymaps.md)的 Rust GUI，支持左键拖动、获得焦点后的滚轮缩放，macOS 也支持触控板捏合；浮窗获得焦点后按 `Esc` 或右键可以隐藏，焦点仍在原应用时用 `Ctrl+F` 隐藏。切换输入方案时，已打开的表格跟随更新；隐藏的窗口不因方案切换自动打开，也不预加载图片。

快捷键表与键位图使用独立的命令、心跳和单实例锁，两者可以同时显示。Windows 首次显示居中于触发窗口，不抢焦点；macOS 和 X11 首次居中于显示器，原生 Wayland 的位置与置顶能力由合成器决定，和键位图保持一致。

安装包须包含 `lua/snow/shortcuts/*.svg` 以及新版 `lua/snow/bin/` helper 和 Windows DLL。更新旧版安装时先结束正在运行的 `snow-keymap-windows.exe`，必要时退出小狼毫以释放 DLL，合并覆盖新版文件后重新部署；源码克隆需按[键位图构建说明](keymaps.md)自行编译。只重新部署不会升级正在运行的 helper。

## 自定义唤起键

例如在目标方案的 `.custom.yaml` 中合并以下补丁，将唤起键改为 `Ctrl+R`，重新部署后生效；不要覆盖用户已有的其他补丁。

```yaml
patch:
  shortcuts/key: Control+r
```

设置 `shortcuts/key: ""` 可关闭该方案的桌面快捷键表。修改前应核对目标按键是否已用于其他方案功能。

## 开发与验证

默认数据与分组逻辑位于 `scripts/lib/desktop-shortcuts.ts`，大写横表逻辑位于 `scripts/lib/desktop-uppercase.ts`，从 `config/connector-trial.json` 和 `lua/snow/abbreviation.lua` 读取字表与插字略码，SVG 生成器为 `scripts/generate-desktop-shortcuts.ts`；运行 `just desktop-shortcuts` 重建十一份表格，运行 `just desktop-shortcuts --check` 检查一致性，不生成移动皮肤资源。

```powershell
lua spec/desktop_shortcuts.test.lua
bun test scripts/fixed-corpus/test/desktop-shortcuts.test.ts
cargo test --locked --manifest-path tools/keymap-helper/Cargo.toml
```

Windows 原生启动检查加 `-Shortcuts`，macOS、X11 和 Wayland 实窗检查加 `--shortcuts`，会使用独立临时目录，不访问正在运行的输入法实例；这些检查随现有桌面 helper 检查接入 GitHub Actions。真实 Rime 候选只在 GitHub Actions 的双内核矩阵验证，本机不运行 Mira。
