# 可编辑作品

[返回首页](../README.md) · [配图步骤](AGENT_GUIDE.md) · [导入 Figma](../figma/README.md)

## 可编辑架构图

[![从任务、提纲和候选图到评审、交付与采纳记忆的架构图](../samples/architecture.svg)](../samples/architecture.svg)

[PowerPoint](../samples/architecture.pptx?raw=true) · [图层 JSON](../samples/architecture.json) · [首页立体插画](../media/method.png)

技术版采用 FigureAtlas 原生图层，包含 24 个分组和 53 个文本框。用 PowerPoint 直接改字和连线，或将 JSON 交给 Figma 插件。每个图层都有唯一名称。下面的命令只改 A 稿的小船船身，B 稿和页眉里的船保持原色。

```sh
node tools/edit.js samples/architecture.json 'Candidate A · Sailboat · Hull' fill '#006F73' | \
  node tools/deliver.js - architecture-export
```

## 海岛航线

[![两条航线绕过海岛](../samples/coast.svg)](../samples/coast.json)

[打开 PowerPoint 源稿](../samples/coast.pptx?raw=true) · [复现首页的改色步骤](../README.md#试着只改一条航线)

运行 `node tools/coastal-map.js > coast.json` 可以从头生成这张图。上方虚线名为 `Upper route`，对应的箭头名为 `North arrowhead`。它们分别使用描边色与填充色。

## 两种构图

> 先读 docs/AGENT_GUIDE.md。一艘船第二次驶向同一座灯塔。请用一张海图比较两条航线，再画一版解释船怎样利用上次的地图。先给我看两种构图，船、岛、航线和文字分别成组。

| 讲清问题 | 展开过程 |
| :---: | :---: |
| [![两条航线如何绕开海岛](../media/navigation.svg)](../media/navigation.svg) | [![局部观测、地图和重新规划](../media/route.svg)](../media/route.svg) |

[导出这两张图](AGENT_GUIDE.md#导出示例作品) · [试试只改一个图层](#只改一个图层) · [看 10 秒分层动画](../media/orbit.mp4?raw=true)

## 只改一个图层

![轨道颜色调整前后](../media/figureatlas.png)

```sh
node tools/deliver.js samples/orbit.json original
node tools/edit.js original/figure.scene.json Orbit stroke '#E65D24' | node tools/deliver.js - orange
```

比较两份 `figure.scene.json`。只有 `Orbit` 的描边颜色不同。[回归测试](../tests/orbit.test.js)逐项验证这个差异。修改时命中重名图层会停止。交付命令只写新目录，保留上一轮结果。

## 一段经历，两种决策

[![两条路径共享一个观察](../samples/recall.svg)](../samples/recall.json)

## 从草稿到图层

[![蝴蝶的形状、斑纹与翅脉分别成组](../samples/orchestra.svg)](../samples/orchestra.json)

## 星环插图

![用矢量图层绘制的星环](../media/atlas.png)

在 [导出示例作品](AGENT_GUIDE.md#导出示例作品) 里可以找到上面几张图的重建命令。想在浏览器里直接改字、换色和移动分组，请看[本地编辑器录像](../media/walkthrough.mp4?raw=true)。

首页的[宣传插画](../media/motivation.png)和[立体架构图](../media/method.png)由图像生成工具绘制，均为 PNG。这里提供另行制作的分层技术版和海图示例。
