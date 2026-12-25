# 键位图

冰雪四拼、冰雪兰拼、冰雪兰道、冰雪鹤道、冰雪鹤拼、冰雪鹮道、冰雪莲道、冰雪键道和冰雪三拼提供随时可查的键位图。冰雪一拼与冰雪清韵目前不接入此功能。

键位图底部两行图例下方提供浅蓝色的大写键横表：冰雪鹤道、冰雪鹤拼和冰雪鹮道分别列出 21 个大写连字键的「匹配字桶」「默认追加」，并列出关闭「大写连接」后可用的结构略码；冰雪四拼列出结构略码。大写键从左至右排列，字桶中的 `→` 表示依次回退，`＋` 后为后备匹配字，`—` 表示该栏没有常规匹配字。所有匹配均落空时使用默认追加字。其余方案注明各自的大写补韵与续写规则。

## 使用

全部十一套桌面方案还支持 `Ctrl+F` 弹出按功能分组的[快捷键表](desktop-shortcuts.md)，可与键位图同时显示，输入过程中也可查看。

- Windows、macOS 与 Linux 桌面端：在中文模式、输入框为空时，冰雪四拼、冰雪鹤道、冰雪鹤拼和冰雪鹮道按 `e`，其余五个方案按 `v`。Windows 首次打开时居中于当前焦点窗口，macOS 与 Linux X11 回退到当前显示器中心，原生 Wayland 的位置由合成器决定；切换方案时，已打开的浮窗跟随显示新方案的键位图且不主动改变位置。按住左键即可直接拖动，普通左键单击不关闭；按 `Esc`、单击右键或再次按当前方案的键位图键可隐藏。浮窗获得焦点后可用鼠标滚轮缩放，macOS 也支持触控板双指捏合；缩放会复用已解析的 SVG，不再为每个滚轮事件重新读取文件、扫描系统字体和解析图形。
- 元书输入法（iOS、Android）：使用本项目发布的 `.cskin` 皮肤，在工具栏“中文”按钮上滑，选择方案；短按或长按键位图不退出，有大写连字或结构略码表时，下滑键位图依次查看详情页、返回完整图，上滑返回中文键盘。 重新生成时，展开目录中已退出新版的文件，只有与上一份同名 `.cskin` 内的内容一致时才会清理。用户新增文件和自行修改过的旧页面会保留，新版同名文件仍会更新。
- 同文输入法（Android）：使用本项目发布的 `.trime.yaml` 主题，长按工具栏「中文」按钮，九宫格封面跟随主题亮暗配色，点按封面选择方案；短按或长按键位图不退出，有大写连字或结构略码表时，下滑键位图依次查看详情页、返回完整图，上滑返回中文键盘。

- 超越（HarmonyOS）：点击顶部「键位图」选择方案；点击大图返回九宫格，上滑回中文键盘，有大写连字或结构略码表时，下滑依次查看详情页、返回完整图。

移动端不把 `e`／`v` 的单击改成界面操作，因为两键仍参与正常编码。键位图以保持宽高比的方式居中在输入法键盘区域；iOS 与 Android 输入法皮肤不能越过输入法区域、在宿主应用的焦点窗口中心弹出。元书和同文的皮肤配置也不能把该图片变成可拖动、可双指缩放的原生视图；这些交互需要输入法应用增加原生组件支持。第三方皮肤不会自动获得键位图页。

v4 的键位图和快捷键表分别写入独立命令文件。助手按写入顺序处理同一轮询间隔内的连续操作，忽略不完整行和保留的旧记录。单个文件上限为 8 KiB，写满前保留末尾约 4 KiB 的完整记录。冷启动以当次按键开始，不重放上次运行的操作。该机制适用于同一前端内的多个会话，多个独立进程同时压缩同一文件时仍可能丢失操作。

桌面前端限制 Lua 文件访问时，无法打开键位图资源或写入命令文件会放行原按键。排查时先确认用户目录下的资源可读、命令文件可写，再检查桌面工具是否正常启动。

## 安装

