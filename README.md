![FigureAtlas · 可编辑的科研插图](media/atlas.png)

**在对话里画图，交付时保留可编辑的图层。** 让 Codex、Gemini 或你自己的智能体读材料、构图和改稿。你可以继续用自然语言提修改，也可以直接在 PowerPoint 或 Figma 里接手。

[下载项目 ZIP](https://github.com/AlanYu04/FigureAtlas/archive/refs/heads/main.zip) · [智能体指南](AGENT_GUIDE.md) · [示例源稿](samples/) · [图标库](VECTORS.md) · [接口](API.md)

## 同一条船，两种讲法

> 一艘船第二次驶向同一个港口。先画出它为什么需要记忆，再画出它怎么用上次的地图重新规划航线。

| 用一张海图讲问题 | 把地图展开讲过程 |
| :---: | :---: |
| [![两次航行，一条航线在岛前受阻，另一条航线沿北侧绕行](media/navigation.svg)](media/navigation.svg) | [![从局部观测到地图图层，再到新的航线](media/route.svg)](media/route.svg) |

左图让读者跟着船走，右图把视线移到船保存的信息上。两幅图共用角色和配色，构图各自服务于要讲的内容。[导出这两张图的分层源文件](AGENT_GUIDE.md#导出示例作品)

## 只改指定的图层

[![只把蓝色轨道改成橙色，地球和卫星保持原样](media/figureatlas.png)](media/orbit.mp4?raw=true)

[看 10 秒分层动画](media/orbit.mp4?raw=true) · [原始图层](samples/orbit.json)

在能读写这个项目的对话里，试试下面这句话。

> 读 AGENT_GUIDE.md。打开 samples/orbit.json，给我保留原稿。只把 Orbit 这条轨道改成橙色 #E65D24，其他对象都别动。把修改前后的图放在一起给我看，附上可编辑 PPTX、SVG 和 Figma 图层文件。

你也可以让它从自己的材料开始。

> 先读我指定的段落。给我两种构图，一种共用输入后分成两条路径，另一种把最重要的局部放大。先看黑白稿，布局定了再试配色。给每组对象起个我能认出来的名字，保留文字可编辑。

已有智能体时，无需额外开网页、安装 Skydive 或再配模型密钥。要让项目直接向模型服务发起规划和分工评审，见 [模型配置](AGENT_GUIDE.md#从纯文字开始)。

## 在本机复现上面的改图

在项目根目录用 Node.js 22 执行。无需安装 npm 包，两个输出目录都应为新目录。

```sh
node tools/deliver.js samples/orbit.json original
node tools/edit.js original/figure.scene.json Orbit stroke '#E65D24' | node tools/deliver.js - orange
```

对照两个目录里的 `figure.svg`。两份源文件只有 `Orbit` 的描边颜色不同。[回归测试](tests/orbit.test.js)逐项核对这个差异。每个目录还包含三个文件。

| 文件 | 用途 |
| --- | --- |
| `figure.pptx` | 在 PowerPoint 里展开分组，修改形状和文字 |
| `figure.scene.json` | 留给下轮改稿，或用 [Figma 插件](figma/README.md) 创建原生图层 |
| `review.json` | 查看文字框、对比度和图层检查提示，最终决定由作者做 |

## 把自己的风格带到下一张图

用「快筛」按 **←** 跳过、**→** 保留。挑过自己的参考图后，导出偏好 JSON 交给智能体。它能看到常用构图、画幅、留白和代表色的摘要。只想比较颜色时，在「作品」点不同组的「我的手选」，构图保持不变。

- [绘图流程](samples/orchestra.svg) 展示怎样把翅形、斑纹和翅脉分开画。[记忆决策](samples/recall.svg) 展示同一场景的两条路径。
- [1,849 个 SVG 图标](VECTORS.md) 包括火焰、雪花、机器人和小熊，其中 1,767 个支持原生分层导出。
- [12 种模板](LAYOUTS.md) 可作为起稿的骨架。[参考检索](PAPERS.md) 支持 Crossref 和 arXiv。
- 想用鼠标调整时，解压后双击 `index.html`。[上手指南](START.md) · [看本地编辑器操作](media/walkthrough.mp4?raw=true)。

## 数据与许可

个人图库和手选记录默认保存在本机。查论文时会发送检索条件。命令行的 `direct` 会把任务、指定原文、可选的风格摘要和生成的图层交给你配置的模型服务。使用外部智能体时，请自行确认它能读取的文件和联网范围。

项目代码的许可证尚未选定。使用第三方图标时请附上[对应许可](licenses/)。
