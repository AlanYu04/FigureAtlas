# 离线矢量素材库

用「冻结」「火焰」「小熊」「导师」「学生」「机器人」或英文名查找插图。共 **5,120 个不同 SVG，分 27 类**，包含 1,471 个彩色插图和 3,649 个线稿。原有 1,849 个 ID、图形和检索词保持不变，旧图稿仍然可以加载。构建器忽略填色、描边色和透明度后检查重复的图形标记。

按想表达的动作或角色查找图形。需要成套素材时，先选「卡通角色」「动物伙伴」「手势与动作」或「情绪与反馈」，再输入关键词。

| 需要 | 可以试试 | 可用 ID |
| --- | --- | --- |
| 智能体的规划、执行、评审 | 大脑、执行智能体、审美评审 | `lucide-brain-cog`、`fluent-robot`、`fluent-judge` |
| 检索与记忆 | RAG、KV cache、思维链 | `lucide-database`、`lucide-memory-stick`、`fluent-thought-balloon` |
| 偏好与奖励 | RLHF、奖励、负反馈 | `lucide-message-square-diff`、`fluent-gem-stone`、`fluent-thumbs-down` |
| 具身智能与交互 | 机械臂、手势、捏合 | `fluent-mechanical-arm`、`fluent-pinching-hand` |
| 角色与反应 | 女导师、捂脸、小猫、表情 微笑 | `fluent-woman-teacher`、`fluent-person-facepalming`、`fluent-cat` |
| 工具与协作 | 多智能体、工具调用、智能体记忆 | `research-agent-team`、`research-tool-call`、`research-agent-memory` |
| 模型与偏好 | LoRA、注意力矩阵、偏好对比 | `research-lora`、`research-attention`、`research-preference-pair` |
| 实验结果 | 误差棒、置信区间、小提琴图、热力图、桑基图 | `research-error-bars`、`research-confidence-band`、`research-violin`、`flat-heat-map`、`tabler-chart-sankey` |

## 挑选可编辑图标

在「矢量素材」里选择「仅原生可编辑」，可以从 5,038 个图标中挑选。其余 82 个图标依赖奇偶填充规则或透明度，仍可下载 SVG。原生导出前请换用兼容的图标。批量导出的 `index.csv` 在「原生可编辑」列标明是否支持转换。

```sh
printf '%s' '{"query":"机械臂","nativeOnly":true}' | node atlas.js icons -
```

## 配图建议

| 用途 | 示例 | 使用建议 |
| --- | --- | --- |
| 训练状态 | `lucide-flame`、`lucide-snowflake` | 在图例里明确火焰表示可训练、雪花表示冻结，并写出哪些参数会更新 |
| 对话与反馈 | `fluent-teacher`、`fluent-student`、`fluent-robot` | 教师和学生放在不同节点，标明监督或反馈的方向 |
| 宣传首图或动机故事 | `fluent-bear`、`fluent-teddy-bear` | 固定一个角色贯穿场景。用文字说明任务和失败条件 |
| 数据与评估 | `lucide-database`、`lucide-chart-column` | 表达数据位置和指标类型。实测结果单独用带单位的图表展示 |

单独解压的 SVG 素材包可以直接按分类使用。下文的命令、生成脚本与测试均在完整项目包或源码仓库根目录运行。

## 直接调用

在 Node.js 22 中运行以下命令。浏览器加载 `src/vectors.js` 后，用 `globalThis.AtlasVectors` 访问同一个接口。

```sh
node -e "const v=require('./src/vectors.js'); console.log(v.search('小熊').map(x=>x.id))"
node -e "const v=require('./src/vectors.js'); process.stdout.write(v.get('fluent-bear').svg)" > bear.svg
```

- `items` 是只读数组，每项有 `id`、`name`、`category`、`tags`、`svg` 和 `nativeReady`。名称和别名见[原有清单](../tools/vector-list.txt)、[扩展清单](../tools/vector-extended.txt)与[原创图标](../tools/research-icons.json)。扩展清单保留英文图名，并为常用概念提供中文检索词。分类和标签用于推荐，未经过作者逐项确认。
- `search(query, category, nativeOnly)` 按名称、别名、类别和标识符做子串匹配，忽略英文大小写，以空格分隔的关键词需同时命中。精确匹配优先。英文单词、缩写和「可训练」「喜欢」按整词匹配，避免把 dragon 当作 RAG 或把 unfreeze 当作 freeze。部分常用图形还支持直接输入 🔥、❄️、🤖、🐻。第二个参数可省略，填写时须与分类名一致。第三个参数默认为 `false`，传入 `true` 时只保留可原生编辑的图标。
- `get(id)` 按完整标识符查单项，找不到时返回 `undefined`。SVG 自带 viewBox。线稿使用 currentColor，彩色插图保留原始颜色。

## 来源和再分发

| 来源 | 数量 | 随附许可 |
| --- | ---: | --- |
| [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0)，取自 lucide-static | 685 | [ISC](../licenses/lucide.txt) 和 [Feather MIT](../licenses/feather.txt)，见 [Lucide 许可说明](https://lucide.dev/license) |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji)，取自 [Iconify Flat 1.2.6](https://www.npmjs.com/package/@iconify-json/fluent-emoji-flat/v/1.2.6) | 1,164 | [Microsoft MIT](../licenses/microsoft.txt) |
| [Tabler Icons 3.34.1](https://github.com/tabler/tabler-icons/blob/v3.34.1/LICENSE)，取自 @tabler/icons 的 outline 节点 | 2,964 | [MIT](../licenses/tabler.txt) |
| [Icons8 Flat Color Icons](https://github.com/icons8/flat-color-icons/blob/master/LICENSE.md)，取自 [Iconify 1.2.0](https://www.npmjs.com/package/@iconify-json/flat-color-icons/v/1.2.0) | 291 | [MIT](../licenses/icons8.txt) |
| [FigureAtlas 科研图标](../tools/research-icons.json) | 16 | 项目原创，随项目许可处理 |

第三方图标由上游作者创作。这里增加了部分中文名称和检索词，统一了根元素和线稿样式。教师图去除了画布裁切和投影，学生图将内部引用展开为路径。构建器只接受限定的被动 SVG 几何元素与属性。每张第三方 SVG 的 metadata 都包含对应许可声明。再次分发时请保留署名及许可。如果编辑器删除 metadata，请同时附带相应许可文本。

## 重建

使用现成素材无需网络或安装包。只有重建时才需要 Node.js 22、tar 和以下四个固定版本的归档。脚本校验 SHA-256 后在临时目录解压，不执行包内代码。重建会更新仓库中的 `src/vectors.js`。

```sh
d=$(mktemp -d)
curl -fsSL https://registry.npmjs.org/lucide-static/-/lucide-static-0.468.0.tgz -o "$d/lucide.tgz"
curl -fsSL https://registry.npmjs.org/@iconify-json/fluent-emoji-flat/-/fluent-emoji-flat-1.2.6.tgz -o "$d/flat.tgz"
curl -fsSL https://registry.npmjs.org/@tabler/icons/-/icons-3.34.1.tgz -o "$d/tabler.tgz"
curl -fsSL https://registry.npmjs.org/@iconify-json/flat-color-icons/-/flat-color-icons-1.2.0.tgz -o "$d/icons8.tgz"
node tools/build-vectors.js "$d/lucide.tgz" "$d/flat.tgz" "$d/tabler.tgz" "$d/icons8.tgz"
node --test tests/vectors.test.js
```
