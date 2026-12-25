---
name: figure-atlas
description: 科研论文配图总入口（FigureAtlas）。用于画或改论文方法图、模型架构图、动机图、宣传首图（Teaser）、问题对比图和实验示意图。由代码级确定性状态机强制执行「论文提炼 → 隔离紧凑选图台 → 留弃视觉归因与骨架锚定（attest）→ 三阶段精绘 + 6 条防 AI 味 SVG 规则硬门禁 → 导出可编辑 SVG / PPTX / Figma 图层」全流程。凡涉及画论文图、作图、架构图、方法图、动机图、首图、paper figure、method diagram、motivation figure、teaser、scientific figure 时优先使用本技能。
---

# FigureAtlas · 科研论文配图确定性工作流

本仓库通过 `tools/figureatlas.js`（底层 `tools/studio-draw.js` + `src/picker/workflow.js` + `src/picker/rules.js`）维护 `<workDir>/workflow-state.json` 账本与 SHA-256 校验，**在代码层硬性执行状态推进**：

```text
PICKING -> GATED -> ATTRIBUTED -> STAGE1 -> STAGE2 -> STAGE3 -> ACCEPTED
```

每条命令都会在 JSON 末尾返回 `currentState`、`lockedActions` 与精确的 `nextCommand`。上下文压缩或中断恢复后，先运行 `node tools/figureatlas.js status "<workDir>"` 即可无歧义续接。

---

## 0. 意图判别与例外入口

- 仅询问项目介绍、方案讨论或部署自检 → 直接回答或运行 `node --test tests/*.test.js`，**不启动选图台、不投票、不出稿**。
- 定位 `FigureAtlas` 仓库根目录（含 `tools/figureatlas.js` 与 `src/craft/precision.js`）。
- 仅在作者明确授权时可跳过选图台：
  - 套用预存可选参考风格：`node tools/figureatlas.js presets` 查看列表，再执行 `node tools/figureatlas.js gate "<workDir>" --preset <风格ID>`（预存风格仅作参考，作者指令永远优先）。
  - 明确要求跳过选图 / 只改已有图：`node tools/figureatlas.js gate "<workDir>" --bypass "<作者明确授权原话>"`（拒绝空/短/占位词）。

---

## 步骤 1 · 提炼论文并启动独立选图台（`PICKING`）

1. 读作者指定的论文草稿、图注或说明，提炼：核心关系（一句话）、角色 `role`（`方法` / `动机` / `宣传首图` / `实验`）、栏宽、并行/对照/闭环结构、必留术语与精确数值（**绝不编造数字**）。
2. 启动独立紧凑选图台（自动空闲端口，默认 4 维 × 10 张 = 40 张，避免选图疲劳）：
   ```sh
   node tools/figureatlas.js start "<workDir>" \
     --role "方法" \
     --brief "一句话图意" \
     --keywords "关键词1,关键词2" \
     --operations "核心操作1,核心操作2" \
     --icon-uses "图标语义1,图标语义2"
   ```
   - 如需全 7 维加 `--axes all --per-axis 15`；若在远端主机启动，按输出中的 `sshTunnelHint` 建本地端口转发。
3. **发链接并立刻停下**：告知作者快捷键（**`←` 留下 · `→` 跳过 · `Z` 撤销 · `空格` 放大**，无图注纯图筛选），**停下等待回复「选好了 / 结束了」**。严禁代投、严禁偷跑画图。

---

## 步骤 2 · 过选图门禁 + 视觉归因 + 骨架锚定（`GATED -> ATTRIBUTED`）

作者回复「选好了 / 结束了」后执行：

1. **收口选图台并过门禁**：
   ```sh
   node tools/figureatlas.js gate "<workDir>"
   ```
   - 未投票时命令会以退出码 2 阻断；通过后生成 `brief-pack.json`（含 `layoutPicks`、`picks`、`skipped`、`palette`、`revisionRules`）与 `keep-vs-skip.png`。
2. **肉眼查看对照图与原图**：
   - 用看图工具（`read_file`）打开 `<workDir>/keep-vs-skip.png` 和 `layoutPicks[].previewPath`。
   - 从 **构图、配色、元素、字体** 4 个角度向作者汇报「留 vs 弃」审美归因，并明确点名复用哪张留图（`keptId`）的非对称构图骨架。
