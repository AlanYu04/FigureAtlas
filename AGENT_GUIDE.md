# 用文字驱动绘图

一张图有两种起点。已经有构图计划时运行 `team`。只有一个文字任务时，可以让自己的绘图智能体写计划，或者在本机配置兼容 Chat Completions 的地址后运行 `direct`。

## 从已有图层开始

打开 [机器人示例](samples/recall.json) 或 [绘图流程示例](samples/orchestra.json)。每份文件的 `brief` 是文字任务，`plan.scene` 是已经画好的对象。重放计划不请求模型。也可传入 `{"design": ...}` 使用[模板](LAYOUTS.md)。

```sh
node atlas.js team samples/orchestra.json > review.json
node atlas.js svg review.json > figure.svg
node atlas.js pptx review.json > figure.pptx
node atlas.js figma review.json > figure.scene.json
```

## 从纯文字开始

先配置你控制的模型服务，支持 JSON 对象响应。下面以本机服务举例，按实际部署替换模型名和地址。需要认证时通过环境变量 `ATLAS_API_KEY` 提供密钥，不要写进图稿。云端地址仅接受 HTTPS。

```sh
export ATLAS_CHAT_URL=http://127.0.0.1:8000/v1/chat/completions
export ATLAS_MODEL=your-model
printf '%s' '{"brief":"两个机器人看到相同的封闭抽屉。用左右对照展示此前放苹果的位置如何改变下一步动作。使用白底和两种强调色。","required":["左","右"],"locks":["color"]}' | node atlas.js direct - > draft.json
node atlas.js svg draft.json > draft.svg
```

只有 `direct` 会启动模型调用。它调用一次规划，再将同一组图层交给三个独立的评审请求。它们分别负责阅读顺序、颜色与文字、图意与事实。若遇到问题，最多再请求一次修改和三次复核，共至多八次模型请求。默认这些角色使用同一个服务。模型看到结构化图层和文字，不接收参考位图。模型是否在线、输出是否符合场景规范，取决于你的服务。

## 自己编排角色

[team.js](team.js) 提供可替换的规划、评审和修订接口。规划器接收 `brief`、`required` 与 `style`。需要绑定自己的风格时，可以把快筛导出的 JSON 作为请求的 `preference` 字段传入。只统计手选结果。有测量值时，风格摘要包含配色、常见构图、画幅比例和留白。题名、路径和投票明细不会随摘要发送。模型可以据此构图。对已有场景，程序只调整可匹配的浅色区域，保留原有几何结构。

```js
const team = require('./team.js')
const task = require('./samples/recall.json')
team.run(task, {
  critics: {
    terminology: async ({scene}) =>
      scene.name.length > 100 ? [{layer: 'title', issue: '请缩短图名'}] : []
  }
}).then(({issues, approval}) => console.log(issues, approval))
```

各评审看到相互隔离的副本。自定义评审返回含 `issue` 的列表。修订器只可按唯一图层名建议文字颜色和字号，`locks` 可包含 `color`、`size`。程序不接受模型代码。输出的 `approval` 始终为 `pending`，用户需检查箭头、术语、实测数据和目标软件中的字体。

## 场景结构

画布使用像素，原点位于左上角，所有子组内坐标仍相对画布。顶层为 `{version: 1, name, width, height, nodes}`，可另带素材许可字符串数组 `notices`。图层按绘制顺序排列，均含 `type` 和 `name`。

| 类型 | 字段 |
| --- | --- |
| group | children 子图层数组 |
| text | x、y、w、h、size、text。可选 bold、align，单行垂直居中 |
| rect、ellipse | 左上角 x、y 与宽高 w、h。矩形可有圆角 r |
| path | d 为绝对坐标路径，逐段写 M、L、C、Q 或 Z。可选 dash |

填充 fill、描边 stroke 使用六位十六进制色值或 none。sw 为描边宽度。不要嵌入原始 SVG 或位图。参考 [scene.js](scene.js)、[Figma 导入](figma/README.md) 和 [PPTX 导出](pptx.js)。
