# 可编辑作品画廊

[返回首页](../README.md) · [在线对比页](https://alanyu04.github.io/FigureAtlas/showcase.html) · [导入 Figma](../figma/README.md)

## FigureAtlas 方法总览

[![FigureAtlas 方法总览](../media/showcase/v4_1-final.png)](../media/showcase/v4_1-final.png)

[PowerPoint](../media/showcase/figureatlas-method.pptx?raw=true) · [SVG](../media/showcase/figureatlas-method.svg) · [Figma 图层 JSON](../media/showcase/figureatlas-method.scene.json)

## Speculative Decoding（ICML 2023 重绘）

[![Speculative Decoding ICML 2023 重绘](../media/showcase/icml-specdec-final.png)](../media/showcase/icml-specdec-final.png)

[PowerPoint](../media/showcase/icml-specdec.pptx?raw=true) · [SVG](../media/showcase/icml-specdec.svg) · [Figma 图层 JSON](../media/showcase/icml-specdec.scene.json)

## 海岛航线（单图层改色示例）

[![两条航线绕过海岛](../samples/coast.svg)](../samples/coast.json)

[PowerPoint](../samples/coast.pptx?raw=true) · [SVG](../samples/coast.svg) · [图层 JSON](../samples/coast.json)

```sh
node tools/edit.js samples/coast.json 'Upper route' stroke '#7650B2' | \
  node tools/deliver.js - revised
```

## 两种构图对比

| 讲清问题 | 展开过程 |
| :---: | :---: |
| [![两条航线如何绕开海岛](../media/navigation.svg)](../media/navigation.svg) | [![局部观测、地图和重新规划](../media/route.svg)](../media/route.svg) |

## 其他矢量示例

| 单图层改色前后 | 两条路径共享观察 | 矢量分层插画 |
| :---: | :---: | :---: |
| ![轨道颜色调整前后](../media/figureatlas.png) | [![两条路径共享一个观察](../samples/recall.svg)](../samples/recall.json) | [![蝴蝶分层插画](../samples/orchestra.svg)](../samples/orchestra.json) |
