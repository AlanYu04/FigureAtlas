# 给开发者和绘图智能体的本地接口

项目提供 Node.js 22 模块、命令行和浏览器接口，本地绘制和筛选共用 [api.js](../src/api.js)，无需服务端和模型密钥。只有主动调用联网检索或模型规划时需要外部服务。公开项目包不含任何人的快筛结果。

## 本机偏好

- [author.js](../src/author.js) 提供 `suggest(text)`、`capture(items)`、`validate(profile)`、`preference(profile, role)` 和 `scores(profile, role, items, getTopics)`。浏览器按顺序加载 `preference.js`、`author.js`，通过 `AtlasAuthor` 调用。只让作者核对过的句子进入档案。
- 在本机工作台同源访问 `GET /profile`。初次读取返回 null。新档案从 `AtlasAuthor.empty()` 开始，使用 `AtlasAuthor.blank()` 创建用途记录。将含当前 revision 的完整 JSON 发给 `POST /profile`，成功后使用响应中的新 revision。409 表示其他窗口已更新，请保留未保存的文字，重新读取后再处理差异。上限 2 MiB，写入时不含原图。
- [离线绘图示例](BOARD.md#让下次选图记住画风)使用 `--profile`。请勿将个人档案作为模型请求、公开示例或项目测试夹具。

## 改一层并导出一组文件

[命令示例](AGENT_GUIDE.md#在对话中协作) · [可编辑示例](../samples/orbit.json)

- `node tools/edit.js 文件 图层名 属性 值` 输出修改后的 v1 场景 JSON。颜色使用六位十六进制。未命中唯一对象时返回非零状态。
- `node tools/deliver.js 文件 新目录` 接受单张场景、含 scene 的报告、plan 或模板。文件名为 `-` 时读标准输入。生成 SVG、PPTX、场景 JSON 和评审报告，已有目录不会被覆盖。
- `node tools/orbit.js hero | node tools/deliver.js - cover` 重建局部改色图。首页星环横幅由 `node tools/plate.js` 生成场景 JSON。

## 绘制、评审与交付

[文字规划、模型配置和图层协议](AGENT_GUIDE.md) · [在线论文检索](PAPERS.md) · [导入 Figma](../figma/README.md)

| 命令 | 输入 | 输出 |
| --- | --- | --- |
| team | 图层计划或 design，可带手选 preference | 本地评审及图层 JSON |
| direct | 文字 brief、可选 required、locks 和 preference | 由配置的模型规划并分角色审核的图层 JSON |
| papers | query，可选 year、source、limit | 在线检索的题录和来源链接 |
| figma | 图层、评审结果、模板或图稿数组 | 开发插件可读的 JSON |
| pptx | 单张或等尺寸图稿数组 | 原生形状和文本框组成的 PPTX 二进制 |
| svg | 一张图稿或评审结果 | 可编辑 SVG |

这些命令由 atlas.js 单独分发。网页及 Node 模块可调用 AtlasTeam.run、AtlasPapers.search、AtlasPPTX.encode 和 AtlasTemplate.fromDesign。direct 仅供 Node 使用。下文的 run 接口覆盖旧版同步命令。

## 在现有图稿上换色和移动

网页使用 `AtlasVariants`，Node.js 通过 `require('./src/variations.js')` 调用。两个操作都返回新场景，原始场景保持不变。比较配色时请始终传入同一个原始场景。`apply(scene, 0)` 复制传入的图稿。

```js
const variants = require('./src/variations.js')
const team = require('./src/team.js')
const scene = team.execute(require('./samples/recall.json').plan)
const colored = variants.apply(scene, variants.names.indexOf('青松与玫瑰'))
const legend = colored.nodes.findIndex(node => node.name === 'Legend')
const moved = variants.move(colored, legend, -8, 0)
console.log(require('./src/scene.js').svg(moved))
```

`move` 使用顶层节点数组的下标，目标必须是分组。横向向右为正，纵向向下为正。移动会同时更新子图层、文字框和曲线控制点，越界会抛出异常。

## 从一张草图开始

在项目根目录运行下面的命令。所有输出都写到标准输出，示例中用重定向存成新文件。

```sh
node atlas.js catalog
printf '%s' '{"query":"小熊"}' | node atlas.js icons -
printf '%s' '{"id":"fluent-bear"}' | node atlas.js icon - > bear.svg
node render.js samples/failure.json > failure-draft.svg
node atlas.js practice > practice.json
node atlas.js sample practice.json > first-50.json
node atlas.js research samples/brief.json > study.json
```

[brief.json](../samples/brief.json) 是人工编写的演示任务，含正反例、候选和一张失败路径图。它与个人投票相互独立。如果已有自己的判断，换用网页导出的 `FigureAtlas-preference.json`。

```sh
node atlas.js rank FigureAtlas-preference.json > remaining.json
node atlas.js research FigureAtlas-preference.json > palettes.json
```

## 给智能体的一次完整任务

可以直接把下面这段任务交给可以读取项目和执行 Node 的智能体。

> 阅读 API.md 和 LAYOUTS.md。先列出读者需要理解的一个问题，选择合适的模板。只使用我给出的术语、数据和已有投票。根据 catalog 和 icons 找到合法模板和图标 ID。将完整图稿放入 design，用 research 得到三份同内容配色方案，并给出每份方案的依据。调用 draw 生成三个 SVG 和各自的图稿 JSON。逐项核对标签、箭头方向、图例、表头、单位和分母。缺少数据时标注待填，不编造数字。把候选交给我选，不生成我的投票。确认后只修改指定字段，保留其他字段和上一版。

这个脚本可直接运行，生成三份图稿和对应的 SVG。它用新目录保留旧稿。

```sh
node <<'NODE'
const fs = require('node:fs');
const {run} = require('./atlas.js');
const task = require('./samples/brief.json');
const study = run({...task, action:'research'});
const dir = fs.mkdtempSync('atlas-drafts-');
study.variants.forEach(({design,reference,source},i)=>{
  const name = dir + '/option-' + (i+1);
  fs.writeFileSync(name+'.json', JSON.stringify(design,null,2));
  fs.writeFileSync(name+'.svg', run({action:'draw',design}));
  console.log(name, reference, source);
});
NODE
```

换成自己的文件时，先读取偏好包，再把从工作台导出的图稿放入 `design`。不要把图片数据或凭据写进请求。图稿沿用模板和数值，比较只改变颜色。单独下载的图稿也可以直接用 `node render.js 文件名.json` 渲染。

## 接口约定

命令行使用 `node atlas.js 操作名 文件.json`。也可发完整请求到 `node atlas.js run -`，从标准输入读取一个带 `action` 的 JSON 对象。错误返回非零退出码，错误信息写到标准错误。SVG 返回原始 XML，其他操作返回 JSON。浏览器用 `AtlasAPI.run(request)`，Node 用 `require('./atlas.js').run(request)`。

| action | 输入 | 输出 |
| --- | --- | --- |
| catalog | 空对象 | 模板、字体、色板、图标和支持的操作 |
| icons | 可选 query、category、nativeOnly | ID、标签和原生导出支持标记 nativeReady |
| icon | id | 自带来源声明的扩展素材或内置图标 SVG |
| practice | 空对象 | 72 张合成练习设计与空 votes |
| sample | rows、可选 votes 与 n | 按篇去重的未投票 ID，n 为 1 到 500，默认 50 |
| rank | rows、votes | profile 与 ranked，每项含 id、score、reasons |
| research | rows、votes，可选 query、role、design 或 type、title | 匹配数、偏好摘要、最多十条候选和三份配色方案 |
| draw | design | 分层 SVG，使用与网页相同的校验与渲染 |

每个 `row` 需要唯一字符串 `id`。可选 width、height、whitespace、paperId、arxiv、source、title、caption、role、also、layout、tone、chart、colors、font、visual。颜色格式为以空格分隔的六位十六进制色值，带 #。visual 为 32 个 0 至 1 的数，前 16 项是 4 × 4 网格的墨迹密度，后 16 项为色彩分布，按行排列。缺失信息留空。字段定义见 [visual.js](../src/visual.js) 和 [PREFERENCE.md](PREFERENCE.md)。

每条 `vote` 使用 `{"id":"ref-1","choice":"keep"}` 或 `skip`。同一 ID 只接受一次，改判时替换原记录。先用 `sample` 取样，收集真实判断，再用 `rank` 为余下候选排序。用户复核前十张后追加新判断，重复调用即可。跨端复用时保存同一份偏好包，临时 ID 不能跨来源关联。使用自己的 ID 调用接口时，调用方负责保护 ID 和返回数据。

网页偏好包不携带标题和摘要。在命令行用这类包搜索时，关键词只能命中已提供的标签。若需要查题名，请由本地调用者传入含 title 的 rows。单次 CLI 请求上限 32 MiB，最多 50,000 行，候选数与投票数的乘积至多一千万。大批次按论文划分，每批附带同一组已投票记录，用同一参考集合比较。

## 模块关系与扩展

- 采集与持久化由 [csv.js](../src/csv.js)、[visual.js](../src/visual.js) 和 [store.js](../src/store.js) 管理。选图表与快筛共享同一数据库事务。图稿历史保存在独立的本地记录里。
- [screen.js](../src/screen.js) 管理人类确认、撤销和轮次。[preference.js](../src/preference.js) 完成抽样、对照与重排。替换学习算法时，应保留投票语义和同篇排除规则，并重跑排序测试。
- [api.js](../src/api.js) 负责查询、试色和操作分发。[vectors.js](../src/vectors.js) 提供受控素材，[design.js](../src/design.js) 输出显式命名的文字和分组。图稿只能引用已有图标，不接受任意 SVG 字符串。
- [catalog.js](../src/catalog.js) 和 [desk.js](../src/desk.js) 提供浏览器入口。引入其他编辑器时，建议用图稿 JSON 和语义分组作为适配边界，核对实际导入后的编辑能力。
- 「自动研究」是针对本地图库的检索、取色、受控比较与人工复核。它不会联网检索新论文，不会把推荐结果回写成用户判断，也不会启动强化学习训练。

修改后执行 `node --test tests/*.test.js`。重新生成离线文件用 `node bundle.js > FigureAtlas.html`。单独提取全部矢量素材用 `node tools/export-vectors.js my-icons`，目标目录须为新路径。
