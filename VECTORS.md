# 离线矢量素材库

用「冻结」「火焰」「小熊」「导师」「学生」「机器人」或英文名查找插图。共 533 个不同 SVG，分 11 类。图标保留各自的语义和来源，没有用不同色值重复计数。

| 用途 | 示例 | 使用建议 |
| --- | --- | --- |
| 训练状态 | `lucide-flame`、`lucide-snowflake` | 在图例里明确火焰表示可训练、雪花表示冻结，并写出哪些参数会更新 |
| 对话与反馈 | `fluent-teacher`、`fluent-student`、`fluent-robot` | 教师和学生放在不同节点，标明监督或反馈的方向 |
| 宣传首图或动机故事 | `fluent-bear`、`fluent-teddy-bear` | 固定一个角色贯穿场景。用文字说明任务和失败条件 |
| 数据与评估 | `lucide-database`、`lucide-chart-column` | 表达数据位置和指标类型。实测结果单独用带单位的图表展示 |

单独解压的 SVG 素材包可以直接按分类使用。下文的命令、生成脚本与测试均在完整项目包或源码仓库根目录运行。

## 直接调用

在 Node.js 22 中运行以下命令。浏览器加载 `vectors.js` 后，用 `globalThis.AtlasVectors` 访问同一个接口。

```sh
node -e "const v=require('./vectors.js'); console.log(v.search('小熊').map(x=>x.id))"
node -e "const v=require('./vectors.js'); process.stdout.write(v.get('fluent-bear').svg)" > bear.svg
```

- `items` 是只读数组，每项有 `id`、`name`、`category`、`tags` 和 `svg`。所有图名和别名由 [分类清单](tools/vector-list.txt) 维护。
- `search(query, category)` 按名称、别名、类别和标识符做子串匹配，忽略英文大小写，多个空格分隔的关键词需同时命中。第二个参数可省略，填写时须与分类名一致。
- `get(id)` 按完整标识符查单项，找不到时返回 `undefined`。SVG 自带 viewBox。线稿使用 currentColor，彩色插图保留原始颜色。

## 来源和再分发

| 来源 | 数量 | 随附许可 |
| --- | ---: | --- |
| [Lucide 0.468.0](https://github.com/lucide-icons/lucide/tree/0.468.0)，取自 lucide-static | 376 | [ISC](licenses/lucide.txt) 和 [Feather MIT](licenses/feather.txt)，见 [Lucide 许可说明](https://lucide.dev/license) |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji)，取自 [Iconify Flat 1.2.6](https://www.npmjs.com/package/@iconify-json/fluent-emoji-flat/v/1.2.6) | 157 | [Microsoft MIT](licenses/microsoft.txt) |

图标由上游作者创作。这里增加了中文名称和检索词，统一了根元素和线稿样式。教师图去除了画布裁切和投影，学生图将内部引用展开为路径。构建器只接受限定的被动 SVG 几何元素与属性。每张 SVG 的 metadata 都包含对应许可声明。再次分发时请保留署名及许可。如果编辑器删除 metadata，请同时附带相应许可文本。

## 重建

使用现成素材无需网络或安装包。只有重建时才需要 Node.js 22、tar 和以下两个固定版本的归档。脚本校验 SHA-256 后在临时目录解压，不执行包内代码。重建会更新仓库中的 vectors.js。

```sh
d=$(mktemp -d)
curl -fsSL https://registry.npmjs.org/lucide-static/-/lucide-static-0.468.0.tgz -o "$d/lucide.tgz"
curl -fsSL https://registry.npmjs.org/@iconify-json/fluent-emoji-flat/-/fluent-emoji-flat-1.2.6.tgz -o "$d/flat.tgz"
node tools/build-vectors.js "$d/lucide.tgz" "$d/flat.tgz"
node --test tests/vectors.test.js
```
