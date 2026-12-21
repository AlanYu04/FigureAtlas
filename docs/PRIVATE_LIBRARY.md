# 自建参考库与扩库

[回到助手指南](AGENT_GUIDE.md#接手与启动) · [偏好怎样影响推荐](PREFERENCE.md)

已有 JSON 或 CSV 和对应预览时，直接按助手指南启动即可。这里给需要维护几千张图的作者提供一条可选的本地处理路径。原始论文、图像、历史判断和工作目录都由作者保管。图源和元数据索引的使用条件要分别核对。

## 准备文件

以下可选工具使用 macOS 或 Linux、Python 3.11+、Pillow、NumPy、PyMuPDF 和 `/usr/bin/curl`。使用选图和绘制功能只需要 Node.js 22+。可用临时环境安装图像工具。

```sh
umask 077
mkdir -p .private/atlas/seed .private/archive/images
python3 -m venv .private/venv
. .private/venv/bin/activate
python -m pip install Pillow numpy PyMuPDF
python -m unittest discover -s tests -p 'test_atlas*.py'
```

| 相对路径 | 内容 |
| --- | --- |
| `.private/archive/catalog.jsonl` | 每行一张已归档的图。需要 `title`、`source`、`sha256`、`id`，补采还需要 128 位差异指纹的 32 位十六进制表示 `dhash`。ID 为 PNG 的 SHA-256 前 20 个小写十六进制字符。保留 `venue`、`year`、`page`、`number`、`caption`、`category` 便于核验。 |
| `.private/archive/images/<id>.png` | 与归档校验值一致的 PNG。索引 ID 自动加上 `local-`。 |
| `.private/atlas/seed/labels.csv` | UTF-8 表头至少含 `记录ID,论文题名`。可选列为用途、副用途、构图标签、字体、图形、arXiv 编号。ID 和题名必须同时匹配。 |
| `.private/atlas/seed/index.csv` | 仅联网采集需要。可参考 [Paper Figure Library 固定版本](https://huggingface.co/datasets/CIawevy/paper-figure-library/tree/9be8f962efc26a069cb19ae6d7563e08e82bf61b) 的索引。需要 `title,venue,paper_url,pdf_url,caption,number,page,qa_flags,delivery_risk`。页码从 1 开始，最后两项为 JSON，风险字段需含 `risk_severity`。 |

从零开始时可以准备空的 `catalog.jsonl` 和仅有表头的 `labels.csv`，再进行补采。只要已有归档，也可以跳过联网步骤。

## 会议论文和预印本

混合来源时，在选图索引里保留可回查的论文链接、图号、会议或平台及年份。JSON 可另填 `publicationStatus` 和 `captionSource`，CSV 对应“发表状态”和“图注来源”。这两列可留空。仅在核对录用清单后填 `accepted`。公开预印本尚未查到正式发表记录时填 `preprint-unconfirmed`，选图页会显示“发表状态待核”。平台热度和图面检查都不能证明论文经过评审。

图注来自自动摘要时，在 `captionSource` 中写明生成来源，引用前回到原文核对。首图中的结果展示可单独标注图形类型。要标为正文实验图，还应核对章节和图注。自动收录和质量筛查不会产生个人选择记录。

## 区分图的位置、用途和图形

一张图可以同时有三个属性。比如论文第一张图用柱状图突出主要贡献，可记为 `number: 1`、`role: 宣传首图`、`chart: 柱状图`。按图注和图面判断它在回答什么问题。

| 主用途 | 判断线索 |
| --- | --- |
| 动机 | 为什么现有方案会失败，或问题在哪里 |
| 宣传首图 | 读者第一眼应该看到哪个贡献、能力或亮点 |
| 方法 | 组件之间怎样连接，输入怎样变成输出 |
| 实验 | 如何比较结果、呈现误差、分析消融或展示定性差异 |

难以判定的图先标 `待核`。JSON 索引可用 `roleConfidenceBand` 记录分类把握度，取 `high`、`medium` 或 `low`。在核过实验章节的图上填写 `section`、`sectionTitle` 和布尔值 `sectionVerified`。CSV 中对应“正文节号”“章节标题”和“章节已核”。填写小节号如 5.2.1 并标记已核后，快筛可按第 5 节查到该图。若只看过图面，将最后一项设为 `false`。自动定位前置章节时留意跨页浮动图，引用前核对原文。布尔值 `featured` 表示图库精选，和分类把握度、作者投票分别保存。

## 采集与检查

```sh
d=.private/atlas
python tools/atlas_collect.py --root "$d" --archive .private/archive --target 20
python tools/atlas_index.py --root "$d" --archive .private/archive --labels "$d/seed/labels.csv"
cat "$d/acquisition.json" "$d/summary.json"
```

- `--target` 是新采集区的累计目标，范围 1–3000。采集器仅访问 CVPR2026、ICCV2025、ICLR2026、ICML2025 已匹配论文的约定图源。按页码和图注定位裁切，记录来源和裁切坐标。只从可信源获取 PDF，使用更新的解析器和受限的本地账户。
- 一次运行至多约 15 分钟，在批次间检查暂停文件 `$d/PAUSE` 和剩余空间。超时或遇到限流时，按 `retryAfter` 稍后重跑同一命令。可由常驻机器上的定时任务执行。采集有排他锁。同一目录一次只运行一个索引进程。
- 检查 `acquisition.json` 的状态、收图数和跳过数，查看 `failed/` 原因。缺图或校验不符的记录需核对。原图完整时可重新生成预览。只在输入验证通过后替换索引。检查 `summary.json` 的 `total`、`duplicates`、`missing`，确认程序本次成功退出，避免把旧结果当新结果。
- 索引按 ID、标准化题名、出处、文件散列和近似图像指纹去重。128 位指纹差异不超过 7 位会被跳过。当前每篇保留一张，不能保证识别所有改画或跨站转载。
- 构图提示使用留白分区，并对可能混入的多行图注做检查。4×4 网格给出 16 个暗度和 16 个色彩分布值。主题词、色板、字体和分区都属于检索线索。投影分区无法判断因果或并行关系。出版前按页、图号和原文重新核对。
- 目视检查裁切完整性，排除截断、正文混入和错误图号。机器接收的候选只可供筛选，不能充当个人偏好。未经许可不分发第三方原图。

## 固定版本再交给助手

从审核后的索引建立只读输入快照。用真实副本或写时复制，避免软链接或硬链接。下面在全新的版本目录中执行，保留旧目录。

```sh
set -eu
umask 077
d=.private/atlas
v="$d/v1"
mkdir "$v"
cp "$d/library.json" "$d/summary.json" "$v/"
mkdir "$v/preview"
python - "$d" "$v" <<'PY'
import hashlib, json, shutil, sys
from pathlib import Path
d, v = map(Path, sys.argv[1:])
for row in json.loads((v / "library.json").read_bytes()):
    name = row["id"] + ".webp"
    dest = v / "preview" / name
    shutil.copyfile(d / "preview" / name, dest)
    if hashlib.sha256(dest.read_bytes()).hexdigest() != row["previewSHA256"]:
        raise ValueError("Preview mismatch")
PY
node tools/agent.js start "$v/studio" 0 "$v/library.json" "$v/preview"
```

扩库后先停旧会话，按上面步骤生成 v2 快照，**先迁移，再启动**。保留旧索引，旧目录中的历史导出仍然可用。

```sh
d=.private/atlas
node tools/agent.js migrate "$d/v1/studio" "$d/v2/studio" "$d/v1/library.json" "$d/v2/library.json" "$d/v2/preview"
node tools/agent.js start "$d/v2/studio" 0 "$d/v2/library.json" "$d/v2/preview"
```

迁移校验旧库指纹和每条旧记录的 ID、题名。目标会话目录必须为空或尚未建立。新库缺少旧记录时，先修复目录或单独开新会话。仅更新特征且 ID 与题名序列完全相同时，保留旧会话备份即可切换输入。不要更改一张旧图的 ID 来复用另一张图的判断。
