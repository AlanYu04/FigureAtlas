# 可编辑作品

[返回首页](../README.md) · [配图步骤](AGENT_GUIDE.md) · [导入 Figma](../figma/README.md)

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

首页的 [智能体协作插画](../media/figureatlas-team.png) 使用生成式图像工具创作，仅提供 PNG。此页的示例由项目的分层绘图程序导出。
