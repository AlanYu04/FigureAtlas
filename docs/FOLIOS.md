# 可编辑画稿和两轮改图示范

## 生成离线画稿库

在仓库根目录使用 Node.js 22 或更高版本。所有命令在本地运行。使用独立的新目录，以便保留旧版本。

```sh
ROOT=.private/folio-run
mkdir -p "$ROOT"
node tools/folios.js build "$ROOT/FigureAtlas-500"
node tools/folios.js verify "$ROOT/FigureAtlas-500"
```

打开生成的 `FigureAtlas-500/index.html`，按用途、构图或英文关键词筛选。每项有彩色 SVG、原生图形和文字的 PPTX、可继续编辑的场景 JSON。图标许可在 NOTICE.txt 和对应的场景中。编号取自 manifest.json，与画廊排序无关。

| 用途 | 份数 | 构图 | 内容 |
|---|---:|---:|---|
| Method | 125 | 5 | 输入配准、质量检查、原型检索、复核和分流 |
| Motivation | 125 | 5 | 路线阻挡、视线遮挡、感知延时、记忆截断和空间限制 |
| Teaser | 125 | 5 | 绕行、可达范围、区域归属、编码和截面采样 |
| 实验图 | 125 | 10 | 分组柱、哑铃、分面、曲线、区间、热图、累积分布、散点、环形和堆叠柱 |

每类有 25 个主题，每个主题有五份程序化示意画稿。实验数值均为合成数据，图中保留 Synthetic data 标注。可把这些稿件用于练习或替换成自己的内容，不能把示意数字当成论文结果。它们与个人论文参考库、人工投票和原有五份练习样例分开管理。

构建时检查图层命名、文本、对比度、边界和可编辑性，分别改字、改填充、改描边并恢复。正文摘要去掉前两个文字层，几何摘要忽略文字、颜色与图层名。两者只能排除相同内容，不衡量审美或近似程度。verify 从当前源码重建并逐文件比对。结果变化时请先核对版本。

## 接入已有练习环境

按同一用途内的主题分组，405 份开发稿、95 份留出稿。不同用途之间可能有相同主题。每张各取一个文字、填色和描边任务。每项都有成功、误改和纠错三个脚本分支。原来的五份样例仍是无参数默认选项。

```sh
node tools/practice.js --folios development --out "$ROOT/practice-development"
node tools/practice.js --folios holdout --out "$ROOT/practice-holdout"
node tools/practice.js --replay "$ROOT/practice-development"
```