桌面浮窗按需安装。主包、番外、完整版和网页预览都不含原生程序。登录 GitHub，在对应版本的 [Release 工作流](https://github.com/rimeinn/rime-snow-pinyin/actions/workflows/release.yml) 成功记录中下载「snow-pinyin-desktop」构件，解开外层压缩包，再将其中的「snow-pinyin-desktop.zip」解压到 Rime 用户目录并重新部署。仅安装可信构建。构件过期时可按下文从相同版本源码构建。

Windows 更新已有安装时，先在任务管理器结束 `snow-keymap-windows.exe`，再合并覆盖新版压缩包并重新部署。键位图隐藏后 helper 仍会常驻，重新部署只重载 Rime 方案与 Lua，不会替换或重启正在运行的 EXE；若跳过停进程这一步，Windows 可能保留旧 helper，表现为新版交互没有生效。覆盖时同时更新 `lua/snow/bin/snow_keymap_launcher.dll`；若 DLL 正被旧 Lua 状态占用，退出小狼毫后再覆盖并启动。覆盖完成后首次打开键位图会自动启动新版 helper。

新版桌面工具包含 `lua/snow/bin/desktop-v4.enabled`。升级前先退出已有浮窗进程，再配套更新程序、启动 DLL、标记和 Lua，重新部署。只有 v3 标记时仍以单条命令兼容旧助手。移除两个版本的标记并重新部署即可停用。未安装时，键位图与快捷键表处理器放行原按键。Unix 系统解压后须保留相应程序的执行权限。

手机端不会调用 Rust helper。通过链接导入本仓库只安装 Rime 方案文件；键位图页来自独立的移动皮肤资源。元书需要另外安装 Release 中 `snow-pinyin-skins-hamster.zip` 内的 `.cskin`，同文需要安装 `snow-pinyin-skins-trime.zip` 中的主题。移动端皮肤直接使用随包 PNG，不执行 `lua/snow/bin/` 下的任何桌面程序。

## 实现

Rime 的候选接口只有文本与注释，没有跨前端的图片接口，因此 Lua 只判断触发条件并发送命令，显示工作由平台层完成。

Linux 和 macOS 的键位图与快捷键助手启动时将三个标准流重定向到 `/dev/null`。独立进程在打开日志、实例锁和显示连接前，分别从 `/proc/self/fd` 或 `/dev/fd` 枚举描述符，关闭从输入法继承的非标准描述符，保留进程运行时自行打开且标有 `FD_CLOEXEC` 的描述符。枚举或关闭失败时助手退出。此操作不在输入法进程或 Windows 启动 DLL 内执行。更新时需替换可选桌面工具中的旧程序，仅更新 Lua 无法让旧程序释放继承的描述符。

桌面端的 `tools/keymap-helper/` 是无控制台、单实例、常驻的 Rust GUI 程序。它轮询 Rime 用户目录中的命令文件，直接把 `lua/snow/keymaps/*.svg` 栅格化到无边框、置顶且不抢焦点的窗口，并通过同目录心跳文件让重新部署后的 Lua 复用现有进程；Windows 窗口同时声明 `WS_EX_TOOLWINDOW`，避免任务栏、窗口边框工具和普通应用窗口管理误收录。方案初始化和切换只写跟随命令，helper 未运行时也不会自动启动或预加载 SVG；只有用户实际按键打开键位图时才按需启动。Windows 通过同包的 `snow_keymap_launcher.dll` 直接调用 `CreateProcessW`，不创建 CMD 控制台或同步等待 helper 初始化；DLL 导出不访问 Lua C API，因此不依赖前端的 Lua 版本。启动前保存接收快捷键的前台窗口句柄，helper 在首次显示前完成居中，避免启动过程中的焦点变化影响定位。Windows、macOS 与 X11 的窗口首次创建后持续复用，后续显隐与方案切换路径不启动 PowerShell、CMD 或新的 helper 进程。发布工作流分别生成 Windows x64、macOS 双架构（Intel／Apple silicon）和 Linux x64 可执行文件，再将它们及 Windows 启动 DLL 放入可选桌面包的 `lua/snow/bin/`。

Windows 请同时更新同一桌面包中的 DLL 和 EXE，并保持安装目录为 Rime 用户目录下的 `lua/snow/bin/`。启动器用原生宽字符传递路径和宿主进程号。助手取得宿主进程的同步句柄后，会在宿主退出时结束并清理心跳。仅重新部署方案不会结束仍在运行的宿主。未提供进程号时可独立运行。指定进程号后，若宿主已退出或无法取得同步句柄，助手会在创建窗口和写入心跳前退出。macOS 和 Linux 通过短命的后台启动脚本拉起助手，不以脚本退出为关闭信号。

助手每 30 毫秒检查文件状态，修改时间或长度变化时读取命令，空闲时每 300 毫秒复读一次，兼顾时间戳精度较低的文件系统。读取前后状态不一致时丢弃该次读取，未写完的记录不会重置上次有效命令的去重状态。v4 按通道追加命令，文件达到 8 KiB 上限前保留最近约 4 KiB 的完整记录，助手按记录去重并依次处理。旧版 v3 仍以单条命令覆盖，连续覆盖可能合并多次操作。单实例锁使用 Rust 1.89 起提供的标准库文件锁。

新输入会话首次初始化时不发送跟随命令，避免 helper 或其他应用新建会话时，用默认方案覆盖另一会话刚请求的键位图。同一会话的方案切换仍立即跟随；显隐命令始终使用接收触发键的会话方案。键位图模块不会调用方案切换接口。命令只传文件名，以换行符标记写完。桌面工具按通道从自身安装位置旁的 keymaps 或 shortcuts 读取普通 SVG 文件，限制命令为 8 KiB、图片为 4 MiB。命令、心跳与锁文件位于 Rime 用户目录，请保留该目录的个人写权限并排除这些临时文件的跨设备同步。

Windows 的工具窗口样式通过原生 `WM_STYLECHANGING` 子类过程持续保护，同时清除 `WS_EX_APPWINDOW`。不能只在创建时设置一次：winit 在显隐、置顶等状态变化时会重写扩展样式，使工具窗口标记丢失，随后可能被平铺窗口管理器当作普通应用排版。重新显示时也会核对原生窗口与缓存图片的尺寸，修复隐藏期间被外部改成横条的窗口；此检查继续复用缓存，不重新解析或栅格化 SVG。

Windows 每次显示或跟随方案更新键位图时，在恢复可见性后调用原生 `SetWindowPos(HWND_TOPMOST)` 并带上 `SWP_NOACTIVATE`，将键位图提升到其他置顶窗口之前，同时保留原窗口的输入焦点。不能只重复调用 winit 的 `set_window_level(AlwaysOnTop)`：它缓存了层级，相同值不会重新设置原生 Z 序，无法恢复外部降层或被其他置顶窗口遮挡的情况。实窗回归检查首次打开、缓存重开和可见时跟随更新后的实际 Z 序与前台焦点。

Windows 首次启动检查临时使用与 helper 一致的每显示器 DPI 感知，以物理坐标从屏幕 DC 观察实际呈现的背景像素，并确认取样点属于 helper、窗口首次居中且绘制后焦点仍在原窗口。不要在首次绘制期间跨进程反复获取 helper 的窗口 DC：本机对照中，这会干扰 softbuffer 持有的 DC，使测试间歇读到背后窗口。CI 连续运行三次，任一次失败都使检查失败；每次保留计时、DPI、窗口状态及绘制日志，失败时另存截图。

无边框窗口还会从原生 `GWL_STYLE` 中持续移除标题栏、系统菜单及缩放按钮，并覆盖 `WM_NCCALCSIZE` 的 `RECT` 与 `NCCALCSIZE_PARAMS` 两种形式，让客户区始终覆盖整个窗口。winit 默认保留 `WS_CAPTION`，只在后一种消息中隐藏标题栏，单靠 `with_decorations(false)` 不能覆盖所有原生拖动和边框刷新路径。此外跳过 `WM_NCPAINT` 的系统边框绘制，将 `WM_NCACTIVATE` 以 `lParam = -1` 传给原窗口过程，保留激活状态更新但禁止系统将标题栏直接画到图片上。Windows 实窗回归同时核对样式、两种边框计算、移动前后的客户区位置与尺寸，以及激活后的图像像素；只校验样式和尺寸无法发现覆盖图片的标题栏。

九份键位图的整图背景统一使用 14 SVG 单位的圆角，移动端 PNG 保留外角透明度。Windows helper 使用原生窗口区域裁去四角，随图片缩放和显示器 DPI 同比例更新，避免不透明的矩形窗口填平图片圆角；抗锯齿边缘与图内背景同色。更新 helper 后需结束旧进程并覆盖新版程序，重新部署不会替换常驻进程。

移动端由 `scripts/skin/keymaps.ts` 向每套元书和同文皮肤注入统一选择页。元书使用各明暗资源目录中的 PNG 与图片描述文件；同文使用 `backgrounds/` 中的 PNG。完整图与大写详情页共用 `scripts/lib/desktop-uppercase.ts` 的字桶、兜底字和结构略码数据，由 `scripts/lib/keymap-uppercase.ts` 排版；手机详情页每行七键。九份 PNG 与桌面 SVG 均由 `scripts/generate-keymaps.ts` 从同一份原生矢量定义生成，包括冰雪键道、冰雪三拼和冰雪莲道，不再包装旧键位截图。未在主码内嵌入声调的方案沿用 README 两份「声韵辅-键映射」图的莫兰迪语义：声韵占用、纯辅键与多韵键使用独立背景、纹理和边框，韵母前景色按音系族区分。九图的五笔辅统一使用键帽右上角绿框，五调辅与单双码形辅在键中无框显示，冰雪四拼的韵腹、韵尾、声调和笔画使用四种前景色。声调中文首选霞鹜文楷并回退到平台楷体或衬线体，桌面包不捆绑字体；移动端 PNG 在发布构建时已经栅格化，不依赖手机字体。

选择页采用九宫格，从上到下依次为「四拼、莲道、鹮道」「键道、兰道、鹤道」「三拼、兰拼、鹤拼」，每行从左到右排列，每个按钮占整行宽度的 `1/3`。九宫格按钮使用独立生成的灵动插画封面（无图例说明），原画保存在 `scripts/data/keymap-covers/raw/`，明暗两套按钮 PNG 由 `bun scripts/generate-keymap-covers.ts`（`--check` 校验）合成到 `scripts/data/keymap-covers/light/` 与 `dark/`；元书皮肤在 `light/resources/` 与 `dark/resources/` 中分别装入亮色浅宣纸与暗色深琉璃版，同文皮肤在 `backgrounds/` 中装入明暗两套图片，安装时须连同主题文件一起复制。封面不打入桌面主安装包。

生成封面时，脚本把每张含原画的 SVG 与对应 PNG 的组合摘要写入 `scripts/data/keymap-covers/checksums.txt`。`--check` 复算摘要并检查 PNG 格式和尺寸，避免不同平台的字体影响验证。修改原画或布局后，重新生成并一起提交图片和摘要。

九宫格封面除插画原图外统一使用莫兰迪配色，并通过四组正交视觉通道表达方案谱系与演进关系（仅供文档与后续维护对照，不印在按钮图上）：

- **3D 凸起边框形状与线型（谱系代际）**：上游经典三套（四拼、键道、三拼）采用四角 45° 切角匾额与雕槽双实细线；现行无调双拼四套（兰道、兰拼、鹤道、鹤拼）采用标准圆角与厚实单线浮雕；带调双拼两套（莲道、鹮道）采用对角叶瓣外廓与点划虚线雕边。
- **边框莫兰迪主色与左上角键域微标**：四拼（`21×5`）雾霾钢蓝、经典 21×21（键道／三拼）古铜暖金、零飞 21×21（兰道／兰拼）青瓷灰绿、无重 21×26（鹤道／鹤拼）赤陶暖杏、带调 21×21（莲道，`21×21·调`）烟粉藕荷、带调 21×26（鹮道，`21×26·调`）暮霞朱砂，避免五个 21×21 共用同一绿边。
- **底部纯净渐层与右下角单字几何印（系别）**：道系五套采用苍青渐层与青绿方印「形」；拼系三套与四拼采用绛梅／雾蓝渐层与圆印「调」，不加底纹与内框。
- **左下主名与右上四字继承签的莫兰迪「同字同色」递进色谱**：右上角分别标为「经典四拼」「带调兰道」「带调鹤道」「经典键道」「零飞键道」「无重兰道」「经典三拼」「零飞三拼」「无重兰拼」；同字跨卡严格同色——「键」古铜→「兰」丁香→「鹤」赤陶→「莲」藕粉／「鹮」朱霞，「三」与「四」同用雾蓝，「道」苍青、「拼」绛梅。

声母位移 link 的纯算法核心来自 benchmark 仓库，并以 `scripts/vendor/keymap-link-colors.js` 固定快照进入本仓库；共享范围仅包括首选色与候选池、OKLab `0.18` 门槛、同图 link 颜色不重复、DSATUR 动态求解及最终验证。本仓库自己的 `scripts/lib/keymap-link-colors.ts` 把 `Mapping.initialMap` 适配成核心所需的语义状态，SVG/PNG 渲染、键帽粗细、W/Y 卡片样式和产物测试仍由本仓库负责；benchmark 的 HTML 注入器与浏览器全量审计器不属于共享核心。

冰雪鹮道与冰雪莲道的声调已进入主码，键位图使用声调分区底色：二三声绿、四声蓝、一轻声黄，每键标注实际可用声调，`0` 表示轻声；同一韵组跨排保持同一前景色。两套配色集中在 `scripts/lib/toned-colors.ts`，调区采用低饱和的油画色，鹮道五辅使用灰玉绿／雾蓝宝石底和旧金边，同时表达声调与辅键身份；莲道纯形辅采用灰紫。亮色五辅使用灰绿墨字母、棕与紫字根，暗色使用灰玉白字母、麦金与灰丁香字根，减少纯黑白反差。韵母通过按字体轮廓自适应宽度的衬底保持跨键同色。生成器同时输出莲道、鹮道的 `.dark.svg` 与 `.dark.png`。桌面助手每次打开时按窗口主题选取暗色版本，缺少暗色图时沿用原图。三个手机后端按亮暗配色选择对应完整图。冰雪鹮道的实际调值取自冻结的完整音节码表，因此 B 键随 R2 布局标「1/0」，使用一轻声区的黄色。其他方案继续以声韵占用区分底色，独立调辅与主码内的声调分区分别表达。

更新共享核心时，在 benchmark 仓库先完成测试与提交，再运行 `bun scripts/sync-keymap-link-colors.ts --source <shuangpin-layout-benchmark 路径>`；脚本复制上游文件并更新来源提交和 SHA-256。普通生成和 CI 只运行 `bun scripts/sync-keymap-link-colors.ts --check`，只校验仓库内快照，不依赖相邻工作树；本机需要核对两仓库时可额外传入 `--source`。

九套布局的键位图由 `scripts/generate-keymaps.ts` 生成。独立的纯双拼热力图工具从 benchmark HTML 的压缩数据中读取日常文稿键频，无需浏览器。复现十二方案的全按键热力图时，请在[完整研究工作树](https://github.com/ChenZhu-Xie/rime-snow-pinyin/blob/28bbd30cfce67f14027329d278610002eeaee734/justfile)中运行 `just benchmark-heatmaps`，该命令依赖冻结报告并更新完整版 README。

```powershell
$benchmark = "D:\path\to\shuangpin-layout-benchmark"
bun scripts/generate-keymaps.ts
bun scripts/导出神韵热力图.ts "$benchmark\a7_CKT_R11.html" --21x26
bun scripts/导出神韵热力图.ts "$benchmark\a7_CKT_R11.html"
bun test --cwd scripts fixed-corpus/test/keymap-link-colors.test.ts fixed-corpus/test/keymaps.test.ts
```

本机开发时运行：

```powershell
cargo build --release --locked --manifest-path tools/keymap-helper/Cargo.toml
New-Item -ItemType Directory -Path lua/snow/bin -Force | Out-Null
Copy-Item tools/keymap-helper/target/release/snow-keymap.exe lua/snow/bin/snow-keymap-windows.exe
Copy-Item tools/keymap-helper/target/release/snow_keymap_launcher.dll lua/snow/bin/
Set-Content -LiteralPath lua/snow/bin/desktop-v4.enabled -Value v4
```

若 `snow-keymap-windows.exe` 已在运行，先结束该进程再执行 `Copy-Item`。重新部署不会替开发者执行构建、复制或进程重启。

macOS 和 Linux 构建产物分别命名为 `snow-keymap-macos` 与 `snow-keymap-linux`。修改 helper 后运行 `cargo test --locked --manifest-path tools/keymap-helper/Cargo.toml`；修改皮肤入口或资源后运行 `bun test --cwd scripts fixed-corpus/test/keymaps.test.ts` 并实际生成两种皮肤。

Windows 发布构建后运行 `./tools/keymap-helper/tests/windows-launch.ps1`，使用独立的中文及空格临时路径检查 DLL 直接启动、首帧绘制、首次居中及前台焦点不变；脚本只关闭自己启动的测试进程并清理本次临时目录，不访问真实输入法的命令文件。该检查同时接入 Windows Actions。

Unix 启动测试通过后台 shell 传递额外的高编号管道写端，首帧显示后检查读端已收到文件结束信号。键位图和快捷键两个通道均须通过，报告中的 `host_descriptor_closed` 记录结果。

macOS 与 Linux 发布构建后运行 `python3 tools/keymap-helper/tests/unix-launch.py --helper tools/keymap-helper/target/release/snow-keymap --output output/keymap-desktop`，检查后台 shell 返回、首次提交图像、原生窗口可见性、显示器居中、前台焦点、连续三次缓存显隐及方案跟随。macOS 用 `bash tools/keymap-helper/build-macos.sh` 生成并以临时签名校验双架构产物，测试时把 `--helper` 指向 `tools/keymap-helper/target/universal/snow-keymap`。Actions 在 Intel Mac、Apple 芯片 Mac 与 Xvfb／Openbox 的 X11 桌面运行此检查；另在无 X11 的 headless Weston 中加 `--wayland`，检查真实 Wayland 协议中的 surface 销毁与重开，后者不验证桌面位置或键盘焦点。测量从测试命令写入及 shell 启动开始，窗口可见性由轮询观察，提交图像表示 `softbuffer` 成功提交缓冲区；这些时间不等于实际输入法的硬件按键到屏幕亮起延迟，也不代表清空系统文件缓存后的冷启动。每次结果与日志随 Actions 构件保存。

macOS 显式使用 Accessory 激活策略并关闭启动时强制激活，避免 helper 按普通应用的默认策略抢走前台。X11 在首次映射前设置 EWMH `_NET_WM_USER_TIME=0`，请求窗口管理器保留前台焦点，同时允许用户主动点击浮窗获得焦点；Linux X11 运行环境需提供 `libxkbcommon-x11`（Debian／Ubuntu 包名为 `libxkbcommon-x11-0`）。原生 Wayland 不支持 winit 的 `set_visible` 与绝对定位：隐藏时释放窗口及显示 surface，后续按键重建窗口，保留字体、已解析 SVG 和栅格图缓存；隐藏期间的方案跟随不建窗口。位置和置顶行为由 Wayland 合成器决定，不能保证显示器或宿主窗口居中。X11、macOS 与 Windows 仍复用原生窗口。

诊断时设置环境变量「SNOW_KEYMAP_TRACE=1」，在命令文件旁新建同名 .trace 文件记录事件耗时。已有文件不会被覆盖或追加，默认不写日志。
