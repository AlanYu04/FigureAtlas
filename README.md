# FigureAtlas

**让智能体画科研插图，自己接着改。** 从文字和手选的参考风格出发，把图稿带到 PowerPoint、Figma 或矢量编辑器里。文字、路径和对象分组分别保留。

[下载项目](https://github.com/AlanYu04/FigureAtlas/archive/refs/heads/main.zip) · [先选参考](docs/BOARD.md) · [给智能体的指南](docs/AGENT_GUIDE.md) · [可编辑示例](docs/GALLERY.md) · [文档](docs/README.md) · [更新记录](docs/CHANGELOG.md)

![FigureAtlas 工作流程。小熊根据需求与手选参考提出构图，松鼠分层绘制，翠鸟检查两条航线，作者接手修改。](media/figureatlas-team.png)

[下载可编辑 PowerPoint](https://github.com/AlanYu04/FigureAtlas/raw/refs/heads/main/samples/coast.pptx) · [预览 SVG](samples/coast.svg) · [获取图层 JSON](samples/coast.json) · [导入 Figma](figma/README.md)

<sub>上图是 AI 绘制的流程插画。右侧海图另用 FigureAtlas 分层重绘，船、岛、灯塔和航线可分别编辑。</sub>

## 先选参考，再出稿

打开 `board.html`，一屏看一张图。**左滑选入整张图，右滑跳过**，也可以按 ← / →。在清单模式里细选要借鉴的部分，例如只用第一张的构图和第二张的配色。确认后，把清单交给绘图智能体。个人参考不随项目分发。

打开「我的偏好」，可以把选图和对话里的画风要求按用途保存。下次挑图时，先匹配本次任务，再参考你选过的主题、配色和构图。[如何管理本机偏好](docs/BOARD.md#让下次选图记住画风)

[选材工作台与出稿指南](docs/BOARD.md) · [让规划、绘制和三位评审协作](docs/BOARD.md#接入模型) · [从采纳的改稿中学习](docs/BOARD.md#只从采纳的版本学习)

## 试着只改一条航线

把项目目录交给 Codex、Gemini 或其他能读写文件的智能体，发出这条指令。

> 先读 docs/AGENT_GUIDE.md。打开 samples/coast.json，把上方航线和它的箭头换成紫色 #7650B2，保留虚线和位置。其他对象原样保留。给我修改前后的 SVG、可编辑 PPTX 和 Figma 导入文件。

也可以在项目根目录用 Node.js 22 直接完成。已有图稿可离线编辑和导出，无需 Skydive、模型密钥或安装 npm 依赖。

```sh
node tools/deliver.js samples/coast.json original
node tools/edit.js original/figure.scene.json 'Upper route' stroke '#7650B2' | \
  node tools/edit.js - 'North arrowhead' fill '#7650B2' | \
  node tools/deliver.js - revised
```

比较 `original` 和 `revised` 两个新目录。用 `figure.pptx` 修改形状和文本框，用 `figure.svg` 排版。下次改图时交给智能体 `figure.scene.json`，也可以用 Figma 插件导入。检查建议保存在 `review.json`。

[从一段文字构思新图](docs/AGENT_GUIDE.md#从纯文字开始) · [同一任务的两种构图](docs/GALLERY.md#两种构图) · [看 10 秒分层动画](media/orbit.mp4?raw=true)

## 让下一张图更像你

- **挑参考。** 打开本地 `index.html`，在「快筛」里按 ← 跳过、→ 保留。分组挑过的配色可以直接在「作品」试用，偏好 JSON 可交给智能体。[快筛与上手](docs/START.md)
- **找素材。** 搜索火焰、雪花、小熊和机器人。[1,849 个 SVG](docs/VECTORS.md) 中有 1,767 个支持原生分层导出。[参考检索](docs/PAPERS.md) 支持 arXiv 和 Crossref。
- **分工改稿。** 可配置模型负责规划、布局、颜色与语义评审。本地程序负责图层、导出和格式检查，作者决定哪些修改值得采用。[模型配置](docs/AGENT_GUIDE.md#从纯文字开始)

个人图库和手选记录默认留在本机。联网检索发送查询条件，`direct` 会向指定模型服务发送任务、必要原文、可选风格摘要和生成的图层。使用外部智能体前请确认它的文件访问范围。

[参与贡献](.github/CONTRIBUTING.md) · [接口](docs/API.md) · [第三方素材许可](licenses/)。项目代码许可证尚未选定。
