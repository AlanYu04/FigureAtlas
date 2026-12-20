# 研究插图里实际使用了哪些字体？

从 2026 年 ACL 长文和 CVPR 各取 10 篇，逐一查阅每篇的图 1 和图 2。40 张图中，26 张能辨认图内标题或标签的字体，涉及 14 篇论文。其余 13 张未能提取合格文字，1 张只有匿名字体名。未知项包含在 40 张的总数中。

**在可辨认的 26 张里，Arial 系列出现在 10 张，是这一小批图中出现最多的字体族。** 这组论文以英文为主，无法据此判断中文插图普遍使用哪款字体。对中文模板，可将微软雅黑或苹方作为设计选项，并注明实际显示取决于设备的已安装字体。

| 字体族 | 分组标题用到的图数 | 图内标签用到的图数 | 任一用途的图数 | 涉及论文数 |
| --- | ---: | ---: | ---: | ---: |
| Arial | 9 | 7 | 10 | 7 |
| Calibri | 2 | 3 | 3 | 2 |
| Times New Roman | 0 | 3 | 3 | 2 |
| Aptos | 0 | 2 | 2 | 2 |
| Cascadia Mono | 0 | 2 | 2 | 1 |
| Palatino | 2 | 2 | 2 | 1 |
| Comic Sans MS | 2 | 1 | 2 | 2 |
| Liberation Sans | 2 | 2 | 2 | 1 |
| Verdana | 0 | 1 | 1 | 1 |
| Segoe Print | 0 | 1 | 1 | 1 |
| DejaVu Sans | 0 | 1 | 1 | 1 |
| Cavolini | 1 | 1 | 1 | 1 |
| Ink Free | 0 | 1 | 1 | 1 |
| Georgia | 1 | 1 | 1 | 1 |
| Nimbus Mono L | 0 | 1 | 1 | 1 |
| Nimbus Roman No9 L | 1 | 1 | 1 | 1 |
| Baloo Tamma 2 | 0 | 1 | 1 | 1 |
| Liberation Serif | 0 | 1 | 1 | 1 |
| Baskerville Old Face | 0 | 1 | 1 | 1 |
| Berlin Sans FB Demi | 1 | 0 | 1 | 1 |

每张图内同一字体族只计一次。标题和标签有交叉，多款字体也可能同图出现，所以不能把各列简单相加。Arial 包含 Arial Black，粗体、斜体和常规体统一按字体族汇总。

## 三个可借鉴的细节

