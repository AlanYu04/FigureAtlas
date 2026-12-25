# 参与 FigureAtlas

从一个能复现的例子开始。报告问题时请写明运行环境、输入类型、具体操作与预期结果。使用 [公开样例](../samples/) 或最小化的替代数据，不要上传稿件、选择记录、密钥或包含个人路径的日志。

## 目录

| 路径 | 内容 |
| --- | --- |
| [src/picker](../src/picker/) | 紧凑选图台、确定性工作流状态机（`workflow.js`）与防 AI 味规则检查（`rules.js`） |
| [src/craft](../src/craft/) | 精密矢量绘图积木（`precision.js`）、场景图（`scene.js`）与 5,120 开源图标（`vectors.js`） |
| [src/export](../src/export/) | 原生 SVG / PPTX 导出、单图层修改与自动评审 |
| [tools](../tools/) | 统一入口 `figureatlas.js`、`studio-draw.js`、`edit.js`、`deliver.js` 与选图服务 `agent.js` |
| [figma](../figma/) | 本地 Figma 图层导入插件 |
| [samples](../samples/) 与 [media](../media/) | 可复现的示例数据与项目展示素材 |
| [docs](../docs/) | 使用说明与实录 |
| [tests](../tests/) | 本地回归与状态机门禁测试 |

## 验证

使用 Node.js 22+，无需安装 npm 依赖。在仓库根目录运行下列命令：

```sh
node --test tests/*.test.js
node tools/figureatlas.js presets
node tools/figureatlas.js edit samples/coast.json 'Upper route' stroke '#7650B2' \
  | node tools/figureatlas.js deliver - outputs/coast-edited
```

导出相关改动请核对图层名称、文字可编辑性、连线、布局和字体。内置图标的上游许可见 [licenses](../licenses/)。提交前请检查 `git diff` 并说明验证范围。
