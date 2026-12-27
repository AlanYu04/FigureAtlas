<div align="center">

<img src="media/motivation.png" alt="FigureAtlas · 分层可编辑科研绘图" width="100%"/>

# FigureAtlas

<p><strong>在你常用的 AI 对话里画科研图：先刷两分钟纯图定画法，再出可编辑的 SVG、PowerPoint 与 Figma 图层。</strong></p>

<p>
  <a href="https://alanyu04.github.io/FigureAtlas/"><img src="https://img.shields.io/badge/Website-项目官网与宣传片-1E5BB8?style=for-the-badge" alt="Website"/></a>
  <a href="https://huggingface.co/datasets/Xiaoguanbx/FigureAtlas-Assets"><img src="https://img.shields.io/badge/Hugging_Face-11961张参考图库-C85E18?style=for-the-badge" alt="Hugging Face Dataset"/></a>
  <a href="docs/WALKTHROUGH_ZH.md"><img src="https://img.shields.io/badge/Walkthrough-4轮改图实录-33465B?style=for-the-badge" alt="Walkthrough"/></a>
  <a href="README_EN.md"><img src="https://img.shields.io/badge/Language-English-156A5D?style=for-the-badge" alt="English"/></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-485B70?style=for-the-badge" alt="MIT"/></a>
</p>

</div>

用文字跟 AI 形容“要什么画风”往往说不清楚，直接生图出来的又是没法改字换线的位图。FigureAtlas 把这件事拆成两步：先在本地浏览器里只看纯图左右划选，让助手对照你留下和跳过的图弄明白你要什么；再用具名图层画出结构化矢量图，一次导出 **SVG、2× PNG、原生 PPTX 和 Figma 图层**。