- [EDIR 图 1](https://aclanthology.org/2026.acl-long.2144.pdf#page=2) 把分组柱状图、两层环形图和成对案例放在一张图里。分组标题使用 Arial，环图中的类别和占比可辨认为 Verdana，案例说明使用 Segoe Print。后者作为示例材料单列。[图 2](https://aclanthology.org/2026.acl-long.2144.pdf#page=4) 则搭配 Arial 分区标题和 Segoe Print 过程标签。
- [PILOT 图 1](https://aclanthology.org/2026.acl-long.236.pdf#page=4) 区分阶段名、模块名、序列标签和短动作注记。可辨认的字体分别包括 Arial Black、Calibri、Cascadia Mono 和 Ink Free。手写风格集中在少数动作上。
- [UNICBench 图 1](https://openaccess.thecvf.com/content/CVPR2026/papers/Rong_UNICBench_UNIfied_Counting_Benchmark_for_MLLM_CVPR_2026_paper.pdf#page=1) 用层级金字塔和双层环形图表达两个分类维度，图中部分标签与标题使用 Comic Sans MS。PingFang SC 用于模型作答示例，因此不计入图表标注字体。

按本次人工归类，Segoe Print、Cavolini、Ink Free 和 Comic Sans MS 这四款手写或漫画风格字体至少有一款出现在 5 张图的标签或分组标题上，涉及 5 篇论文。建议先让手写体用于动作、短注记和对话，让数字与坐标沿用规整字体。这个建议没有经过可读性对照试验。

## 样本和判定方法

- 2026 年公开候选表按原顺序分别取 ACL 长文和 CVPR 各前 10 个条目，采用会议正式版 PDF。取每篇编号为 1、2 的插图，其中一张来自附录。挑选过程未使用个人喜好评分。该便利样本明显偏向方法图和开篇图。
- 按图注与版面目视确定每张图的边界。用 PyMuPDF 1.27.2.2 提取文本框中心在图内、含拉丁字母或数字的文字片段，去掉字体子集前缀。排除论文标题、正文、图注、公式和展示的示例材料，人工区分图内分组标题与其他标签。未能恢复字名的文字、轮廓和位图不作猜测。可辨认字体有时仅覆盖图中一部分文字。
- 图中类型由观察者按主用途归类，图表子型允许多选。单独的插图来源、PDF 页码、范围、原始字体名和具体用途见 [逐图数据](../src/fonts.json)。不含字体文件或原图。

## 逐图来源

页码按 PDF 文件页序，点击图号查看会议正式版。空白用途表示未识别出适用字体或该图无此用途。

| 论文编号 | 图号和出处 | 分组标题 | 图内标签 | 状态 |
| --- | --- | --- | --- | --- |
| ACL01 | [图 1 · 第 3 页](https://aclanthology.org/2026.acl-long.1480.pdf#page=3) | Arial | Arial | 已识别 |
| ACL01 | [图 2 · 第 4 页](https://aclanthology.org/2026.acl-long.1480.pdf#page=4) | — | — | 未提取出图内文字 |
| ACL02 | [图 1 · 第 2 页](https://aclanthology.org/2026.acl-long.2144.pdf#page=2) | Arial | Verdana、Arial | 已识别 |
| ACL02 | [图 2 · 第 4 页](https://aclanthology.org/2026.acl-long.2144.pdf#page=4) | Arial | Segoe Print | 已识别 |
| ACL03 | [图 1 · 第 2 页](https://aclanthology.org/2026.acl-long.571.pdf#page=2) | Arial | Arial | 已识别 |
| ACL03 | [图 2 · 第 7 页](https://aclanthology.org/2026.acl-long.571.pdf#page=7) | — | DejaVu Sans | 已识别 |
| ACL04 | [图 1 · 第 4 页](https://aclanthology.org/2026.acl-long.1413.pdf#page=4) | — | — | 未提取出图内文字 |
| ACL04 | [图 2 · 第 6 页](https://aclanthology.org/2026.acl-long.1413.pdf#page=6) | — | — | 未提取出图内文字 |
| ACL05 | [图 1 · 第 1 页](https://aclanthology.org/2026.acl-long.421.pdf#page=1) | — | — | 未提取出图内文字 |
| ACL05 | [图 2 · 第 3 页](https://aclanthology.org/2026.acl-long.421.pdf#page=3) | — | — | 未提取出图内文字 |
| ACL06 | [图 1 · 第 1 页](https://aclanthology.org/2026.acl-long.1280.pdf#page=1) | Calibri | Calibri | 已识别 |
| ACL06 | [图 2 · 第 4 页](https://aclanthology.org/2026.acl-long.1280.pdf#page=4) | Calibri | Calibri | 已识别 |
| ACL07 | [图 1 · 第 1 页](https://aclanthology.org/2026.acl-long.1044.pdf#page=1) | Cavolini | Cavolini、Arial | 已识别 |
| ACL07 | [图 2 · 第 3 页](https://aclanthology.org/2026.acl-long.1044.pdf#page=3) | Arial | Arial、Aptos | 已识别 |
| ACL08 | [图 1 · 第 4 页](https://aclanthology.org/2026.acl-long.236.pdf#page=4) | Arial | Cascadia Mono、Calibri、Ink Free | 已识别 |
| ACL08 | [图 2 · 第 4 页](https://aclanthology.org/2026.acl-long.236.pdf#page=4) | Arial | Cascadia Mono | 已识别 |
| ACL09 | [图 1 · 第 2 页](https://aclanthology.org/2026.acl-long.269.pdf#page=2) | Georgia、Palatino | Palatino、Georgia | 已识别 |
| ACL09 | [图 2 · 第 3 页](https://aclanthology.org/2026.acl-long.269.pdf#page=3) | Palatino | Palatino | 已识别 |
| ACL10 | [图 1 · 第 3 页](https://aclanthology.org/2026.acl-long.818.pdf#page=3) | Arial | Arial | 已识别 |
| ACL10 | [图 2 · 第 18 页](https://aclanthology.org/2026.acl-long.818.pdf#page=18) | Nimbus Roman No9 L | Nimbus Roman No9 L、Nimbus Mono L | 已识别 |
| CVPR01 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Liu_Unposed-to-3D_Learning_Simulation-Ready_Vehicles_from_Real-World_Images_CVPR_2026_paper.pdf#page=1) | — | Times New Roman | 已识别 |
| CVPR01 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Liu_Unposed-to-3D_Learning_Simulation-Ready_Vehicles_from_Real-World_Images_CVPR_2026_paper.pdf#page=3) | — | Times New Roman | 已识别 |
| CVPR02 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Sun_Dr._Seg_Revisiting_GRPO_Training_for_Visual_Large_Language_Models_CVPR_2026_paper.pdf#page=1) | — | — | 未提取出图内文字 |
| CVPR02 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Sun_Dr._Seg_Revisiting_GRPO_Training_for_Visual_Large_Language_Models_CVPR_2026_paper.pdf#page=3) | — | — | 未提取出图内文字 |
| CVPR03 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Rong_UNICBench_UNIfied_Counting_Benchmark_for_MLLM_CVPR_2026_paper.pdf#page=1) | Comic Sans MS | Comic Sans MS | 已识别 |
| CVPR03 | [图 2 · 第 4 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Rong_UNICBench_UNIfied_Counting_Benchmark_for_MLLM_CVPR_2026_paper.pdf#page=4) | Arial | Arial | 已识别 |
| CVPR04 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Wu_Modeling_Cross-vision_Synergy_for_Unified_Large_Vision_Model_CVPR_2026_paper.pdf#page=1) | Comic Sans MS | — | 已识别 |
| CVPR04 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Wu_Modeling_Cross-vision_Synergy_for_Unified_Large_Vision_Model_CVPR_2026_paper.pdf#page=3) | — | Aptos | 已识别 |
| CVPR05 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Yue_SEA-Vision_A_Multilingual_Benchmark_for_Comprehensive_Document_and_Scene_Text_CVPR_2026_paper.pdf#page=1) | — | — | 未提取出图内文字 |
| CVPR05 | [图 2 · 第 2 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Yue_SEA-Vision_A_Multilingual_Benchmark_for_Comprehensive_Document_and_Scene_Text_CVPR_2026_paper.pdf#page=2) | — | — | 未提取出图内文字 |
| CVPR06 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Zhang_Efficient_Hybrid_SE3-Equivariant_Visuomotor_Flow_Policy_via_Spherical_Harmonics_for_CVPR_2026_paper.pdf#page=1) | — | Times New Roman | 已识别 |
| CVPR06 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Zhang_Efficient_Hybrid_SE3-Equivariant_Visuomotor_Flow_Policy_via_Spherical_Harmonics_for_CVPR_2026_paper.pdf#page=3) | — | Baloo Tamma 2 | 已识别 |
| CVPR07 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Goswami_UniCorrn_Unified_Correspondence_Transformer_Across_2D_and_3D_CVPR_2026_paper.pdf#page=1) | Liberation Sans | Liberation Sans | 已识别 |
| CVPR07 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Goswami_UniCorrn_Unified_Correspondence_Transformer_Across_2D_and_3D_CVPR_2026_paper.pdf#page=3) | Liberation Sans | Liberation Sans、Liberation Serif | 已识别 |
| CVPR08 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Shan_Talking_Together_Synthesizing_Co-Located_3D_Conversations_from_Audio_CVPR_2026_paper.pdf#page=1) | — | — | 未提取出图内文字 |
| CVPR08 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Shan_Talking_Together_Synthesizing_Co-Located_3D_Conversations_from_Audio_CVPR_2026_paper.pdf#page=3) | — | — | 字体名无法识别 |
| CVPR09 | [图 1 · 第 2 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Duan_Evidential_Neural_Radiance_Fields_CVPR_2026_paper.pdf#page=2) | — | — | 未提取出图内文字 |
| CVPR09 | [图 2 · 第 3 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Duan_Evidential_Neural_Radiance_Fields_CVPR_2026_paper.pdf#page=3) | — | — | 未提取出图内文字 |
| CVPR10 | [图 1 · 第 1 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Huang_When_AVSR_Meets_Video_Conferencing_Dataset_Degradation_and_the_Hidden_CVPR_2026_paper.pdf#page=1) | Berlin Sans FB Demi | Baskerville Old Face | 已识别 |
| CVPR10 | [图 2 · 第 7 页](https://openaccess.thecvf.com/content/CVPR2026/papers/Huang_When_AVSR_Meets_Video_Conferencing_Dataset_Degradation_and_the_Hidden_CVPR_2026_paper.pdf#page=7) | — | — | 未提取出图内文字 |
