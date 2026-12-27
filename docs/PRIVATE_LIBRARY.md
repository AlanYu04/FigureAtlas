# 自建参考库与扩库

[回到命令行参考](AGENT_GUIDE.md) · [文档索引](README.md)

已有本地图库索引（JSON 或 CSV）与对应预览图目录时，可直接传给 `tools/figureatlas.js start` 或 `tools/agent.js start`。原始论文、缩略图、历史选票和工作目录均放在 `.private/` 下由作者自行保管，不提交到 Git。

## 0. 一键下载官方 11,961 张参考图库（Hugging Face）

官方整理好的 11,961 张去图注顶会参考图库（`v3.2`，约 908 MB）托管在 [Hugging Face Datasets (`Xiaoguanbx/FigureAtlas-Assets`)](https://huggingface.co/datasets/Xiaoguanbx/FigureAtlas-Assets)，一条命令自动下载、校验 SHA-256 并解压到 `.private/atlas/releases/v3.2/`：

```sh
# 国际网络
node tools/figureatlas.js download-atlas

# 国内网络推荐（走 hf-mirror.com 加速，免代理）
node tools/figureatlas.js download-atlas --mirror
```

查看本机是否已就绪：`node tools/figureatlas.js download-atlas --check`。

## 1. 索引字段格式

支持 UTF-8 JSON 数组或 CSV，每条记录至少包含安全的 `id` 和 `title`：

| 字段 | 说明 |
| :--- | :--- |
| `id` | 1–100 个字母、数字、下划线或连字符（可含非开头单点，禁止路径分隔符或 URL）。对应预览图文件名为 `<id>.webp` / `.png` / `.jpg` / `.jpeg`（也可省略 `local-` 前缀）。 |
| `title` | 论文标题或参考图名 |
| `role` | 主用途：`方法`、`动机`、`宣传首图`、`实验`（不确定可标 `待核`） |
| `layout` | 构图标签，如 `分阶段`、`并行分支`、`循环`、`对照`、`层级`、`矩阵` |
| `tone` / `colors` | 色调（如 `冷色`/`暖色`/`中性`）与空格分隔的十六进制主色（最多 8 个） |
| `source` / `venue` / `year` / `number` | 来源链接、会议/年份与图号，便于回查原论文 |
| `publicationStatus` | 正式录用可填 `accepted`，未核实预印本填 `preprint-unconfirmed` |
| `section` / `sectionVerified` | 实验图对应正文小节号与是否已核对 |
| `whitespace` / `visual` | 可选留白率（0–1）与 32 维视觉网格特征，用于构图检索与留弃统计 |

## 2. 接入选图台

在 `figureatlas start` 中直接显式指定图库索引与预览目录（若已放到 `.private/atlas/releases/<version>/` 下且含 `library.json` 与 `preview/`，也会自动识别）：

```sh
node tools/figureatlas.js start .private/my-fig \
  --role "方法" \
  --brief "一句话图意" \
  --library .private/atlas/v1/library.json \
  --previews .private/atlas/v1/preview
```

如需叠加已确认的历史人工投票记录 CSV，可加 `--votes .private/atlas/seed/author-votes.csv`。

## 3. 固定版本快照与扩库迁移

扩充图库时，建议先固定只读版本快照（避免软链接），再用 `tools/agent.js migrate` 将旧会话无缝迁移到新目录，保留原有投票历史与撤销栈：

```sh
d=.private/atlas
node tools/agent.js migrate "$d/v1/studio" "$d/v2/studio" \
  "$d/v1/library.json" "$d/v2/library.json" "$d/v2/preview"
node tools/agent.js start "$d/v2/studio" 0 "$d/v2/library.json" "$d/v2/preview"
```

迁移会校验旧库指纹及每条旧记录的 `id` 与 `title`。目标会话目录必须为空或尚未创建；切勿更改旧图 ID 来复用另一张图的投票记录。