使用[练习环境接口](TRAJECTORIES.md#接入下一步决策模型)时给策略发送当前场景与指令。不要泄露完整练习文件。脚本轨迹和模型提交分别统计。

## 采集编辑示范

开发稿中每种构图取一个练习，合计 25 项。先按语义找到指定标签并改写，再根据新的要求定位并强调另一个标签。操作者只接收当前请求和文字层的编号、文本、颜色、坐标。请由编排程序保管目录、源码和评分器。授权的教师只负责选择动作。不要把私人画稿或个人偏好发送给外部服务。

```sh
node tools/expert.js view "$ROOT" 1 2
node tools/expert.js act "$ROOT" editor-a < decisions.json
node tools/expert.js audit "$ROOT"
node tools/expert-report.js "$ROOT" "$ROOT/Replay"
```

- `view` 返回 case、revision、instruction、labels 等。每条 labels 按零基序号、原文、填色、横坐标、纵坐标排列。数字和坐标反映实际画稿。
- `decisions.json` 为数组，每项形如 `[任务序号, 版本号, 零基文字层编号, "text" 或 "fill", 新值]`。每轮每项任务最多提交一步。看返回的下一条要求再继续。过期版本会被拒绝，批量提交中断后先重新 view。每项最多 12 步，失败和修正均保留。
- `audit` 重放动作，核对观察、场景摘要、两轮目标、未授权变动和本地排版检查。每条任务的原始事件保存在 `expert/画稿编号`，可使用 [trajectory](TRAJECTORIES.md) 命令检查。不同教师批次使用新的 ROOT。
- `Replay/index.html` 可切换原稿和每步结果。`episodes.jsonl` 只导出通过的任务。sceneState 代表从当时图稿重建的状态。teacher 是调用方声明，身份与工具回放分开核实。回放不能证明模型身份、人工偏好或整图设计能力。引用或训练前另行核对授权。

## 三轮组稿示范

同用途、同主题下每五份开发稿组成一组，留出稿不参与。每组选择其中两、三或四张，共 25 个不同的素材集合。模型在原对话之外仅接收这些合成示例的结构化摘要和当前编辑要求。动作由教师逐项决定，渲染由本地程序完成。每组每一轮可合并提交，25 个任务并不代表 25 次模型调用。

先看一组，按输出的面板和组合编写决策。每次提交后重新 view，检查下一轮所需的信息。文件首行用 @ 加主题序号，例如 @1，后跟该主题的完整决策。一个文件可包含多个主题。每组的三轮使用同一个教师标识。

```sh
node tools/editorial.js view "$ROOT" 1
node tools/editorial.js plan "$ROOT" editor-a < plan.txt
node tools/editorial.js view "$ROOT" 1
node tools/editorial.js focus "$ROOT" editor-a < focus.txt
node tools/editorial.js view "$ROOT" 1
node tools/editorial.js proof "$ROOT" editor-a < proof.txt
node tools/editorial-report.js "$ROOT" - 1
node tools/editorial-report.js "$ROOT" "$ROOT/Replay-1" 1
```

- plan 每行给出阅读顺序和一个英文标题。指定 13 时可以选择 31。每个集合出现一次，标题不重复。
- focus 按当前观察的行序给出 25 个空格分隔的数字串。若第一个任务的阅读顺序是 21，选择面板 2 的第三处文字和面板 1 的第一处文字，写 31。
- proof 根据统一的模拟修改请求，按相同行序保留一个主面板并指定层级样式。首字符是原始面板编号，第二个字符是样式。a、b 为直列，c、d 为居中，e、f 为交错。每种构图有冷暖两套强调色。
- 每次使用新目录。已有提交只读。中途断开重新 view 并按组检查已保存的阶段。未通过解析的请求不会保存为轨迹，不能据此计算教师一次成功率。
- 导出路径为短横线时只验证。指定目录将生成离线回放、场景库、统计和逐任务 JSONL。若省略组号，需在私有 editorial/selection.json 中给出范围，如 `{"version":1,"include":[1,2],"exclude":[{"id":3,"reason":"需复核"}]}`。同组变体共享素材，训练或评测前要按主题隔离。导出没有训练授权。

## 让作者判断成稿

```sh
node tools/compare.js "$ROOT/FigureAtlas-500" .private/visual-review 50 47384 "$ROOT/Editorial-2000"
```

最后一项是上一步的导出目录，省略时只提供原稿对比。对照题数不能超过可用主题数。服务器仅监听回环地址。

- 根地址评同主题两份不同视图，主要用来发现两份都不满意的题材或画法。面板内容可能不同。
- 根地址后加 `#matched` 评同一组稿的两个版本。每题有一个模型决策版和一个程序调整版。强调色、次图大小与留白、主图与重点提示交替出现。主图变更时提示文字也随之改变。程序调整版只用于审美对照。
- 左右键保留一张。空格表示两张都不喜欢，跳过表示没有判断，Z 撤销。标签说明哪些因素影响判断。只保留相对偏好，不能据此推断作者批准整图或同意训练。两轮分别存储在私有目录 choices.json 和 matched/choices.json。换题库时改用新目录。

## 从真实论文图学习构图

想学整张图的画风时，优先从作者明确留下的完整参考中选取风格不同、能定位到原始图号的样本。只选过配色或局部时只使用对应部分。单独换色的对照只适合研究颜色，不能推断作者的字体、图标或整体审美偏好。

1. 先对照论文 PDF 与图库预览，核对题名、图号、用途和图内字体。相邻案例应在构图、字形、插图语言、信息密度等方面有明显区别。
2. 先重建信息结构，再画出主体、标注和连线，最后对照原图修订。每步保存 SVG 和实际变更说明。示意曲线保留示意标记，不能作为实验数据。整张图片嵌入 SVG 不算分层重绘。
3. 私有图包保留 manifest.json 和 files 目录。每项记录对应同名 .webp 原图预览和 .svg 分层复刻。可选字段 frame 为原图上归一化的左边、上边、宽度和高度，用于切换时对齐图形范围。原图保留原貌。只加载自行核对过的安全 SVG。

```json
{
  "version": 1,
  "items": [{
    "id": "study-01", "title": "Paper title", "source": "https://example.org/paper",
    "number": "2", "venue": "Venue and year", "role": "方法", "type": "双流并行",
    "fonts": ["Times New Roman", "Cambria Math"], "frame": [0.05, 0.1, 0.9, 0.7],
    "note": "字体和阴影为近似，图外标题省略。"
  }]
}
```

```sh
node tools/reproductions.js .private/studies --offline
node tools/reproductions.js .private/studies .private/study-feedback 47384
```

默认看复刻。按住空格对照原图，↑ ↓ 翻页，在线版 ← 留下、→ 退修、Z 撤销。服务只监听回环地址。离线版只读。在线反馈以同一张图最近的选择为准，和整图偏好、训练许可分别记录。更换图包后使用新反馈目录。同一篇论文的原图、复刻和多次修订属于同一组，避免跨训练集和验证集使用。
