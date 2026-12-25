<div align="center">

# FigureAtlas

**2 分钟纯图刷出审美，在 AI 对话里直接画出可编辑的顶会论文图。**

[![License: MIT](https://img.shields.io/badge/开源协议-MIT-1E5BB8?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-1E5BB8?style=flat-square)](https://nodejs.org/)
[![顶会论文图库](https://img.shields.io/badge/去图注论文图-11%2C961_张-33465B?style=flat-square)](#开箱自带什么)
[![开源矢量图标](https://img.shields.io/badge/开源矢量图标-5%2C120_个原生可编辑-156A5D?style=flat-square)](docs/VECTORS.md)
[![自动化测试](https://img.shields.io/badge/自动化测试-339%2F339_通过-156A5D?style=flat-square)](#进阶工具与完整文档)

**简体中文** · [English](README_EN.md) · [在线交互式对比页](https://alanyu04.github.io/FigureAtlas/showcase.html) · [真实 4 轮画图实录](docs/WALKTHROUGH_ZH.md) · [预存风格参考](presets/index.json) · [智能体入口](AGENTS.md)

</div>

<br/>

![FigureAtlas · 作者挑选两条航线的画法，规划、绘制和评审围绕同一份分层海图协作。](media/motivation.png)

---

## 真实 4 轮画图进化实录（从 AI 味初稿到顶会定稿）

![FigureAtlas 真实 4 轮画图进化对比：v1 AI 惯性初稿 → v3 骨架破局 → v4.1 顶会定稿](media/showcase/evolution-banner.png)

<p align="center">
  <em>下方两张顶会级方法图均由同一套流程直接生成，自检 <strong>0 重叠、0 对比度告警</strong>，并无损导出为可二次编辑的原生 PowerPoint、SVG 与 Figma 图层。</em><br/>
  查看完整脱敏复盘：<a href="docs/WALKTHROUGH_ZH.md"><strong>中文进化实录</strong></a> · <a href="docs/WALKTHROUGH.md"><strong>English Walkthrough</strong></a> · 打开 <a href="https://alanyu04.github.io/FigureAtlas/showcase.html"><strong>在线交互式滑块对比页</strong></a>
</p>

---

## 真实可编辑成品展示（下载后可直接进 PPT / Figma 改字换色）

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="media/showcase/v4_1-final.png"><img src="media/showcase/v4_1-final.png" alt="FigureAtlas 方法总览图 v4.1"/></a>
      <p align="center">
        <strong>FigureAtlas 方法总览图</strong><br/>
        <sub>上二下一顺时针闭环 · 无边框柔和色岛 · 9 个原生彩色矢量角色 · 0 告警</sub><br/>
        <a href="media/showcase/figureatlas-method.pptx">PowerPoint (.pptx)</a> ·
        <a href="media/showcase/figureatlas-method.svg">SVG</a> ·
        <a href="media/showcase/figureatlas-method.scene.json">Figma 图层</a> ·
        <code>alan-clockwise-loop</code>
      </p>
    </td>
    <td width="50%" valign="top">
      <a href="media/showcase/icml-specdec-final.png"><img src="media/showcase/icml-specdec-final.png" alt="Speculative Decoding ICML 2023 Oral 重绘成品"/></a>
      <p align="center">
        <strong>Speculative Decoding（ICML 2023 Oral 重绘）</strong><br/>
        <sub>40 张纯图刷完一步直出 · 原论文精确解析曲线与公式 · 0 告警</sub><br/>
        <a href="media/showcase/icml-specdec.pptx">PowerPoint (.pptx)</a> ·
        <a href="media/showcase/icml-specdec.svg">SVG</a> ·
        <a href="media/showcase/icml-specdec.scene.json">Figma 图层</a> ·
        <code>alan-analytical-dual</code>
      </p>
    </td>
  </tr>
</table>

---

## 为什么用 FigureAtlas？

| 传统 AI 画论文图的痛点 | FigureAtlas 的解法 |
| :--- | :--- |
| **文字描述品味永远跑偏** — 写再长提示词，AI 还是听不懂你想要的质感 | **2 分钟纯图选图台**（`← 留下` / `→ 跳过`，默认 40 张零图注干扰）+ **「留 vs 弃」四角度视觉归因** |
| **动笔就退回四平八稳套框** — 大框套小框、满屏廉价小灰字 | **强制点名复刻你选中的非对称骨架** + 清晰无边框 / 细线精准绘图积木 |
| **生图是一张死图** — 改一个词、换一条线都得整张重抽 | **100% 具名矢量场景**，一次性同步导出 **SVG、2× PNG、原生可编辑 PPTX 与 Figma 图层** |
| **试稿污染偏好** — 随手画的废稿悄悄带歪下一张图 | **严格三阶段门禁**（线框 → 全彩肉眼质检 → 0 告警终稿）+ 仅在作者明确确认定稿时写入本机记忆 |

---

## 开箱自带什么

| 内置离线资产 | 规模 | 开箱即得的能力 |
| :--- | :--- | :--- |
| **去图注顶会论文参考图** | **11,961 张** | 覆盖 11,691 篇 NeurIPS / ICML / ICLR / CVPR 论文（方法 / 首图 / 动机 / 实验全打标），选图台只看纯图，零文字干扰 |
| **开源矢量图标与角色** | **5,120 个** | 分 27 类（含 1,164 个彩色微软 Fluent 与 294 个卡通角色），其中 **5,038 个支持原生分层导出**至 PPTX 与 Figma |
| **色板与字体样张** | **360 套 + 24 套** | 支持在真实线框上一键同图对比 2–3 套配色，不再看着抽象色点盲选 |
| **可选预存风格参考包** | **3 套** | 含 2 套作者实测风格 + 1 套经典期刊细线对照风格，想 10 秒快速试手可直接调用 |

---

## 60 秒快速上手

### 1. 浅克隆仓库（零 `npm install`、零 API Key）

仓库已完整打包 11,961 张离线顶会参考图库（总计约 920 MB），推荐使用 `--depth 1` 浅克隆快速拉取：

```sh
git clone --depth 1 https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas
```

**运行环境：** macOS / Windows / Linux 均可，只需 **Node.js 22+** 与本机已安装的 Chrome / Chromium / Edge 浏览器。

### 2. 把仓库交给你的 AI 助手

用 **Claude Code / Codex / Cursor / Antigravity** 等能读写本地文件的 AI 助手打开本目录（会自动读取 [AGENTS.md](AGENTS.md) 与 [skills/figure-atlas/SKILL.md](skills/figure-atlas/SKILL.md)），直接发一句：

> 请先读 `skills/figure-atlas/SKILL.md`，结合我的论文草稿帮我画一张方法总览图，先开选图台让我选参考。

### 3. 三步跑完全流程

1. **2 分钟纯图刷卡（40 张紧凑轮次）** — 助手自动分配空闲端口启动本机选图台（构图 / 画风 / 配色 / 图标各 10 张）。按 **`←` 留下 · `→` 跳过 · `Z` 撤销 · `空格` 放大**，刷完回对话说「选好了」。
2. **「留 vs 弃」四角度视觉归因** — 助手自动收口会话、生成留弃对照拼图，逐项汇报你喜欢和排斥的特征，并点名复刻你选中的构图骨架。
3. **三阶段精绘 + 四格式零告警导出** — 严格走完 **Stage 1 黑白线框 → Stage 2 全彩质检（支持同图换色）→ Stage 3 自动防重叠/防低对比门禁**，一次性交付 **SVG、2× PNG、原生可编辑 PPTX 与 Figma 图层 JSON**。

---

## 可选预存风格包（仅作起步参考，你的选票永远优先）

想跳过刷图、10 秒直接试手？仓库在 [`presets/`](presets/index.json) 内置了 **3 套可选参考风格**。**作者预存风格仅作为可选参考，绝不强加给任何人——只要你走选图台或在对话里提出偏好，系统永远优先按你的品味来。**

| 预存风格 ID | 视觉特点与适用场景 | 实测成品与源稿 |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | **作者参考 1 · 无边框闭环总览风** — 上二下一顺时针闭环、零外边框色岛、全加粗清晰字阶、高密度 + 克制 2+1 配色与彩色矢量角色 | [成品图](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | **作者参考 2 · 左曲线右双流算法风** — 左侧数学解析曲线纵栏 + 右侧上下双案例并行流 + 底部统一状态图例（ICML 2023 投机采样实测） | [成品图](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | **对照参考 · 经典期刊细线极简风** — 纯白底、1px 柔和细描边、克制单主色与极简线框图标，适合传统 Nature/Science 期刊审美 | [SVG 示例](samples/architecture.svg) |

> **快捷试用一句话：**「先查看仓库内置的可选预存风格，直接用 `alan-analytical-dual` 作为起步参考帮我画这张方法图。」

---

## 局部定向改稿（只改一处，不重画整张图）

导出后的每个文字块、色岛、箭头和矢量图标都是独立具名图层。你可以先拿内置海图试手（[PowerPoint](samples/coast.pptx) · [SVG](samples/coast.svg) · [场景 JSON](samples/coast.json) · [Figma 导入指南](figma/README.md)）：

> 打开 `samples/coast.json`，只把上方航线和它的箭头换成紫色 `#7650B2`，保留虚线、位置和其他所有对象原样不变，输出改后的 SVG、PPTX 和 Figma 文件。

---

## 进阶工具与完整文档

<details>
<summary>展开查看：全量自检命令、手动工作台（board.html）、CLI 常用指令与全部文档索引</summary>

- **运行全套自动化自检：** `node --test tests/*.test.js`（339/339 项测试覆盖选图门禁、预存风格、精准积木、PPTX/SVG/Figma 导出与单图层微调）
- **常用命令行速查：**
  ```sh
  node tools/studio-draw.js presets                                      # 查看可选预存风格参考包
  node tools/studio-draw.js start .private/my-fig --role "方法" --brief "..."
  node tools/studio-draw.js gate .private/my-fig                         # 自动收口 + 生成留弃对照图
  node tools/studio-draw.js icons "robot" --color-only                   # 检索 5,038 个原生矢量图标
  ```
- **手动自由组合工作台：** 浏览器直接打开 `board.html`（见 [工作台指南](docs/BOARD.md)）
- **完整文档目录：**
  - [真实 4 轮画图实录（中文）](docs/WALKTHROUGH_ZH.md) · [English Walkthrough](docs/WALKTHROUGH.md) · [在线交互式对比页](https://alanyu04.github.io/FigureAtlas/showcase.html)
  - [智能体入口约定](AGENTS.md) · [完整技能说明](skills/figure-atlas/SKILL.md) · [原生选图与助手指南](docs/AGENT_GUIDE.md)
  - [可编辑示例画廊](docs/GALLERY.md) · [5,120 开源矢量清单](docs/VECTORS.md) · [色板说明](docs/PALETTES.md) · [自建扩库指南](docs/PRIVATE_LIBRARY.md) · [接口说明](docs/API.md) · [更新记录](docs/CHANGELOG.md)

</details>

---

## 隐私、学术参考免责声明与开源许可

- **本地隐私隔离：** 个人选票、已确认风格记忆与未发表论文草稿均默认保存在本机隔离目录，不自动上传。
- **代码与矢量图标协议：** 本项目源码采用 [MIT 开源协议](LICENSE)；内置开源矢量图标遵循各自上游许可（见 [`licenses/`](licenses/)）。
- **论文参考图学术免责声明：** 仓库内随附的论文配图缩略图**仅限非商业性学术研究、版式检索与视觉风格参考**，严禁直接照搬或商业再分发原图内容。所有原图版权均归原作者、对应学术会议与出版机构所有；如您为版权方并希望下架任意参考缩略图，请提 GitHub Issue，我们将第一时间核实并移除。

[MIT 开源协议](LICENSE) · [参与贡献](.github/CONTRIBUTING.md) · [第三方素材许可](licenses/) · [文档目录](docs/README.md)
