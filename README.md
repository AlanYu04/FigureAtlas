<div align="center">

# FigureAtlas

在你常用的 AI 对话里画科研图：先看两分钟纯图定画法，再出能直接进 PowerPoint、SVG 和 Figma 改的分层矢量图。

**简体中文** · [English](README_EN.md) · [在线对比页](https://alanyu04.github.io/FigureAtlas/showcase.html) · [改图实录](docs/WALKTHROUGH_ZH.md) · [预存风格](presets/index.json) · [智能体入口](AGENTS.md)

</div>

<br/>

![FigureAtlas · 作者挑选两条航线的画法，规划、绘制和评审围绕同一份分层海图协作。](media/motivation.png)

用文字跟 AI 形容“要什么画风”往往说不清楚，直接生图出来的又是没法改字换线的位图。FigureAtlas 把这件事拆成两步：先在本地浏览器里只看纯图左右划选，让助手对照你留下和跳过的图弄明白你要什么；再用具名图层画出结构化矢量图，一次导出 **SVG、2× PNG、原生 PPTX 和 Figma 图层**。

仓库本身自带 **11,961 张去图注论文参考图**、**5,120 个开源矢量图标**（其中 5,038 个支持原生分层导出）、**360 套色板**和 **24 套字体样张**。只需要 **Node.js 22+** 和本机装好的 Chrome / Chromium / Edge，不用配 API Key，也不用装 npm 依赖。

---

## 画出来的成品（附可编辑源稿）

下面两张图都是用这套流程直接画出来的，每张都过了零重叠和对比度检查，点下面的链接可以直接下载 PPTX / SVG / Figma 源文件改字换色：

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="media/showcase/v4_1-final.png"><img src="media/showcase/v4_1-final.png" alt="FigureAtlas 方法总览图"/></a>
      <p align="center">
        <strong>FigureAtlas 方法总览图</strong><br/>
        <sub>上二下一顺时针闭环 · 9 个库内彩色矢量图标</sub><br/>
        <a href="media/showcase/figureatlas-method.pptx">PPTX</a> ·
        <a href="media/showcase/figureatlas-method.svg">SVG</a> ·
        <a href="media/showcase/figureatlas-method.scene.json">Figma JSON</a>
      </p>
    </td>
    <td width="50%" valign="top">
      <a href="media/showcase/icml-specdec-final.png"><img src="media/showcase/icml-specdec-final.png" alt="Speculative Decoding ICML 2023 重绘"/></a>
      <p align="center">
        <strong>Speculative Decoding（ICML 2023 重绘）</strong><br/>
        <sub>刷完 40 张图一次出稿 · 含原论文精确曲线与公式</sub><br/>
        <a href="media/showcase/icml-specdec.pptx">PPTX</a> ·
        <a href="media/showcase/icml-specdec.svg">SVG</a> ·
        <a href="media/showcase/icml-specdec.scene.json">Figma JSON</a>
      </p>
    </td>
  </tr>
</table>

我们也把从第一版丑草稿改到终稿的完整对话和中间图留了下来，方便大家看具体怎么跟助手配合：

![FigureAtlas 4 轮改图演进对比](media/showcase/evolution-banner.png)

<p align="center">
  <a href="docs/WALKTHROUGH_ZH.md">中文改图实录</a> ·
  <a href="docs/WALKTHROUGH.md">English Walkthrough</a> ·
  <a href="https://alanyu04.github.io/FigureAtlas/showcase.html">在线拖动对比 v1 和 v4.1</a>
</p>

---

## 怎么用

### 1. 拉取代码

仓库打包了完整的 11,961 张离线参考图（约 920 MB），建议用 `--depth 1` 浅克隆：

```sh
git clone --depth 1 https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas
```

支持 macOS、Windows 和 Linux，本地有 Node.js 22+ 和 Chrome / Chromium / Edge 就能直接跑。

### 2. 在 AI 助手里开画

用 Claude Code、Codex、Cursor 或其他能读写本地文件的助手打开这个目录，发一句类似的话：

> 先读 `skills/figure-atlas/SKILL.md`，根据我的论文草稿画一张方法图，先开选图台让我挑参考。

接下来的过程分三步：

1. **刷 40 张纯图。** 助手会在本地空闲端口打开选图页（构图、画风、配色、图标各 10 张，隐藏了图注）。一屏一张，按 **`←` 留下、`→` 跳过、`Z` 撤销、`空格` 放大**，刷完回对话说「选好了」。
2. **对照留弃、定构图。** 助手把你留下和跳过的图拼在一起看，说明你喜欢和排斥的点，并明确点出要参考哪张构图骨架，确认后再动笔。
3. **分阶段出图。** 先出黑白线框确认排布，再上色、加图标并肉眼核对，最后过一遍重叠和对比度检查，导出 SVG、2× PNG、原生 PPTX 和 Figma 图层 JSON。只有你明确说「定稿并记住这版风格」时，偏好才会写进本机记忆。

---

## 作者预存的参考风格（可选）

如果你不想先刷图，或者刚好喜欢上面那两张图的调子，仓库在 [`presets/`](presets/index.json) 里预存了 3 套风格配置。**这些只作为起步参考，不会强行覆盖你的选择**——只要你走选图台或在对话里提要求，系统永远按你的偏好画。

| 风格 ID | 特点 | 参考图与源稿 |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | 作者参考：上二下一顺时针闭环、无边框色块、加粗字阶、彩色矢量角色 | [成品图](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | 作者参考：左侧曲线与指标栏 + 右侧上下双案例流 + 底部图例 | [成品图](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | 备选对照：纯白底、1px 细描边、单主色与线框图标（传统期刊风） | [示例](samples/architecture.svg) |

想直接拿来试手，在对话里说一句「先看内置预存风格，直接用 `alan-analytical-dual` 当起步参考画这张图」就行。

---

## 只想改已有图里的某一处

导出的图形、文字和图标都是独立具名图层，后续不用整张重画。可以拿仓库自带的海图试一下（[PPTX](samples/coast.pptx) · [SVG](samples/coast.svg) · [图层 JSON](samples/coast.json) · [导入 Figma](figma/README.md)）：

> 打开 `samples/coast.json`，只把上方航线和箭头改成紫色 `#7650B2`，虚线、位置和其他对象原样不动，导出修改后的 SVG、PPTX 和 Figma 文件。

---

## 其他工具与文档

<details>
<summary>展开查看：自检测试、手动工作台（board.html）、命令行说明与文档目录</summary>

- **运行自检**：`node --test tests/*.test.js`（共 339 项测试）
- **常用命令**：
  ```sh
  node tools/studio-draw.js presets                                      # 查看预存参考风格
  node tools/studio-draw.js start .private/my-fig --role "方法" --brief "..."
  node tools/studio-draw.js gate .private/my-fig                         # 收口并生成留弃对照图
  node tools/studio-draw.js icons "robot" --color-only                   # 搜索内置彩色矢量图标
  ```
- **手动组合**：直接用浏览器打开 `board.html`（说明见 [工作台指南](docs/BOARD.md)）
- **相关文档**：
  - [中文改图实录](docs/WALKTHROUGH_ZH.md) · [English Walkthrough](docs/WALKTHROUGH.md) · [在线对比页](https://alanyu04.github.io/FigureAtlas/showcase.html)
  - [智能体入口](AGENTS.md) · [技能说明](skills/figure-atlas/SKILL.md) · [底层命令与选图服务](docs/AGENT_GUIDE.md)
  - [可编辑示例](docs/GALLERY.md) · [5,120 矢量素材](docs/VECTORS.md) · [色板说明](docs/PALETTES.md) · [自建扩库](docs/PRIVATE_LIBRARY.md) · [接口文档](docs/API.md) · [更新记录](docs/CHANGELOG.md)

</details>

---

## 隐私、参考图说明与许可

- **隐私**：个人选票、已确认偏好和未发表稿件默认都留在本地，不自动上传。
- **许可**：项目源码使用 [MIT 协议](LICENSE)；内置开源矢量图标遵循各自上游许可，见 [`licenses/`](licenses/)。
- **论文参考图说明**：仓库里附带的论文缩略图仅用于非商业性的学术研究、版式检索和风格参考，不用于照搬或分发原图内容；原图版权归原作者、会议与出版方所有。如您是版权方并希望移除某张参考缩略图，请提 Issue，我们会第一时间删除。

[MIT License](LICENSE) · [参与贡献](.github/CONTRIBUTING.md) · [第三方素材许可](licenses/) · [全部文档](docs/README.md)
