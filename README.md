# FigureAtlas

**让 AI 画初稿，自己改到满意。** FigureAtlas 把科研插图拆成有名字的图层。你可以换整张图的配色，移动一组对象，或只改箭头旁的一行字，再带到 PowerPoint 和 Figma 里继续编辑。

![FigureAtlas 实际操作，切换配色，点选并改写标注，拖动整组图例，撤销并导出可编辑的 PowerPoint](media/walkthrough.gif)

[观看 17 秒高清演示](media/walkthrough.mp4?raw=true) · [下载项目 ZIP](https://github.com/AlanYu04/FigureAtlas/archive/refs/heads/main.zip) · [上手指南](START.md) · [智能体接口](API.md) · [图标库](VECTORS.md)

## 跟着演示改一张图

1. **打开作品。** 解压后双击 `index.html`，选择「记忆决策」。本地编辑无需登录、安装插件或配置模型。
2. **试配色。** 从「鸢紫与琥珀」切到「青松与玫瑰」，比较两条路径是否容易区分。点「原色」就能切回来。
3. **改细节。** 点画布上的 `Shared observation`，输入 `Same view`，点「替换文字」。拖动下方图例中的箭头，整组文字和线条会一起移动。点「撤销」只退回刚才的拖动。
4. **带走图稿。** 「下载 PowerPoint」会保留形状和文本框。也可以导出 SVG，或用 [Figma 开发插件](figma/README.md) 导入「Figma 图层」文件。

想下次接着改，请在关闭网页前下载「Figma 图层」JSON。之后用「打开图稿」载入，无需安装 Figma。

## 用自己的画风

| 想做什么 | 从哪里开始 |
| --- | --- |
| 让推荐更符合自己的审美 | 到「快筛」导入参考图，按 ← 跳过、→ 保留、Z 撤销。动机、首图、方法和结果图可分开筛选，查看[排序理由](PREFERENCE.md) |
| 保留内容，比较色彩 | 在「作品」里切换原色和四套配色，或导入自己的快筛偏好，按手选颜色调整浅色填充 |
| 画自己的图 | 在「素材设计」中选择 [12 种模板](LAYOUTS.md)，替换文字、数据和图标，查看版本记录 |
| 找火焰、雪花、机器人和卡通角色 | 「矢量素材」收录 [1,849 个 SVG](VECTORS.md)。勾选「仅原生可编辑」可筛出 1,767 个适合分层导出的图标 |
| 查找参考论文 | 在「找论文」输入公开关键词，通过 Crossref 查出处并保存候选。命令行也支持 [arXiv](PAPERS.md) |

## 把文字任务交给智能体

![一只蝴蝶如何从草稿变成可以调整的形状、斑纹和翅脉](samples/orchestra.svg)

以蝴蝶为例，先告诉智能体你想标出前翅的白斑。规划智能体安排阅读顺序，绘制程序把翅形、斑纹和翅脉分层。三个评审分别检查标注有没有挤到翅膀、白斑是否清楚、箭头指的部位对不对。你决定采用哪些修改。

已有图稿时，本地就能检查文字框、对比度、图层和指定原文。需要从自然语言构思新图，或请模型判断内容是否合理时，再[接入自己的模型](AGENT_GUIDE.md)。示例允许从文字重新制作，无需上传参考图。

[绘图流程](samples/orchestra.svg) · [记忆决策](samples/recall.svg)

用 Node.js 22 在仓库根目录导出四张作品。无需安装 npm 包，目标目录应为新目录。

```sh
node tools/export-figures.js my-figures
```

单独处理一张图时，可将结构化图稿交给命令行。

```sh
node atlas.js team samples/recall.json > review.json
node atlas.js pptx review.json > recall.pptx
node atlas.js figma review.json > recall.scene.json
node atlas.js svg review.json > recall.svg
```

## 数据与许可

个人图库、手选记录和未公开稿件留在本机。联网查论文只发送检索条件。命令行的 `direct` 会把文字任务、指定原文、可选的风格摘要和生成的图层交给你配置的模型服务。分享图稿前，请检查文字和数据。

项目代码的许可证尚未选定。使用第三方图标时请附上[对应许可](licenses/)。[开发与测试说明](API.md)
