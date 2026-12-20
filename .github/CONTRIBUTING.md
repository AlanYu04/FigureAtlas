# 参与 FigureAtlas

从一个能复现的例子开始。报告问题时请写明运行环境、输入类型、具体操作与预期结果。使用 [公开样例](../samples/) 或最小化的替代数据，不要上传稿件、选择记录、密钥或包含个人路径的日志。

## 目录

| 路径 | 内容 |
| --- | --- |
| [src](../src/) | 图层、绘制、智能体、偏好、本地界面和样式 |
| [tools](../tools/) | 导出、局部修改、离线资源重建 |
| [figma](../figma/) | 本地开发插件 |
| [samples](../samples/) 与 [media](../media/) | 可复现的示例数据与项目展示素材 |
| [docs](../docs/) | 用户、智能体和开发者指南 |
| [tests](../tests/) | 本地回归测试 |

## 验证

使用 Node.js 22，无需安装 npm 依赖。在根目录运行下列命令，输出放在已忽略的 `outputs/`。重复执行时换用新的交付目录名。

```sh
node --test tests/*.test.js
mkdir -p outputs
node bundle.js > outputs/FigureAtlas.html
node tools/deliver.js samples/orbit.json outputs/orbit
```

导出相关改动请核对图层名称、文字可编辑性、连线、布局和字体。图标来源、许可和重建步骤见[矢量素材指南](../docs/VECTORS.md)。提交前检查暂存差异。请在合并请求中说明验证范围，尤其是使用模拟接口的部分。
