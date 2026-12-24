![FigureAtlas · 作者挑选两条航线的画法，规划、绘制和评审围绕同一份分层海图协作。](media/motivation.png)

**在你常用的 AI 对话里画科研图。** 把项目和论文交给 Codex 或能读写本地文件的助手。助手找参考、出稿和修改，你在选图台挑画法，在原对话里提意见。

[给智能体的入口](AGENTS.md) · [快速上手](docs/AGENT_GUIDE.md#用对话带着作者选图) · [可编辑示例](docs/GALLERY.md) · [文档](docs/README.md) · [更新记录](docs/CHANGELOG.md)

## 第一次使用

> 帮我画论文的方法图。先看检索和比较两个步骤怎么表达，再让我选画法。

助手读完材料，从你授权的收藏和图库里找参考，发来本机选图台链接。你也可以只说「这次只挑构图和配色」。只问用途或要求部署时，助手会先说明项目或检查环境。

1. **选参考。** 一屏一张，**← 留下、→ 跳过、Z 撤销、空格放大或收起**。默认依次看任务表达、构图、画风、原图配色、成套色板、图标和字体。每类至少 20 个不同的可预览候选。同一类连续看，也能手动换类、提前结束或下次续选。
2. **核对选择。** 点击「结束筛选」，回到原对话说「选好了」。助手按类别总结你给这张图选了什么，然后停下。只留构图就只借鉴构图。
3. **出稿与修改。** 说「按这些选择画第一稿」。左选草稿后可拿到 SVG、可编辑 PowerPoint 和 Figma 可导入的图层 JSON。继续说「保留颜色，只换排版」，可以反复改稿。
4. **决定下次沿用什么。** 例如「这版定稿，以后画方法图沿用这版构图和字体」。助手只把你指定的方面绑定到这份定稿。

选图与绘制需要 Node.js 22+，无需另配模型密钥。内置 12 张原有作品、20 张操作示意图、24 套色板、24 份字体样张和多系列图标。[接入自己的图库](docs/AGENT_GUIDE.md#接手与启动)后，候选不足时用标明来源的离线示例补齐。导出后编辑文字需要本机有对应字体。图库、投票和稿件保存在本机，对话材料由你所用的助手处理。

## 需要进一步了解绘制与评审时

以下是独立的双稿工具，仅在明确要求时使用。对话选图台的定稿复用操作见[助手指南](docs/AGENT_GUIDE.md#记忆范围)。

- **规划与绘制**　已有步骤时直接绘图。只有任务描述时，规划器先整理提纲。绘图程序为每份稿件创建具名图层，检查文字和布局。
- **评审与选择**　默认在本机检查。启用模型后，三位评审分别从内容、布局和风格出发，读取两稿的摘要，返回选择与理由。先比较本机发现的问题数，数量相同再看多数票。
- **保留修改**　确认参考只规定这次可以借鉴什么。定稿后用 `accept` 保存采纳的修改，下次通过 `--memory` 读取。

[可编辑的技术图](docs/GALLERY.md#可编辑架构图) · [PowerPoint 源稿](https://github.com/AlanYu04/FigureAtlas/raw/refs/heads/main/samples/architecture.pptx) · [SVG](samples/architecture.svg) · [Figma 图层 JSON](samples/architecture.json)

<details>
<summary>展开查看各模块传递的消息</summary>

| 环节 | 传递的内容 |
| --- | --- |
| [选材](tools/brief.js) | 确认的清单生成绘图说明和风格提示。只选配色时，构图和字体不会跟着进入提示。 |
| [规划](src/pilot.js) | 任务 `brief`、用途 `role`、必留文字 `required` 和风格摘要生成标题 `title` 与步骤 `steps`。已有步骤时直接绘制。 |
| [绘制与检查](src/team.js) | 两套布局分别生成具名图层，检查文字、边界、对比度和分组。 |
| [并行评审](src/council.js) | 评审读取提纲、画布、文字框位置和问题数等摘要，各自返回 `choice` 与 `reason`。本地问题较少的一稿优先，问题数相同再按多数票推荐。 |
| [作者采纳](tools/create.js) | 作者选择并修改图稿后，用 `accept` 把布局、色彩和图标关联留给下次同类任务。 |

</details>

## 可选的手动编辑方式

打开 `board.html`，点 **试画风 → 自由组合**。在图下改步骤和说明，点图标换素材。可以让中间几步并行，也可以按顺序画。构图、配色、字体、图标外形、密度与图名都能单独调整。

想保留原来的配色和图标，只换构图？在「用一句话改画风」输入「换个排版，其他不动」，检查建议后点「预览改动」。两份候选都可查看。当前稿能直接下载 SVG、可编辑 PowerPoint、Figma 图层和可再次打开的任务 JSON。浏览器中的渲染与反馈识别都在本机运行。

[查看组合与导出指南](docs/BOARD.md#自由组合) · [试用并行评审任务](samples/mix-review.json)

手动工作台还可查看[自然图谱](samples/styles/field.svg)、[期刊版画](samples/styles/press.svg)和[工程轴测](samples/styles/studio.svg)，或使用[逐项审核](docs/BOARD.md#方法图逐项审核)。这些入口供已有工作台用户使用，对话选图统一走[原生选图台](docs/AGENT_GUIDE.md#用对话带着作者选图)。

## 试着只改一条航线

[下载海图 PowerPoint](https://github.com/AlanYu04/FigureAtlas/raw/refs/heads/main/samples/coast.pptx) · [预览 SVG](samples/coast.svg) · [获取图层 JSON](samples/coast.json) · [导入 Figma](figma/README.md)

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

- **续选。** 回到原对话说「继续选上次的方法图」。助手会核对已保存的类别和进度。旧版[快筛](docs/START.md)按键方向不同，请用原选图台链接。
- **找素材。** 搜索火焰、雪花、小熊和机器人。[5,120 个 SVG](docs/VECTORS.md) 分 27 类，其中 5,038 个支持原生分层导出。[参考检索](docs/PAPERS.md) 支持 arXiv 和 Crossref。
- **分工改稿。** 可配置模型负责规划、布局、颜色与语义评审。本地程序负责图层、导出和格式检查，作者决定哪些修改值得采用。[模型配置](docs/AGENT_GUIDE.md#从纯文字开始)

个人图库和手选记录默认留在本机。联网检索发送查询条件，`direct` 会向指定模型服务发送任务、必要原文、可选风格摘要和生成的图层。使用外部智能体前请确认它的文件访问范围。

[参与贡献](.github/CONTRIBUTING.md) · [接口](docs/API.md) · [第三方素材许可](licenses/)。项目代码许可证尚未选定。
