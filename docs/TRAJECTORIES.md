# 记录一次绘图，回放一次修改

用户继续在原对话里提意见，在选择页左留右跳。**默认关闭额外的轨迹采集**。普通会话仍保存原来的偏好和导出。以下命令使用 Node.js 22+，从仓库根目录执行。全部在本机运行。

需要扩展任务时，见[500 份分层画稿和示范采集](FOLIOS.md)。

## 先用项目样例检查

```sh
node tools/practice.js --limit 3
mkdir -p .private
node tools/practice.js --out .private/practice-01
node tools/practice.js --replay .private/practice-01
```

第一条只在内存验证。第二批使用新目录，拒绝覆盖。按原有五份分层图生成文字、填色、描边的定点修复任务。每项有直接完成、误改其他层后完成目标、修复误改后完成目标三条脚本路径。检查器逐字段比较最终场景，只改对目标但损坏其他图层得 0 分。回放会用当前项目样例和固定脚本重新计算，检查起点、动作、每步结果和评分。

这些是标为 `synthetic / scripted` 的工具测试。用它们检查重放、误改和恢复，不用它们估计人类满意率或模型水平。

## 接入 Agent

只在作者同意记录本次任务后，在启动服务的单条命令上设置变量。为不同作者、不同工作区指定独立目录，不要在 shell 配置里全局开启。一个轨迹目录同一时间只供一个进程写入。暂停服务后不带变量重新启动，即停止新增轨迹。

```sh
FIGUREATLAS_TRACE_DIR=.private/trace-01 node tools/agent.js start .private/studio-01
```

选择页显示「本地记录中」。如果工作区已有未录制任务，新记录从下一个全新 `ask` 或 `learn` 开始，等待期间不补录旧稿。复用同一工作区与轨迹目录可恢复。停录期间修改过会话时，重新录制请换新轨迹目录。保留旧目录以便回放。轨迹目录和会话目录应分开，已存在的轨迹目录须为本人独享的 0700 目录。

沿用[对话命令](AGENT_GUIDE.md#用对话带着作者选图)。以下变量 URL 使用启动时打印的地址。命令中的版本和导出 ID 仅为格式示例，助手执行时从最近一次展示给作者的版本读取。

```sh
node tools/agent.js status "$URL"
echo '{"revision":7,"text":"这张配色留下，改成上下两排"}' | node tools/agent.js note "$URL"
echo '{"output":"draft-当前版本ID"}' | node tools/agent.js confirm "$URL"
echo '{"output":"draft-当前版本ID"}' | node tools/agent.js withdraw "$URL"
```

- `note` 绑定一张参考或画稿的当前版本。只传作者允许记录的单行改图意见，最多 300 个字符。规则提取的 `suggestedMix` 只供核对。记录不会改稿或写入长期偏好。
- `refine` 按原流程改稿。轨迹会保留前后场景、任务参数和至多 600 个字符的修改指令。完整任务形式的改稿，可先用 `note` 记录对应意见。
- `confirm` 只在作者明确说定稿后使用，只能绑定当前导出的 `output`。重复确认不会重复计数。`withdraw` 撤回当前稿的确认。撤销已确认的选稿也会留下 `revokes`。
- 不把聊天全文、论文全文、文件路径或密钥放入任务参数或意见。轨迹含可读的图层文字、短意见、候选 ID、检索词、推荐理由、工具结果和分层稿件。参考图像留在原图库。目录内文件不加密，默认仅本人可读写。关闭记录不会清除已有文件。轨迹及其备份按作者和任务分开保管。对外分享、上传或训练需另行授权。

## 如何解释事件

| 记录 | 可以确定的事实 |
|---|---|
| suggest / 推荐卡 | 程序返回了候选和排序。理由来自推荐器 |
| display | 选择页在可见状态成功解码预览并回报。不能据此判断用户看了多久 |
| 参考的 keep / skip | 只保留当前维度的选择。跳过、未看、加载失败均不能直接当作负样本 |
| 草稿的 keep | 选中继续使用并自动导出。满意程度仍未知 |
| undo | 用 undoOf 关联被撤销的操作，保留操作历史 |
| note / refine | 绑定意见和修改。后一个版本未必更好 |
| confirm / withdraw | 明确的版本采纳与撤回。二者都不授权训练 |
| error | 工具拒绝或执行失败。协议无效、旧版本冲突和未加载的卡片不计为投票 |

`actor` 表示调用入口，无法证明鼠标或命令由真人操作。当前不会自动读取外部助手的对话、模型身份或内部推理。离线回放按记录的任务重绘场景，检查事件衔接和内容摘要。它不会重新请求外部模型、还原未保存的论文图片、模拟用户点击或覆盖工作区。

## 单独记录图层操作

```sh
mkdir -p .private
FIGUREATLAS_TRACE_DIR=.private/edit-01 node tools/edit.js samples/orbit.json Label text 'New orbit' > .private/revised.json
node tools/trajectory.js verify .private/edit-01
node tools/trajectory.js list .private/edit-01
node tools/trajectory.js show .private/edit-01 1
node tools/trajectory.js diff .private/edit-01 1
node tools/trajectory.js scene .private/edit-01 1 before > .private/previous.json
```

给编辑器单独的轨迹目录。相同起点支持分支，按输入和输出场景的内容关联父事件。已解析成合法场景后，工具失败也会记录，失败前后场景相同。`scene` 默认取操作后版本，可以交给编辑工具继续改。结构差异按同级名字和绘制顺序匹配，优先匹配完全相同的重名节点。大幅重排或改名时要复核。合成任务另用固定的匿名层名，原始文件保持原样。

会话轨迹也可用上述命令检查。序号来自 `list`。只有前后都含场景的事件能直接 `diff`。每份轨迹目录含元数据、顺序索引、按内容存储的事件与场景。按序解析 `episode`、`before`、`after`、`tool`、`args`，明确区分操作与评价。索引在会话提交后发布。提交后意外退出时，用原目录重启服务恢复。完整性检查帮助发现意外损坏，不提供第三方身份认证。

## 接入下一步决策模型

练习环境提供独立的重置、行动、检查和回放记录接口。训练程序保管练习文件，只向模型发送 `reset()` 和 `step()` 返回的观察。模型自行从当前分层场景定位目标，动作仅包含图层名、属性和值。不给模型完整的练习文件、参考答案、评分器或示范路径。

```js
const batch = require('./.private/practice-01/practice.json')
const { environment } = require('./src/practice-env')
const env = environment(batch, batch.tasks[0].id)
const observation = env.reset()
// 第一个样例要求找到标有问号的文字图层。
let label
require('./src/scene').walk(observation.scene.nodes, n => {
  if (n.type === 'text' && n.text === '?') label = n.name
})
const next = env.step({ name: label, key: 'text', value: 'FigureAtlas' })
console.log(next.error, env.grade(), env.history())
```

示例中的固定文本只适用于首项任务。实际调用时由策略根据 `observation.instruction` 决定动作。环境在内存运行，出错保留原场景，允许下一步重试。应用端控制步数与结束条件。训练前按原始画稿划分数据，避免同源变体跨训练集和验证集。
