# FigureAtlas 文档索引

[返回项目首页](../README.md) · [English README](../README_EN.md) · [维护与贡献](../.github/CONTRIBUTING.md)

| 想做什么 | 文档入口 |
| :--- | :--- |
| 让 AI 助手严格按硬门禁流程画论文图 | [技能流程规范](../skills/figure-atlas/SKILL.md) · [智能体入口约定](../AGENTS.md) |
| 查看统一命令行 `tools/figureatlas.js` 与底层选图服务 | [命令行与智能体参考](AGENT_GUIDE.md) |
| 看真实 4 轮从 AI 味初稿进化到顶会终稿的完整案例 | [中文改图实录](WALKTHROUGH_ZH.md) · [English Walkthrough](WALKTHROUGH.md) |
| 接入或迁移本地私有论文参考库与缩略图 | [自建参考库与扩库](PRIVATE_LIBRARY.md) |
| 把导出的 `final.scene.json` 导入 Figma 编辑原生图层 | [Figma 插件指南](../figma/README.md) |
| 查看可选预存参考风格与开源图标许可 | [预存风格索引](../presets/index.json) · [开源素材许可](../licenses/) |

## 核心三层目录

- `src/picker/`：紧凑选图台、留弃视觉归因、确定性工作流状态账本（`workflow.js`）与 6 条防 AI 味 SVG 校验规则（`rules.js`）
- `src/craft/`：精密矢量绘图积木（`precision.js`）、结构化场景图（`scene.js`）与 5,120 个开源矢量图标（`vectors.js`）
- `src/export/`：原生 SVG / PPTX 导出（`pptx.js`）、单图层外科手术改稿（`layer-edit.js`）与自动排版/对比度评审（`team.js`）

所有命令均在仓库根目录使用 Node.js 22+ 运行，零 npm 依赖。
