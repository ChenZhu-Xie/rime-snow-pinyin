桌面端在中文模式按 `Ctrl+F` 查看当前方案的分组快捷键表，输入过程中也可查看；各方案的大写连字与结构略码见 `e`／`v` 键位图底部。元书、同文与鸿蒙超越七款皮肤均含完整图和大写键详情页，下滑切页、上滑返回中文键盘。

安装全部十一套方案请下载 `snow-pinyin-full.zip`；原有五套方案使用 `snow-pinyin.zip`，六套番外可用同轮 `snow-pinyin-extra.zip` 叠加。元书、同文、超越皮肤分别下载对应 skin 包，鸿蒙超越方案使用专用 `snow-pinyin-chaoyue.zip`。

八个附件：`snow-pinyin.zip`、`snow-pinyin-extra.zip`、`snow-pinyin-full.zip`、`snow-pinyin-build.zip`、`snow-pinyin-chaoyue.zip`、`snow-pinyin-skins-hamster.zip`、`snow-pinyin-skins-trime.zip`、`snow-pinyin-skins-chaoyue.zip`。GitHub 与 Gitee 提供同一批文件并逐项核对 SHA-256。

验证：[main 非 macOS 门禁](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/49830968639/attempts/1) 31 项通过，包括十一套方案 × librime 1.13.1／1.17.0、统一延迟预算、脚本与映射检查、Windows/Linux 桌面及皮肤验证。macOS runner 因 GitHub 容量不足未获调度，本轮按用户要求不等待、不宣称其通过。Windows/Linux helper 从本次源码重新构建；macOS 双架构 helper 复用 [48981205615](https://github.com/ChenZhu-Xie/rime-snow-pinyin/actions/runs/48981205615) 的成功构件（SHA-256 `1272a9158f19875ffeb2b21759a51c73d24b71e014e28b80271ce27dc7224cce`），与当前 macOS 实现只相差快捷键窗口标题，命令协议、绘图及交互逻辑一致。鸿蒙安装包另通过同包双内核和交叉加载验证。

附件源码：`39aa426b379e04988b86aa6ced814c006e55788c`（main）；标签仍指向 `5607667979906e299c6983bf60de6bf0cb61a79d`。自动生成的源码归档对应原标签，附件对应以上构建提交。手机皮肤实际导入与手势仍需真机验收。