GitHub 仓库本身保持轻量（含全部源码、**5,120 个开源矢量图标**（其中 5,038 个支持原生分层导出）、**360 套色板**与 **24 套字体样张**），克隆完就能直接用；完整的 **11,961 张去图注顶会论文参考图库（~908 MB）** 托管在 [Hugging Face](https://huggingface.co/datasets/Xiaoguanbx/FigureAtlas-Assets)，按需一条命令自动下载解压（国内支持镜像加速）。只需要 **Node.js 22+** 和本机浏览器（Chrome / Chromium / Edge），不用配 API Key，也不用装 npm 依赖。

---

## 实际画出来的成品（附可编辑源稿）

下面两张图都是用这套流程直接画出来的，均通过零重叠与对比度检查，点链接可直接下载 PPTX / SVG / Figma 源文件改字换色：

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

从第一版丑草稿改到终稿的完整对话与中间图也都公开在仓库里：

![FigureAtlas 4 轮改图演进对比](media/showcase/evolution-banner.png)

<p align="center">
  <a href="https://alanyu04.github.io/FigureAtlas/"><strong>打开项目官网（含 2 分钟宣传片与滑块对比）</strong></a> &nbsp;·&nbsp;
  <a href="docs/WALKTHROUGH_ZH.md">中文改图实录</a> &nbsp;·&nbsp;
  <a href="docs/WALKTHROUGH.md">English Walkthrough</a>
</p>

---

## 怎么用

### 1. 拉取代码 & 下载参考图库

```sh
git clone https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas

# 下载 11,961 张去图注顶会参考图库（Hosted on Hugging Face，约 908 MB，含 SHA-256 校验）
node tools/figureatlas.js download-atlas

# 国内网络推荐加 --mirror（自动走 hf-mirror.com 满速下载，免代理）
node tools/figureatlas.js download-atlas --mirror
```

也可以先不下载参考图库直接试用内置示例；支持 macOS、Windows 和 Linux，本地有 Node.js 22+ 与 Chrome / Chromium / Edge 即可运行。

### 2. 在 AI 助手里开画

用 Claude Code、Codex、Cursor 或其他能读写本地文件的助手打开本目录，发一句：

> 先读 `skills/figure-atlas/SKILL.md`，根据我的论文草稿画一张方法图，先开选图台让我挑参考。

后续分三步完成：

1. **刷 40 张纯图。** 助手自动在本地空闲端口打开纯图选图页（构图、画风、配色、图标各 10 张，无图注干扰）。按 **`←` 留下、`→` 跳过、`Z` 撤销、`空格` 放大**，刷完回对话说「选好了」。
2. **对照留弃、定构图。** 助手拼出留弃对照图，说明你偏爱和排斥的点，并点名借鉴哪张构图骨架，确认后再动笔。
3. **分阶段出图。** 先出黑白线框锁结构，再上色、加图标并肉眼核对，最后过零重叠与对比度检查，导出 SVG、2× PNG、原生 PPTX 和 Figma 图层 JSON。只有你明确说「定稿并记住这版风格」时，偏好才会写入本机记忆。

---

## 作者预存的参考风格（可选）

不想先刷图、想直接试手的话，仓库在 [`presets/`](presets/index.json) 里预存了 3 套风格配置。**这些仅作起步参考，绝不覆盖你的选择**——只要你走选图台或在对话里提要求，系统永远按你的偏好画。

| 风格 ID | 特点 | 参考图与源稿 |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | 作者参考：上二下一顺时针闭环、无边框色块、加粗字阶、彩色矢量角色 | [成品图](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | 作者参考：左侧曲线与指标栏 + 右侧上下双案例流 + 底部图例 | [成品图](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | 备选对照：纯白底、1px 细描边、单主色与线框图标（传统期刊风） | [示例](media/navigation.svg) |

在对话里说一句「先看内置预存风格，直接用 `alan-analytical-dual` 当起步参考画这张图」就能直接调用。

---

## 只改已有图里的某一处

导出后的图形、文字和图标都是独立具名图层，不用整张重画。可以拿自带的海图试一下（[PPTX](samples/coast.pptx) · [SVG](samples/coast.svg) · [图层 JSON](samples/coast.json) · [导入 Figma](figma/README.md)）：

> 打开 `samples/coast.json`，只把上方航线和箭头改成紫色 `#7650B2`，虚线、位置和其他对象原样不动，导出修改后的 SVG、PPTX 和 Figma 文件。

---

## 架构、命令与文档

<details>
<summary>展开查看：三层源码结构、统一命令行与文档目录</summary>

- **三层核心架构**：`src/picker/`（紧凑选图、状态机账本 `workflow.js` 与 6 条防 AI 味规则 `rules.js`）· `src/craft/`（矢量积木 `precision.js`、场景图 `scene.js` 与 5,120 开源图标 `vectors.js`）· `src/export/`（原生 SVG/PPTX、单图层修改与自动评审）
- **运行自检**：`node --test tests/*.test.js`（全部 214 项核心与门禁回归测试）
- **统一命令行（状态机硬门禁）**：
  ```sh
  node tools/figureatlas.js download-atlas --mirror   # 下载 11,961 张参考图库
  node tools/figureatlas.js presets
  node tools/figureatlas.js start .private/my-fig --role "方法" --brief "..."
  node tools/figureatlas.js gate .private/my-fig
  node tools/figureatlas.js status .private/my-fig
  node tools/figureatlas.js rules check path/to/final.svg --kinds all
  node tools/figureatlas.js icons "robot" --color-only
  ```
- **相关文档**：
  - [中文改图实录](docs/WALKTHROUGH_ZH.md) · [English Walkthrough](docs/WALKTHROUGH.md) · [文档索引](docs/README.md)
  - [智能体入口约定](AGENTS.md) · [技能流程规范](skills/figure-atlas/SKILL.md) · [命令行与服务参考](docs/AGENT_GUIDE.md)
  - [导入 Figma 图层](figma/README.md) · [预存可选风格](presets/index.json) · [自建参考库](docs/PRIVATE_LIBRARY.md) · [开源素材许可](licenses/)

</details>

---

## 隐私、参考图说明与许可

- **隐私**：个人选票、已确认偏好和未发表稿件默认留在本地，不自动上传。
- **许可**：项目源码使用 [MIT 协议](LICENSE)；内置开源矢量图标遵循各自上游许可，见 [`licenses/`](licenses/)。
- **论文参考图说明**：仓库里附带的论文缩略图仅用于非商业性的学术研究、版式检索和风格参考，不用于照搬或分发原图内容；原图版权归原作者、会议与出版方所有。如您是版权方并希望移除某张参考缩略图，请提 Issue，我们会第一时间删除。