3. **提交结构化归因锁（解锁 Stage 1）**：
   ```sh
   node tools/figureatlas.js attest "<workDir>" \
     --skeleton "<keptId>" \
     --layout "构图留弃归因与选定非对称骨架说明（>=8字）" \
     --palette "配色留弃归因与主次色占比说明（>=8字）" \
     --elements "视觉元素、箭头与图标密度说明（>=8字）" \
     --typography "字阶、对比度与字体选择说明（>=8字）" \
     --viewed "<workDir>/keep-vs-skip.png,<anchorPreviewPath>"
   ```
   - **代码硬检**：必须处于 `GATED`/`ATTRIBUTED`；`--skeleton` 必须命中真实留图 ID（拒绝幻觉 ID 与弃图 ID）；4 项归因必须具体（拒绝占位词）；`--viewed` 中的文件必须真实存在于磁盘并覆盖 `keep-vs-skip.png` 与锚点预览图。未通过 `attest` 时，`build --stage 1` 会直接以退出码 2 拒执行。

---

## 步骤 3 · 三阶段矢量精绘 + 自动质检（`STAGE1 -> STAGE2 -> STAGE3`）

使用 `src/craft/precision.js` 编写 `<workDir>/figure.js`（导出 `({ P, S, V, brief, stage, wireframe }) => b.build()`），禁止退回四平八稳的 1-2-3-4 等宽方框。

- **审美优先级**：作者本轮「留 vs 弃」选票与对话要求永远第一优先。未指定细节时可参考默认反 AI 味基线：非对称构图、`b.island`/`b.bubble` 无边框纯色分层、深色高对比大字（`>= 12px`）、高学术信息密度 + 70%+ 中性白灰配 2 主色、粗实体/弧线箭头（`sw >= 2.5px`）、开源矢量图标（`node tools/figureatlas.js icons "<关键词>" --color-only` 检索 5,038 个原生可导出图标）。

1. **Stage 1 · 无边框黑白线框锁骨架**：
   ```sh
   node tools/figureatlas.js build "<workDir>/figure.js" "<workDir>" --stage 1
   ```
   用看图工具查看 `<workDir>/stage1.png`，确认骨架与留白完全贴合锚点原图。
2. **Stage 2 · 全彩 + 图标 + 肉眼质检**：
   ```sh
   node tools/figureatlas.js build "<workDir>/figure.js" "<workDir>" --stage 2
   ```
   - 配色拿不准时，在同一线框上对比 2–3 套配色：`node tools/figureatlas.js compare "<workDir>/figure.js" "<workDir>" --themes "a,b,c"`。
   - 用看图工具逐项检查 `<workDir>/stage2.png`（零重叠/越界/灰字、无多余描边、箭头有力不穿字、图标无裁切、术语与数值忠于论文），发现瑕疵修完重跑 `--stage 2`。
3. **Stage 3 · 双重硬门禁终稿导出**：
   ```sh
   node tools/figureatlas.js build "<workDir>/figure.js" "<workDir>" --stage 3 --required "必留术语1,必留术语2"
   ```
   - **代码硬检**：必须已完成 Stage 2 且磁盘文件哈希匹配；自动运行 `Team.reviews`（重叠/越界/对比度/必留术语）与 `src/picker/rules.js`（全部活跃防 AI 味规则；加 `--strict-rules` 强制全 6 项）。
   - **违规硬拒签**：任一硬错或活跃规则违规会以退出码 3 拦截，写出 `stage3-report.json` 与 `stage3-candidate.png`，**拒绝生成 `final.pptx` / `final.scene.json`**，状态停留在 `STAGE2`；按报告修完重跑即可。
   - 通过后输出 `final.svg`、`final.png`、`final.pptx`、`final.scene.json`、`review.json`、`manifest.json`。肉眼再看一遍 `final.png` 后交付，并运行 `node tools/figureatlas.js stop "<workDir>"` 关闭本轮选图台。

---

## 步骤 4 · 局部修改、规则记忆与显式长期风格锁（`ACCEPTED`）

- **单图层外科手术改稿**（不重画其他层）：
  ```sh
  node tools/figureatlas.js edit "<workDir>/final.scene.json" "<图层名>" <fill|stroke|text> "<新值>" > "<workDir>/edited.scene.json"
  node tools/figureatlas.js deliver "<workDir>/edited.scene.json" "<newOutDir>"
  ```
- **记住通用改图规则（防再犯同类 AI 味问题）**：
  - 仅在作者表达通用审美原则时写入（如「不要灰色字体」「箭头加粗」「不要浅蓝底框」「色块不要描边」）：
    ```sh
    node tools/figureatlas.js rules add "<通用规则>"
    node tools/figureatlas.js rules list
    node tools/figureatlas.js rules check "<workDir>/final.svg" --kinds all
    ```
- **显式长期风格保存锁**：
  - 绘图过程中长期风格库只读；**仅当 `STAGE3` 通过且作者明确确认定稿并要求以后沿用**时才可执行：
    ```sh
    node tools/figureatlas.js accept "<workDir>" --author-confirm "<作者确认原话>" --scope "layout,palette,font"
    ```
  - 查看已存长期风格用 `node tools/figureatlas.js styles`，撤回用 `node tools/figureatlas.js forget-style <styleId>`。
