# 候选注释

带标签的候选补码注释采用「标签 编码」，标签与编码之间留一个空格。每个可选编码的首字母大写，突出接下来要按的键，其余字母保留小写；`/` 分隔可选编码。大写只用于显示，实际仍按对应的小写键。

词语和声声补码的字位下标紧跟对应字母，按各方案实际辅序跳过已经输入的辅码；单字补码省略字位下标。无嵌套时不加括号，声声标签与辅码标签之间不加分隔点，连接键直接接在核心编码之后；需要分组时仅外层使用半角 `(...)`。这些注释只改变显示，不改变候选正文、排序或上屏内容。

| 显示示例 | 含义 |
| --- | --- |
| `形 Uo` | 单字接下来可补 `uo`，首字母突出下一键 `u` |
| `形 U₁o₃` | 词语接下来按第一、三字取形辅 `uo` |
| `形 U₁o₃/I₁a₃` | 可补 `uo` 或 `ia`，每组分别突出首键并标明字位 |
| `调 U₂o₁` | 接下来按第二、一字取调辅 `uo` |
| `声声形 U₁o₁` | 声声二字词接下来取第一字的两辅 `uo` |
| `声声调笔 U₂o₂/I₂a₂` | 声声二字词可补第二字的两种调笔编码 |
| `声声` | 声声二字词的可用辅码已用尽 |
| `声声 Qz` | 单声母输入时预览的声声空桶词，显示完整两键入口 |
| `声韵 Qm` | 单声母输入时提示单字的完整声韵码 |
| `__有 续 A` | 连接词追加「有」，继续输入 `a` 可保留当前连接结果 |
| `630: Yx` | 长简拼候选对应的 630 简码为 `yx` |
| `xR (x 形 A)` | 大写连接键 `R` 直接接在核心 `x` 后，括号仅对原始预编辑分组 |

输入栏以 `形 Ai`、`笔 O`、`调笔 U` 等标记已输入的辅码，首字母大写用于突出这一组辅码；候选旁的同类标签则提示接下来可补的码。连接候选需要解释原始输入时，使用外层小括号分组，例如 `xR (x 形 A)`。冰雪一拼中表示并击等编码语义的大小写仍按原规则显示；拼写代数中供内部路由识别的方括号不属于展示分组。

## 小狼毫字体

英文字母 `A–Z`、`a–z` 和数字下标 `₀–₉` 使用本机 Rio 同款 `JetBrainsLxgwNerdMono`。同字号下，本机这款字体的英文字宽为 `0.6 em`，比更纱 Term SC 和 Ubuntu Mono 的 `0.5 em` 宽 20%；这里比较字符占位宽度，实际字形观感还受笔画与字高影响。本机微软雅黑不含数字下标字形，须显式指定覆盖该范围的字体，保证辅码字位下标正常显示。中文、标点和普通数字沿用本机原来的 `Microsoft YaHei`；其他机器应将配置末尾的 `Microsoft YaHei` 换成原来使用的字体。

字体由小狼毫前端加载；其他机器须先安装同名字体，再将以下配置合并到 `weasel.custom.yaml` 的 `patch` 下并重新部署。字体文件不随方案分发，本机配置文件也不纳入 Git。字体家族名、字符范围和回退规则见[小狼毫字体设置](https://github.com/rime/weasel/wiki/字體設定)。

```yaml
patch:
  "style/font_face": "JetBrainsLxgwNerdMono:41:5A, JetBrainsLxgwNerdMono:61:7A, JetBrainsLxgwNerdMono:2080:2089, Microsoft YaHei"
  "style/label_font_face": "JetBrainsLxgwNerdMono:41:5A, JetBrainsLxgwNerdMono:61:7A, JetBrainsLxgwNerdMono:2080:2089, Microsoft YaHei"
  "style/comment_font_face": "JetBrainsLxgwNerdMono:41:5A, JetBrainsLxgwNerdMono:61:7A, JetBrainsLxgwNerdMono:2080:2089, Microsoft YaHei"
```

范围采用十六进制 Unicode 码位：`41:5A` 对应 `A–Z`，`61:7A` 对应 `a–z`，`2080:2089` 对应 `₀–₉`。`font_face` 同时用于候选正文和小狼毫窗口内的预编辑文字，`label_font_face` 用于序号，`comment_font_face` 用于注释；行内预编辑的字体仍由宿主应用决定。

## 小狼毫间距

在本机 `weasel.custom.yaml` 的 `patch` 下合并以下设置，重新部署生效：

```yaml
patch:
  "style/layout/hilite_spacing": 2
```

此项同时影响序号与候选、候选与注释的基础间距。本机原值为 4；2 更紧凑。小狼毫 0.17.4 的[竖排布局实现](https://github.com/rime/weasel/blob/0.17.4/WeaselUI/VerticalLayout.cpp#L163-L175)会让有注释的候选共用一列，以其中最长候选确定列起点；窗口被最小宽度或输入栏撑宽时还会进一步右移。因此缩小基础间距只能减少固定留白，短词仍可能与注释相隔较远。`align_type` 控制垂直对齐，不能让注释逐条紧贴候选。
