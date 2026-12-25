# FigureAtlas 命令行与智能体参考

> **主工作流**：新论文图统一走 [skills/figure-atlas/SKILL.md](../skills/figure-atlas/SKILL.md) 与统一命令行 `tools/figureatlas.js`。状态推进由 `src/picker/workflow.js`（`<workDir>/workflow-state.json`）与 `src/picker/rules.js` 在代码层强制校验。

仅介绍项目、讨论方案或部署自检时，停在说明与测试（`node --version` 和 `node --test tests/*.test.js`），不启动选图台、不出稿。

## 1. 统一命令行 `tools/figureatlas.js`

状态机流转：`PICKING -> GATED -> ATTRIBUTED -> STAGE1 -> STAGE2 -> STAGE3 -> ACCEPTED`。

| 命令 | 作用与门禁约束 |
| :--- | :--- |
| `node tools/figureatlas.js presets` | 查看 [`presets/`](../presets/index.json) 内置可选参考风格（仅作起步参考） |
| `node tools/figureatlas.js start <workDir> --role <角色> --brief "<图意>"` | 自动分配空闲端口启动独立紧凑选图台（默认 4 维 × 10 张），记录状态 `PICKING` |
| `node tools/figureatlas.js gate <workDir> [--preset <id>] [--bypass "<原因>"]` | 收口选图台并输出 `brief-pack.json` 与 `keep-vs-skip.png`；未投票退出码 2 拦截；真实选图进入 `GATED` |
| `node tools/figureatlas.js attest <workDir> --skeleton <keptId> --layout ... --palette ... --elements ... --typography ... --viewed <files>` | 校验 4 角度视觉归因、真实留图 ID 与磁盘已查看图片，解锁 `ATTRIBUTED` |
| `node tools/figureatlas.js build <script.js> <workDir> --stage <1\|2\|3>` | 强制三阶段推进（验证前置阶段文件及 SHA-256 哈希）；Stage 3 运行 `Team.reviews` + `rules.js`，任一硬错或活跃规则违规拒签（退出码 3）并输出 `stage3-report.json` |
| `node tools/figureatlas.js compare <script.js> <workDir> --themes "a,b,c"` | 在同一构图骨架上并行渲染多套配色对比图 `themes-compare.png` |
| `node tools/figureatlas.js rules <list\|add\|remove\|check>` | 管理 6 条通用防 AI 味修改规则（无灰字、无细线、粗箭头、无浅蓝底框、无色块描边、字号下限）并对 SVG 做静态检查 |
| `node tools/figureatlas.js accept <workDir> --author-confirm "<原话>" --scope "layout,palette,font"` | 仅在 `STAGE3` 且 `final.svg` 哈希一致时写入长期风格库（`.private/approved-styles.json`），状态推进到 `ACCEPTED`；可用 `styles` 查看、`forget-style <id>` 撤回 |
| `node tools/figureatlas.js status <workDir>` | 输出 `currentState`、`lockedActions`、`nextCommand` 与各阶段文件摘要 |
| `node tools/figureatlas.js icons "<关键词>" [--color-only]` | 检索内置 5,038 个支持原生分层导出的开源矢量图标 |
| `node tools/figureatlas.js edit <scene.json> <图层名> <fill\|stroke\|text> <新值>` | 外科手术式修改单个唯一命名图层，其余层零改动 |
| `node tools/figureatlas.js deliver <scene.json\|-> <outDir>` | 将场景交付为 `figure.svg`、`figure.pptx`、`figure.scene.json` 与 `review.json` |
| `node tools/figureatlas.js stop <workDir>` | 关闭本任务对应的独立选图台进程 |

## 2. 单图层外科手术改稿示例

```sh
node tools/figureatlas.js edit samples/coast.json 'Upper route' stroke '#7650B2' \
  | node tools/figureatlas.js deliver - outputs/coast-edited
```

`edit` 仅接受唯一命名的非分组图层，防止误改多个对象；传入 `-` 时从标准输入串联多步修改。

## 3. 底层选图服务 `tools/agent.js`

`figureatlas start` 内部拉起 `tools/agent.js` 本地回环服务。需要接入自定义图库或扩库迁移旧会话时可直接使用：

```sh
# 使用自定义图库与预览目录启动选图服务（端口 0 自动分配）
node tools/agent.js start .private/my-studio 0 .private/library.json .private/preview

# 扩库前先迁移旧会话到新空目录（保留投票与撤销栈）
node tools/agent.js migrate .private/v1/studio .private/v2/studio \
  .private/v1/library.json .private/v2/library.json .private/v2/preview
```

自定义图库格式与版本快照做法见 [自建参考库与扩库](PRIVATE_LIBRARY.md)。

## 4. 场景结构与程序接口

- 精密自由构图推荐使用 [src/craft/precision.js](../src/craft/precision.js)（`island`、`bubble`、`box`、`icon`、`blockArrow`、`curvedArrow`、`sArrow`、`barChart` 等积木）。
- 底层结构化场景规范见 [src/craft/scene.js](../src/craft/scene.js)（顶层 `{version: 1, name, width, height, font, nodes}`，像素绝对坐标，支持 `group`、`rect`、`ellipse`、`path`、`text`），原生 PowerPoint 导出见 [src/export/pptx.js](../src/export/pptx.js)，自动排版与对比度评审见 [src/export/team.js](../src/export/team.js)，Figma 原生图层导入见 [figma/README.md](../figma/README.md)。
