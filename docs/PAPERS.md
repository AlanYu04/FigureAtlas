# 联网找论文

给机器人一组公开关键词，例如 `scientific figure`，检索相关论文后打开原文核对。查找实验图时应读正文实验节及图注，确认页码、图号和用途。同一篇论文的首图也可能包含实验预告。

检索只拿论文元数据和链接。它不会自动下载 PDF、截取插图、生成视觉参考、给出可复用授权或修改个人选图结果。需要从零构思时可以只提供文字任务，不必开启检索。

## 两种入口

浏览器默认查询 Crossref。Node.js 22 默认查询 arXiv，也可以显式选择 Crossref。在仓库根目录运行以下命令，输出 JSON 数组。

```sh
printf '%s' '{"query":"scientific figure","year":2026,"limit":3}' | node atlas.js papers -
printf '%s' '{"source":"crossref","query":"scientific figure","limit":5}' | node atlas.js papers -
```

智能体可以直接调用异步模块。浏览器加载 `src/papers.js` 后使用 `globalThis.AtlasPapers.search`。

```js
const {search} = require('./src/papers.js');
const controller = new AbortController();
search({source:'arxiv', query:'scientific figure', limit:3}, {signal:controller.signal})
  .then(papers => console.table(papers.map(({title, year, url}) => ({title, year, url}))))
  .catch(error => console.error(error.message));
```

| 参数 | 规则 |
| --- | --- |
| `query` | 1 到 200 字符的公开检索词。arXiv 按完整短语查找，Crossref 按题名相关度排序。结果过少时先缩短关键词 |
| `source` | `arxiv` 或 `crossref`。arXiv 的接口可能没有浏览器所需的跨域响应头，请从命令行访问 |
| `year` | 可省略。1900 至当年的整数。arXiv 按首次提交年份，Crossref 按出版年份 |
| `limit` | 每次查询 1 到 50 条，默认 10。仅取一页，过滤与去重后可少于此数 |

返回记录含 `id`、`source`、`title`、`year`、`authors` 和 `url`。arXiv 额外提供 `pdf`。浏览器展示题名和作者时请使用 `textContent`。arXiv 记录按去掉版本号的论文编号去重，保留首条的版本链接。Crossref 查期刊文章、会议论文及预印本等发布内容，按忽略大小写的 DOI 去重。两个来源不会自动拼接，预印本和正式版本之间的关系请自行核对。

## 网络与隐私

- 显式调用检索才会发出外部请求。指定的服务能看到关键词、年份、条数以及常规网络信息。勿将未公开论文全文或私人路径作为查询词。检索模块不发送选图、偏好、图片、Cookie 或模型凭据。
- 单次请求超时 20 秒，响应上限 4 MiB。网络故障、跨域限制、服务限流和不合规响应会报错，不会自动把查询发给另一家服务。空数组表示没有可用匹配。
- 同一页面或 Node 进程中的同一服务一次只发一个请求。完成后 arXiv 至少等 3 秒，Crossref 至少等 1 秒。连续调用会收到提示。多标签页或多个 CLI 进程不会共享时钟，批量脚本应串行请求并主动留出间隔。遇到 HTTP 429 请暂停并遵守服务方的退避要求。
- 接口依据可查 [arXiv 检索手册](https://info.arxiv.org/help/api/user-manual.html)、[arXiv 使用条款](https://info.arxiv.org/help/api/tou.html)、[Crossref 访问与速率限制](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/) 和 [Crossref 检索建议](https://www.crossref.org/documentation/retrieve-metadata/rest-api/tips-for-using-the-crossref-rest-api/)。
- 只验证解析逻辑、请求约束及错误处理时，运行 `node --test tests/papers.test.js`。测试使用离线响应，不请求外部服务。
