(() => {
  "use strict";

  const COPY = {
    zh: {
      pageTitle: "FigureAtlas — 按你的品味，画出能直接改的科研图",
      walkthroughHref: "./docs/WALKTHROUGH_ZH.md",
      walkthroughDownload: "WALKTHROUGH_ZH.md",
      "nav.film": "宣传片",
      "nav.evolution": "改图实录",
      "nav.rules": "规矩与口诀",
      "nav.scale": "图库规模",
      "nav.quickstart": "验货与上手",
      "hero.title": "按你的品味，画出能直接改的科研图",
      "hero.lede": "先从顶会原图里挑出合眼缘的画法，再用原话定下改稿规矩，直接导出分层 SVG、PPTX 与 Figma 文件。",
      "hero.play": "播放 120 秒宣传片",
      "hero.github": "GitHub 仓库",
      "hero.hf": "Hugging Face 图库",
      "hero.download": "下载 1080p 原片",
      "ch.0": "真实规模",
      "ch.1": "选图与反向检索",
      "ch.2": "绘制成稿",
      "ch.3": "原话改稿",
      "ch.4": "记住规矩 · 零违规",
      "ch.5": "四大图种成品",
      "evo.title": "从“AI 味丑图”到顶会方法图：真实 5 轮演进实录",
      "evo.sub": "不藏拙、不跳过中间废稿——点击上方版本或拖动对比滑块，看一次真实人机协作如何靠纯图选图门禁与 4 轮精准改稿，把四平八稳套框变成 0 告警、四格式可编辑的顶会方法图。",
      "evo.modeStep": "逐版演进 (01–05)",
      "evo.modeCompare": "拖动对比 (v1 vs v4.1)",
      "evo.kbdHint": "键切换版本",
      "evo.wfToggle": "查看 Stage 1 黑白线框",
      "evo.wfToggleOn": "返回 v4.1 全彩终稿",
      "evo.cmpLeft": "v1 · AI 惯性初稿",
      "evo.cmpRight": "v4.1 · 顶会定稿",
      "evo.cmpHeading": "拖动中缝滑块对比：v1 初稿 vs v4.1 定稿",
      "evo.btnV1": "看 v1 初稿",
      "evo.btnSplit": "对半对比",
      "evo.btnV41": "看 v4.1 定稿",
      "evo.lblQuote": "本轮作者反馈",
      "evo.lblDiag": "核心问题诊断",
      "evo.lblChange": "本轮关键动作",
      "evo.lblRule": "沉淀进系统的硬规矩",
      "evo.prevBtn": "← 上一版",
      "evo.nextBtn": "下一版 →",
      "evo.wfZoomMeta": "Stage 1 黑白线框 · 骨架与留白校验（0 重叠）",
      "taste.title": "第 0 幕：为什么动笔前先刷 2 分钟纯图？",
      "taste.sub": "对比「留下的」与「跳过的」，比写 500 字审美要求更准确",
      "taste.s1Lbl": "纯图刷卡样本",
      "taste.s1Sub": "隐藏图注干扰，纯凭视觉留 29 张 / 弃 36 张",
      "taste.s2Lbl": "留白率实测差异",
      "taste.s2Sub": "留下图平均留白更低，直接否掉空荡海报风",
      "taste.s3Lbl": "库内原生矢量调用",
      "taste.s3Sub": "含 5 个彩色卡通角色，可无损进 PPT / Figma 编辑",
      "taste.s4Lbl": "终稿门禁自检",
      "taste.s4Sub": "0 重叠 · 0 对比度告警 · 338/338 自动化测试通过",
      "taste.skTitle": "留弃归因锁定的构图跃迁（抽象骨架对照）",
      "taste.skDesc": "为尊重第三方论文版权，公开展示用抽象几何骨架对比「AI 默认套框」与「本次点名复刻的非对称顺时针闭环」。",
      svgLeftLbl: "AI 默认模板 · 作者跳过",
      svgLeftCap: "1-2-3-4 等宽套框、边框套娃",
      svgRightLbl: "选中构图骨架 · 点名复刻",
      svgRightCap: "无边框上二下一顺时针闭环",
      "hardRules.title": "沉淀进 FigureAtlas 的六条反 AI 味硬规矩",
      "hardRules.sub": "每一条都来自本轮真实吐槽，已写入默认画图积木、门禁与双机技能",
      "play.title": "读者可直接抄的「高杠杆改图口诀」",
      "play.sub": "改图不要泛泛说“再高级一点”，直接点破构图、边框、字阶和色比，往往 3 轮就能定稿",
      "play.thBad": "容易白改的模糊说法",
      "play.thGood": "一改就见效的高杠杆指令",
      "play.thAction": "直接套用",
      "play.copy": "复制",
      "play.copied": "已复制",
      "scale.title": "万张顶会图库，按科研图种整理",
      "scale.stat0": "顶会去图注参考图",
      "scale.stat1": "矢量图标与角色（27 类）",
      "scale.stat2": "顶会配色",
      "scale.stat3": "字体样张",
      "scale.hfTitle": "Hugging Face 公开参考图库（Xiaoguanbx/FigureAtlas-Assets）",
      "scale.disclosure": "GitHub 代码仓库保持轻量（约 43 MB，内置 5,120 个开源矢量图标、360 套色板与 24 套字体样张）；完整的 11,961 张去图注顶会论文参考图（约 908 MB，含 SHA-256 校验，覆盖 NeurIPS / ICML / ICLR / CVPR / ICCV）独立托管在 Hugging Face，支持一条命令自动拉取及国内镜像加速（仅供学术视觉参考，原图版权归原作者所有）。",
      "scale.hfCta": "查看 Hugging Face 图库",
      "spec.0.role": "方法图",
      "spec.0.count": "5,500+",
      "spec.0.paper": "ICLR 2026 · 多智能体纳什策略优化",
      "spec.1.role": "宣传首图",
      "spec.1.count": "2,600+",
      "spec.1.paper": "ICML 2026 · 多语种分词器行为评估套件",
      "spec.2.role": "动机图",
      "spec.2.count": "1,300+",
      "spec.2.paper": "ICML 2026 · 情景记忆与可执行程序记忆",
      "spec.3.role": "实验图",
      "spec.3.count": "900+ · 20 种图表",
      "spec.3.paper": "ICLR 2026 · 研究智能体检索归因分析",
      "dl.title": "真源文件现场验货：下载本图的真实可编辑源稿",
      "dl.desc": "彻底打消“是不是贴假图”的疑虑——全部文字、色岛、箭头与 9 个开源彩色矢量图标均为独立具名图层，下载后即可直接二次编辑。",
      "dl.pptx": "原生 PowerPoint (.pptx)",
      "dl.pptxHint": "独立文本框与矢量形状，双击即改",
      "dl.svg": "可编辑矢量图 (.svg)",
      "dl.svgHint": "按语义编组命名，直入 LaTeX / AI",
      "dl.figma": "Figma 具名图层 (.json)",
      "dl.figmaHint": "配套插件一键还原完整图层树",
      "dl.log": "完整画图实录 (.md)",
      "dl.logHint": "全过程 5 轮对话记录与复盘笔记",
      "works.title": "四大顶会图种 · 实画成品画廊",
      "works.sub": "全部由 FigureAtlas 实画并经 6 条规矩校验；点击任意图稿放大，矢量成品附原生源稿直下。",
      "works.fAll": "全部 5 张",
      "works.fMethod": "方法架构",
      "works.fMotivation": "动机对比",
      "works.fTeaser": "宣传首图",
      "works.fExperiment": "实验结果",
      "works.tagMethod": "方法架构",
      "works.tagMotivation": "动机对比",
      "works.tagTeaser": "宣传首图",
      "works.tagExperiment": "实验结果",
      "works.zeroBadge": "6 条规矩 0 违规",
      "works.w0.badge": "0 告警 · 定稿",
      "works.w0.title": "FigureAtlas 闭环架构定稿 (v4.1)",
      "works.w0.desc": "上二下一顺时针无边框闭环，调入 9 枚原生彩色矢量图标，经 5 轮真实改稿定型。",
      "works.w1.title": "多阶段检索与核验流程（三栏）",
      "works.w1.desc": "开启改稿规矩后首稿直接过审；对照未启用规矩时同类方法图检出 10 处问题。",
      "works.w2.title": "上下文干扰悖论与破局框架",
      "works.w2.desc": "双曲线检索悖论（召回 +57 pp vs 准确率 −27 pp）、三类失效模式与选择性核验流水线。",
      "works.w3.title": "多基准自适应核验增益矩阵",
      "works.w3.desc": "左栏 8 基准哑铃增益（Mean Δ +2.40 pp）配右栏 5 骨干标注热力矩阵与对照组。",
      "works.w4.badge": "手绘分层示例",
      "works.w4.title": "小熊·松鼠·翠鸟分层工作流海图",
      "works.w4.desc": "规划小熊、绘图松鼠与审稿翠鸟围绕同一份分层场景协作，文字、角色与路线均可独立修改。",
      "qs.title": "三步快速上手",
      "qs.note": "需要 Node.js 22+，无需外部密钥，偏好与稿件默认留在本机。",
      "qs.copy": "复制命令",
      "qs.copied": "已复制",
      "qs.s0.title": "克隆并一键下载参考图库",
      "qs.s0.desc": "仓库保持轻量（含 5,120 矢量图标与色板），完整 11,961 张去图注参考图托管在 Hugging Face，一条命令拉取（国内加 --mirror）：",
      "qs.s0.hfLink": "前往 Hugging Face 数据集页",
      "qs.s1.title": "方向键挑选风格并存偏好",
      "qs.s1.desc": "一屏一张看图，按直觉留下合眼缘的构图、配色、图标与字体：",
      "qs.keyKeep": "留下",
      "qs.keySkip": "跳过",
      "qs.keyUndo": "撤销",
      "qs.keyZoom": "放大",
      "qs.s2.title": "对话出稿与自动守规矩",
      "qs.s2.desc": "在常用的 AI 对话里直接描述修改意见。确认定稿后记下规矩，下一张图自动按规则自检。",
      "footer.tagline": "越用，越像你自己画的",
      "footer.runtime": "Node.js 22+ · 本地运行",
      "footer.top": "回到顶部",
      ariaPlayOverlay: "播放 120 秒宣传片",
      ariaCompare: "拖动对比 v1 初稿与 v4.1 定稿",
      ariaCloseLightbox: "关闭大图预览",
      ariaMenuToggle: "展开导航菜单",
      ariaLangToggle: "切换到英文",
      ariaZoomStage: "放大查看当前版本原图",
      steps: [
        {
          tab: "v1 · AI 初稿",
          name: "v1 · 典型 AI 惯性初稿",
          badge: "被直接打回",
          badgeClass: "status-bad",
          img: "./media/showcase/v1-ai-default.png",
          quote: "「这些颜色有点丑。不要那么四平八稳，边框全去掉，那种小字体是最丑的。当时选的那些架构都白看了吗？」",
          diag: [
            "虽然刚看完 65 票选图结果，动笔仍惯性退回 1-2-3-4 四列等宽方框。",
            "大列套卡片、卡片套小胶囊，三层边框套娃显得机械死板。",
            "大量细体小号浅灰副标题，缩到论文双栏后既看不清又显脏。"
          ],
          changes: [
            "启动硬性复盘：把 29 张留下图与 36 张跳过图拼图对照，重看选中构图。",
            "决定彻底抛弃等宽多列流水线模板与默认描边样式。"
          ],
          rule: "动笔前必须明确点名复刻作者留下的某张非对称构图骨架，严禁惯性退回四平八稳套框。"
        },
        {
          tab: "v2 · 过渡稿",
          name: "v2 · 半途而废的过渡尝试",
          badge: "改皮未换骨",
          badgeClass: "status-mid",
          img: "./media/showcase/v2-asymmetric-draft.png",
          quote: "「结构比四列松动了一点，但依然全是方框描边、细灰字和冰冷线框图标——还不够彻底。」",
          diag: [
            "虽然拆成了“上方主流程 + 下方放大区”，但本质仍是给每个节点套边框。",
            "单色细线图标偏冷冰冰，底部图例文字还被虚线箭头轻微穿过。"
          ],
          changes: [
            "验证了只做局部微调无法根治 AI 味，决定推倒重画并升级底层默认积木。",
            "把零重叠校验设为 Stage 3 强阻断门禁，杜绝箭头压字。"
          ],
          rule: "强制执行 Stage 1 黑白线框 → Stage 2 全彩肉眼质检 → Stage 3 零告警门禁三阶段流程。"
        },
        {
          tab: "v3 · 骨架破局",
          name: "v3 · 闭环骨架 + 零边框 + 彩色角色",
          badge: "偏空 · 信息不足",
          badgeClass: "status-mid",
          img: "./media/showcase/v3-borderless-loop.png",
          quote: "「味道已经不错了，但其实还差点——文字太少、信息量太少、太空了。」",
          diag: [
            "矫枉过正：去掉边框和小灰字后，把学术内容也一并掏空了。",
            "B 区中间缩略画板与 C 区 3 个阶段缩略图全沦为空白无字小色块。",
            "整体更像轻松的产品海报，而不是让审稿人读懂机制的顶会方法图。"
          ],
          changes: [
            "首次严格复刻选中参考的“上二下一顺时针闭环”，全局零边框 + 全加粗高对比大字。",
            "直接调入 9 个开源彩色原生矢量图标（含 5 个卡通角色），质感实现跨越。"
          ],
          rule: "去边框、去小灰字绝不等于把图掏空——严禁出现空白占位小色块，保持顶会级信息密度。"
        },
        {
          tab: "v4 · 高密度版",
          name: "v4 · 填满顶会学术信息密度",
          badge: "配色偏花哨",
          badgeClass: "status-mid",
          img: "./media/showcase/v4-dense-draft.png",
          quote: "「信息量够了，但颜色有点花里胡哨了吧——稍微减少点颜色，不用减少太多。」",
          diag: [
            "往卡片里补充结构化标签时，不自觉引入了蓝/青/橙/紫/绿/红 6 种饱和色。",
            "3 个彩色大岛叠加 4 色气泡和 4 色导出条，出现“彩虹糖看板”视觉噪音。"
          ],
          changes: [
            "彻底消灭所有空白缩略块，每个子区填满具体机制、指标、量级与 2 行审稿结论。",
            "实测验证：全加粗 ≥14pt 依然能容纳极高学术信息密度，无需依赖丑陋小灰字。"
          ],
          rule: "严格控色配比：70%+ 保持中性纯白/浅灰，只锁死 2 个主色 + 至多 1 个辅助语义色。"
        },
        {
          tab: "v4.1 · 终稿",
          name: "v4.1 · 鲜活又克制的顶会定稿",
          badge: "0 告警 · 已定稿",
          badgeClass: "status-good",
          img: "./media/showcase/v4_1-final.png",
          wireframeImg: "./media/showcase/v4_1-wireframe.png",
          quote: "「可以可以——这版刚好鲜活又不花哨，把整个改图流程润色公开，让大家看看怎么画图。」",
          diag: [
            "Stage 3 自动化评审 0 重叠、0 越界、0 对比度告警，全部必留术语核验通过。",
            "兼得非对称骨架、高信息密度、零边框清爽感与克制耐看的学术配色。"
          ],
          changes: [
            "保留 A 区淡蓝、B 区暖杏，将 C 区收成冷静浅灰蓝；砍掉紫色与艳绿彩虹小标签。",
            "B 区 4 位审稿员改用纯白气泡，4 种导出项改为中性浅灰条 + 极细左色标，导出 SVG / PNG / PPTX / Figma 四格式。"
          ],
          rule: "全部 6 条反 AI 味规矩已固化进默认画图积木、紧凑选图门禁与双机技能（338/338 测试通过）。"
        }
      ],
      hardRules: [
        ["01", "绝不画四平八稳等宽套框", "动笔前必须点名复刻作者选图留下的非对称骨架（闭环、主次分栏或局部放大），杜绝 1-2-3-4 等宽列。"],
        ["02", "默认去边框，纯色分层次", "大区、卡片、对话气泡和徽章默认无描边，仅靠柔和内部填充与极轻投影建立空间层次。"],
        ["03", "全加粗高对比，禁用小灰字", "彻底淘汰廉价默认字体与缩印不可读的细体浅灰副标题，全图保持高对比深墨清晰字阶。"],
        ["04", "高学术密度 + 克制控色", "严禁空白占位小色块，也严禁彩虹糖标签；70%+ 中性白灰打底，锁死 2 主色与至多 1 辅助色。"],
        ["05", "粗实体与弧线质感箭头", "跨区用粗实体块状箭头，内部用平滑弧线与 S 曲线配倒钩箭头，告别细柴火棍折线。"],
        ["06", "原生可编辑彩色矢量图标", "直接调用 5,000+ 开源矢量素材（含彩色卡通角色），免生图即可灵动表达，且可进 PPT / Figma 二次编辑。"]
      ],
      playbook: [
        ["「不好看，再改高级一点」", "「不要四列等宽方框，改用我刚才留下的那张“上二下一闭环”构图」", "不要四列等宽方框，改用我刚才留下的那张“上二下一闭环”构图"],
        ["「看起来太像 AI 画的了」", "「把所有卡片和气泡的外边框全去掉，只靠柔和纯色底和轻微投影分层次」", "把所有卡片和气泡的外边框全去掉，只靠柔和纯色底和轻微投影分层次"],
        ["「字看着累、有点乱」", "「删掉所有小号细体浅灰副标题，全图统一加粗深墨字」", "删掉所有小号细体浅灰副标题，全图统一加粗深墨字"],
        ["「干净是干净了，但太空了」", "「信息量太少——把所有空白缩略块填上真实模块名、箭头流向和关键数字」", "信息量太少——把所有空白缩略块填上真实模块名、箭头流向和关键数字"],
        ["「颜色有点怪、太花哨」", "「稍微收掉彩虹小标签，保留大区温度和图标色彩，次要标签统一改成中性浅灰」", "稍微收掉彩虹小标签，保留大区温度和图标色彩，次要标签统一改成中性浅灰"]
      ]
    },
    en: {
      pageTitle: "FigureAtlas — Scientific figures in your taste, editable down to every layer",
      walkthroughHref: "./docs/WALKTHROUGH.md",
      walkthroughDownload: "WALKTHROUGH.md",
      "nav.film": "Film",
      "nav.evolution": "Evolution",
      "nav.rules": "Rules & Playbook",
      "nav.scale": "Library",
      "nav.quickstart": "Files & Start",
      "hero.title": "Scientific figures in your taste — editable down to every layer",
      "hero.lede": "Pick visual references from top-conference papers, lock in plain-language revision rules, and export layered SVG, PPTX, and Figma files.",
      "hero.play": "Watch 120s Film",
      "hero.github": "GitHub Repo",
      "hero.hf": "Hugging Face Atlas",
      "hero.download": "Download 1080p MP4",
      "ch.0": "Library Scale",
      "ch.1": "Pick & Search",
      "ch.2": "Layered Draft",
      "ch.3": "Plain-Word Edits",
      "ch.4": "Saved Rules",
      "ch.5": "All 4 Figure Types",
      "evo.title": "From AI-Slop Draft to Editable Paper Figure: A Real 5-Round Log",
      "evo.sub": "No cherry-picking, no hidden failed drafts. Step through every iteration or drag the split curtain to see how a pure-image picker and 4 blunt critiques turned rigid nested boxes into a 0-warning, 4-format editable figure.",
      "evo.modeStep": "Step Proof (01–05)",
      "evo.modeCompare": "Split Compare (v1 vs v4.1)",
      "evo.kbdHint": "to step versions",
      "evo.wfToggle": "Peek Stage 1 Wireframe",
      "evo.wfToggleOn": "Back to v4.1 Color Final",
      "evo.cmpLeft": "v1 · AI Default Draft",
      "evo.cmpRight": "v4.1 · Publication Grade",
      "evo.cmpHeading": "Drag divider to compare: v1 Default vs. v4.1 Final",
      "evo.btnV1": "v1 Draft",
      "evo.btnSplit": "50 / 50 Split",
      "evo.btnV41": "v4.1 Final",
      "evo.lblQuote": "Author Critique",
      "evo.lblDiag": "Visual Diagnosis",
      "evo.lblChange": "Key Shifts Made",
      "evo.lblRule": "Permanent Rule Extracted",
      "evo.prevBtn": "← Previous",
      "evo.nextBtn": "Next →",
      "evo.wfZoomMeta": "Stage 1 monochrome wireframe · Geometry & overlap check (0 issues)",
      "taste.title": "Act 0: Why Swipe Pure Images Before Writing a Single Line?",
      "taste.sub": "Contrasting kept picks against skipped picks reveals more taste signal than a 500-word prompt",
      "taste.s1Lbl": "Caption-Free Cards Swiped",
      "taste.s1Sub": "Pure visual judgment: 29 kept vs. 36 skipped",
      "taste.s2Lbl": "Measured Whitespace Split",
      "taste.s2Sub": "Kept figures were denser—ruling out empty posters early",
      "taste.s3Lbl": "Native Open SVGs Used",
      "taste.s3Sub": "Including 5 color characters, editable in PPTX & Figma",
      "taste.s4Lbl": "Final Hard-Gate Issues",
      "taste.s4Sub": "0 overlaps · 0 contrast alerts · 338/338 tests passing",
      "taste.skTitle": "Layout Shift Locked by Keep vs. Skip Attribution",
      "taste.skDesc": "To respect third-party paper copyrights, this public page shows abstract geometric skeletons comparing the AI default against the explicitly adopted asymmetric loop.",
      svgLeftLbl: "AI Default · Skipped",
      svgLeftCap: "Symmetrical 1-2-3-4 nested boxes",
      svgRightLbl: "Kept Skeleton · Adopted",
      svgRightCap: "Borderless 2-over-1 clockwise loop",
      "hardRules.title": "Six Anti-AI-Slop Rules Hardened Into FigureAtlas",
      "hardRules.sub": "Each rule came directly from a failure in this session and now lives in default primitives and gates",
      "play.title": "High-Leverage Critique Cheat Sheet for Authors",
      "play.sub": "Point directly at skeleton, borders, typography weight, and color ratio to converge in 3–4 rounds",
      "play.thBad": "Low-Signal Prompt (Agent Guesses)",
      "play.thGood": "High-Leverage Critique (Fixes Immediately)",
      "play.thAction": "Use Now",
      "play.copy": "Copy",
      "play.copied": "Copied",
      "scale.title": "Top-conference figure library, indexed by diagram role",
      "scale.stat0": "Caption-free conference figures",
      "scale.stat1": "Vector icons & characters (27 sets)",
      "scale.stat2": "Conference palettes",
      "scale.stat3": "Font specimens",
      "scale.hfTitle": "Public Reference Atlas on Hugging Face (Xiaoguanbx/FigureAtlas-Assets)",
      "scale.disclosure": "The GitHub repository stays lightweight (~43 MB, bundling 5,120 open vector icons, 360 palettes, and 24 font specimens). The full 11,961 caption-free NeurIPS / ICML / ICLR / CVPR / ICCV reference atlas (~908 MB, SHA-256 verified) is hosted on Hugging Face and installs in one command with mirror support (for academic reference only; copyrights remain with original authors).",
      "scale.hfCta": "Open Hugging Face Dataset",
      "spec.0.role": "Method",
      "spec.0.count": "5,500+",
      "spec.0.paper": "ICLR 2026 · Multiplayer Nash Preference Optimization",
      "spec.1.role": "Teaser",
      "spec.1.count": "2,600+",
      "spec.1.paper": "ICML 2026 · TokSuite Tokenizer Evaluation",
      "spec.2.role": "Motivation",
      "spec.2.count": "1,300+",
      "spec.2.paper": "ICML 2026 · ProcMEM Procedural Memory",
      "spec.3.role": "Experiment",
      "spec.3.count": "900+ · 20 chart types",
      "spec.3.paper": "ICLR 2026 · UIS-Digger Attribution Analysis",
      "dl.title": "Inspect the Real Source Files: Download Editable Deliverables",
      "dl.desc": "Verify nothing is a flattened mock—every label, island, arrow, and all 9 open-license color vector icons export as independent named editable layers.",
      "dl.pptx": "Native PowerPoint (.pptx)",
      "dl.pptxHint": "Editable text boxes and native slide shapes",
      "dl.svg": "Editable Vector (.svg)",
      "dl.svgHint": "Named semantic groups ready for LaTeX or Illustrator",
      "dl.figma": "Figma Named Layers (.json)",
      "dl.figmaHint": "Import full layer hierarchy via bundled Figma plugin",
      "dl.log": "Full Walkthrough Log (.md)",
      "dl.logHint": "Complete 5-round human-agent transcript and notes",
      "works.title": "All Four Conference Figure Roles — Output Gallery",
      "works.sub": "Every figure below was built with FigureAtlas and checked against all 6 revision rules; click any plate to zoom or download editable vector source files.",
      "works.fAll": "All (5)",
      "works.fMethod": "Method",
      "works.fMotivation": "Motivation",
      "works.fTeaser": "Teaser",
      "works.fExperiment": "Experiments",
      "works.tagMethod": "Method",
      "works.tagMotivation": "Motivation",
      "works.tagTeaser": "Teaser",
      "works.tagExperiment": "Experiments",
      "works.zeroBadge": "6 rules · 0 flaws",
      "works.w0.badge": "0 warnings · Final",
      "works.w0.title": "FigureAtlas Clockwise Architecture (v4.1)",
      "works.w0.desc": "Borderless 2-over-1 clockwise loop with 9 native color vector icons refined across 5 real iterations.",
      "works.w1.title": "Multi-Stage Retrieval & Verification (3-Column)",
      "works.w1.desc": "Passed on the first draft with saved rules active; 10 issues flagged on baseline without rules.",
      "works.w2.title": "Context Distractor Paradox & Grounding Framework",
      "works.w2.desc": "Dual-curve retrieval paradox (+57 pp recall vs. −27 pp accuracy), 3 failure modes, and selective grounding pipeline.",
      "works.w3.title": "Adaptive Grounding Gain Across 8 Benchmarks",
      "works.w3.desc": "Left dumbbell gain chart across 8 benchmarks (Mean Δ +2.40 pp) paired with a 5-backbone annotated heatmap and controls.",
      "works.w4.badge": "Layered Hand-Drawn",
      "works.w4.title": "Bear, Squirrel & Kingfisher Layered Workflow",
      "works.w4.desc": "Planner bear, drawing squirrel, and review kingfisher collaborating on one layered scene with editable text, icons, and paths.",
      "qs.title": "Quickstart in three steps",
      "qs.note": "Requires Node.js 22+. No external API keys required; preferences and drafts stay local.",
      "qs.copy": "Copy command",
      "qs.copied": "Copied",
      "qs.s0.title": "Clone & download reference atlas",
      "qs.s0.desc": "The Git repo stays lightweight (with 5,120 open vectors & 360 palettes); pull the 11,961-figure atlas from Hugging Face in one command:",
      "qs.s0.hfLink": "Browse dataset on Hugging Face",
      "qs.s1.title": "Pick visual taste with arrow keys",
      "qs.s1.desc": "Review one reference at a time and save your preferred layouts, palettes, icons, and fonts:",
      "qs.keyKeep": "Keep",
      "qs.keySkip": "Skip",
      "qs.keyUndo": "Undo",
      "qs.keyZoom": "Zoom",
      "qs.s2.title": "Draft in chat and keep your rules",
      "qs.s2.desc": "Iterate in plain language with your coding agent. Once approved, saved rules enforce themselves on the next figure.",
      "footer.tagline": "The more you use it, the more it draws like you",
      "footer.runtime": "Node.js 22+ · Local-first",
      "footer.top": "Back to top",
      ariaPlayOverlay: "Play 120-second promo film",
      ariaCompare: "Drag to compare v1 default draft and v4.1 final",
      ariaCloseLightbox: "Close full-size preview",
      ariaMenuToggle: "Toggle navigation menu",
      ariaLangToggle: "Switch to Chinese",
      ariaZoomStage: "Zoom current figure version",
      steps: [
        {
          tab: "v1 · AI Default",
          name: "v1 · Classic AI-Slop First Draft",
          badge: "Rejected",
          badgeClass: "status-bad",
          img: "./media/showcase/v1-ai-default.png",
          quote: "“These colors look muddy. Stop drawing rigid equal columns, remove every border, tiny grey fonts are the worst—did you ignore every layout I picked?”",
          diag: [
            "Even right after reviewing 65 votes, the agent snapped back to 1-2-3-4 symmetrical columns.",
            "Triple-nested borders around columns, cards, and pills added heavy visual clutter.",
            "Tiny thin grey subtitles break legibility at two-column conference scale."
          ],
          changes: [
            "Built a Keep vs. Skip visual sheet to re-examine kept asymmetric layouts side by side.",
            "Committed to abandoning equal-column templates and default strokes completely."
          ],
          rule: "Agents must explicitly name and adopt a kept asymmetric layout skeleton before drawing a single node."
        },
        {
          tab: "v2 · Midway",
          name: "v2 · Halfway Structural Attempt",
          badge: "Surface Fix Only",
          badgeClass: "status-mid",
          img: "./media/showcase/v2-asymmetric-draft.png",
          quote: "“Looser than four equal columns, yet heavy strokes, tiny grey subtext, and monochrome outline icons still lingered.”",
          diag: [
            "Broke symmetry into top pipeline + bottom zoom-in, but kept box-and-stroke habits intact.",
            "Monochrome icons felt sterile and a dashed legend line slightly clipped text."
          ],
          changes: [
            "Confirmed piecemeal patches cannot cure AI slop—rebuilt default primitives from scratch.",
            "Turned overlap & clipping detection into a blocking Stage 3 export gate."
          ],
          rule: "Enforce strict Stage 1 Wireframe → Stage 2 Color & Visual QA → Stage 3 Zero-Issue Gate."
        },
        {
          tab: "v3 · Skeleton",
          name: "v3 · Asymmetric Loop + Zero Borders + Color SVGs",
          badge: "Too Sparse",
          badgeClass: "status-mid",
          img: "./media/showcase/v3-borderless-loop.png",
          quote: "“This already feels pretty good, but it is still lacking—too little text, too little information, too empty.”",
          diag: [
            "Over-correction: removing borders and grey fluff also stripped out real academic substance.",
            "Miniature canvases in Panels B and C became blank colored rectangles with wide dead space.",
            "Read like a light marketing poster rather than an informative ICML/NeurIPS method diagram."
          ],
          changes: [
            "Adopted the kept 2-over-1 clockwise evolution loop with zero borders and 100% bold typography.",
            "Pulled 9 native open-license color SVGs (including 5 character icons) directly from the library."
          ],
          rule: "Zero borders never means empty shells—ban blank colored placeholder rectangles and keep conference-grade density."
        },
        {
          tab: "v4 · Dense",
          name: "v4 · Full Conference-Grade Information Density",
          badge: "Too Colorful",
          badgeClass: "status-mid",
          img: "./media/showcase/v4-dense-draft.png",
          quote: "“Information density works now, but the colors got a bit loud and busy—dial them back slightly, not too much.”",
          diag: [
            "Filling cards with structured chips introduced 6 competing saturated hues at once.",
            "Rainbow-colored chips across 3 already-tinted islands diluted academic restraint."
          ],
          changes: [
            "Replaced every blank mini-box with labeled scene graphs, concrete counts, and 2-line critic verdicts.",
            "Proved bold ≥14pt typography comfortably supports dense technical diagrams without grey footnotes."
          ],
          rule: "Hold 70%+ calm neutral white/slate surfaces and cap active accents to 2 primary hues + at most 1 supporting accent."
        },
        {
          tab: "v4.1 · Final",
          name: "v4.1 · Lively Yet Restrained Final Deliverable",
          badge: "0 Warnings · Final",
          badgeClass: "status-good",
          img: "./media/showcase/v4_1-final.png",
          wireframeImg: "./media/showcase/v4_1-wireframe.png",
          quote: "“Spot on—lively without being loud. Polish this whole conversation into a public walkthrough so anyone can see how to draw with it.”",
          diag: [
            "Stage 3 automated review passed with 0 overlaps, 0 clipping, and 0 contrast warnings.",
            "Balances asymmetric flow, dense labeled mechanisms, zero borders, and calm 2+1 color harmony."
          ],
          changes: [
            "Kept soft sky (A) and warm cream (B), cooled Island C to calm mist-slate, and dropped purple/candy chips.",
            "Switched Island B critic bubbles to crisp white and unified export rows to neutral slate + slim accent bars; exported SVG, PNG, PPTX & Figma JSON."
          ],
          rule: "All 6 rules are now built into default primitives, compact picker gates, and agent skills (338/338 tests pass)."
        }
      ],
      hardRules: [
        ["01", "Never default to symmetrical 1-2-3-4 columns", "Explicitly name and replicate an asymmetric layout skeleton from kept picks before placing any coordinates."],
        ["02", "Borderless by default; pure fills carry hierarchy", "Islands, cards, bubbles, and badges use zero outer stroke plus soft surface contrast and whisper shadows."],
        ["03", "Bold high-contrast type; zero tiny grey subtitles", "Ban sterile default fonts and illegible thin grey sublabels so every word survives two-column conference scaling."],
        ["04", "High academic density with palette restraint", "No blank placeholder rectangles and no rainbow chip rows: 70%+ neutral white/slate, max 2 primary + 1 accent hue."],
        ["05", "Sculpted directional arrows", "Thick block arrows between islands and smooth curved or S-curve barbed arrows inside—never thin stick connectors."],
        ["06", "Native open-license color vector icons", "Tap 5,000+ editable SVGs (including color characters) for expressive figures that stay 100% editable in PPTX & Figma."]
      ],
      playbook: [
        ["“Make it look more professional.”", "“Drop the 4 equal columns—adopt the 2-over-1 clockwise loop from the layout reference I kept.”", "Drop the 4 equal columns—adopt the 2-over-1 clockwise loop from the layout reference I kept."],
        ["“It looks too AI-generated.”", "“Remove every outer border on islands, cards, and bubbles; use pure fill colors and soft shadows only.”", "Remove every outer border on islands, cards, and bubbles; use pure fill colors and soft shadows only."],
        ["“The text feels messy.”", "“Delete every tiny light-grey subtitle; keep all labels bold and ≥15pt high-contrast ink.”", "Delete every tiny light-grey subtitle; keep all labels bold and ≥15pt high-contrast ink."],
        ["“Clean, but too sparse.”", "“Replace every blank colored mini-box with real module labels, flow arrows, and concrete counts.”", "Replace every blank colored mini-box with real module labels, flow arrows, and concrete counts."],
        ["“The colors feel too busy.”", "“Dial back the rainbow chip colors slightly—keep the warm zone tints and color icons, unify small tags to neutral slate.”", "Dial back the rainbow chip colors slightly—keep the warm zone tints and color icons, unify small tags to neutral slate."]
      ]
    }
  };

  let currentLang = "zh";
  let activeStep = 4; // Open directly on v4.1 Final; step 01..05 or switch to Split Compare anytime
  let evoMode = "step";
  let showWireframe = false;

  const isFileProtocol = window.location.protocol === "file:";

  const video = document.getElementById("promo-video");
  const videoFrame = document.getElementById("video-frame");
  const overlayPlayBtn = document.getElementById("video-overlay-play");
  const heroPlayBtn = document.getElementById("play-promo-btn");
  const chapterButtons = Array.from(document.querySelectorAll(".chapter-btn"));

  const langToggleBtn = document.getElementById("lang-toggle");
  const menuToggleBtn = document.getElementById("menu-toggle");
  const siteNav = document.getElementById("site-nav");

  const modeStepBtn = document.getElementById("mode-step");
  const modeCompareBtn = document.getElementById("mode-compare");
  const stepperRow = document.getElementById("stepper-row");
  const stepTabsEl = document.getElementById("step-tabs");
  const proofIndexEl = document.getElementById("proof-index");
  const proofNameEl = document.getElementById("proof-name");
  const proofBadgeEl = document.getElementById("proof-badge");
  const wfToggleBtn = document.getElementById("wf-toggle");
  const evoCanvasWrap = document.getElementById("evo-canvas-wrap");
  const evoZoomTrigger = document.getElementById("evo-zoom-trigger");
  const evoStageImg = document.getElementById("evo-stage-img");
  const evoComparePanel = document.getElementById("evo-compare-panel");

  const inspQuoteEl = document.getElementById("insp-quote");
  const inspDiagEl = document.getElementById("insp-diag");
  const inspChangeEl = document.getElementById("insp-change");
  const inspRuleEl = document.getElementById("insp-rule");
  const stepNavEl = document.getElementById("step-nav");
  const prevStepBtn = document.getElementById("prev-step-btn");
  const nextStepBtn = document.getElementById("next-step-btn");

  const compareStage = document.getElementById("compare-stage");
  const compareRange = document.getElementById("compare-range");
  const compareReadout = document.getElementById("compare-readout");
  const presetButtons = Array.from(document.querySelectorAll(".preset-btn"));

  const svgLeftLbl = document.getElementById("svg-left-lbl");
  const svgLeftCap = document.getElementById("svg-left-cap");
  const svgRightLbl = document.getElementById("svg-right-lbl");
  const svgRightCap = document.getElementById("svg-right-cap");

  const antiRulesGrid = document.getElementById("anti-rules-grid");
  const playbookRowsEl = document.getElementById("playbook-rows");
  const walkthroughLink = document.getElementById("walkthrough-link");
  const worksGrid = document.getElementById("works-grid");
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const workCards = Array.from(document.querySelectorAll(".work-card"));

  const copyCloneBtn = document.getElementById("copy-clone-btn");
  const lightbox = document.getElementById("lightbox");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxMeta = document.getElementById("lightbox-meta");
  const lightboxStage = document.getElementById("lightbox-stage");
  const lightboxCloseBtn = document.getElementById("lightbox-close");

  let activeTracks = [];
  let pendingSeekTime = null;
  let lastZoomContext = null;

  /* ------------------------------------------------------------------------
     Shared Clipboard Helper (HTTPS, localhost HTTP, and file:// safe)
     ------------------------------------------------------------------------ */
  function fallbackCopyText(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyTextWithFeedback(text, buttonEl, labelEl, idleKey, copiedKey) {
    const flash = () => {
      buttonEl.classList.add("is-copied");
      if (labelEl) {
        labelEl.textContent = COPY[currentLang][copiedKey];
      }
      if (buttonEl._copyTimer) {
        window.clearTimeout(buttonEl._copyTimer);
      }
      buttonEl._copyTimer = window.setTimeout(() => {
        buttonEl.classList.remove("is-copied");
        if (labelEl) {
          labelEl.textContent = COPY[currentLang][idleKey];
        }
      }, 1800);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(flash).catch(() => {
        if (fallbackCopyText(text)) {
          flash();
        }
      });
    } else if (fallbackCopyText(text)) {
      flash();
    }
  }

  /* ------------------------------------------------------------------------
     Optional WebVTT Tracks (HTTP / HTTPS only — skip on file:// to avoid CORS)
     ------------------------------------------------------------------------ */
  function setupTracks() {
    if (!video || isFileProtocol) {
      return;
    }
    const specs = [
      { src: "./media/promo-120s-zh.vtt", srclang: "zh", label: "中文" },
      { src: "./media/promo-120s-en.vtt", srclang: "en", label: "English" }
    ];
    activeTracks = specs.map((spec) => {
      const trackEl = document.createElement("track");
      trackEl.kind = "captions";
      trackEl.src = spec.src;
      trackEl.srclang = spec.srclang;
      trackEl.label = spec.label;
      video.appendChild(trackEl);
      return trackEl;
    });
  }

  function syncTrackLanguage(lang) {
    if (!video || !video.textTracks || activeTracks.length === 0) {
      return;
    }
    const anyShowing = Array.from(video.textTracks).some((t) => t.mode === "showing");
    if (!anyShowing) {
      return;
    }
    Array.from(video.textTracks).forEach((t) => {
      t.mode = t.language === lang ? "showing" : "disabled";
    });
  }

  /* ------------------------------------------------------------------------
     Render Dynamic Section 2 (5-Round Evolution) & Section 3 (Rules + Playbook)
     ------------------------------------------------------------------------ */
  function renderEvolutionStep() {
    const dict = COPY[currentLang];
    const step = dict.steps[activeStep];

    if (stepTabsEl) {
      stepTabsEl.querySelectorAll(".step-tab").forEach((btn, idx) => {
        const isCurrent = idx === activeStep;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", String(isCurrent));
      });
    }

    if (evoMode === "compare") {
      const finalStep = dict.steps[dict.steps.length - 1];
      proofIndexEl.textContent = "01 → 05";
      proofNameEl.textContent = dict["evo.cmpHeading"];
      proofBadgeEl.textContent = finalStep.badge;
      proofBadgeEl.className = `status-badge ${finalStep.badgeClass}`;
      wfToggleBtn.classList.remove("is-visible", "is-on");

      inspQuoteEl.textContent = finalStep.quote;
      inspDiagEl.innerHTML = "";
      finalStep.diag.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        inspDiagEl.appendChild(li);
      });
      inspChangeEl.innerHTML = "";
      finalStep.changes.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        inspChangeEl.appendChild(li);
      });
      inspRuleEl.textContent = finalStep.rule;
      return;
    }

    proofIndexEl.textContent = `0${activeStep + 1} / 0${dict.steps.length}`;
    proofNameEl.textContent = step.name;
    proofBadgeEl.textContent = step.badge;
    proofBadgeEl.className = `status-badge ${step.badgeClass}`;

    const hasWf = Boolean(step.wireframeImg);
    const showingWf = hasWf && showWireframe;
    wfToggleBtn.classList.toggle("is-visible", hasWf);
    wfToggleBtn.classList.toggle("is-on", showingWf);
    wfToggleBtn.setAttribute("aria-pressed", String(showingWf));
    wfToggleBtn.textContent = showingWf ? dict["evo.wfToggleOn"] : dict["evo.wfToggle"];

    const imgSrc = showingWf ? step.wireframeImg : step.img;
    if (evoStageImg) {
      evoStageImg.src = imgSrc;
      evoStageImg.alt = showingWf ? `${step.name} — ${dict["evo.wfZoomMeta"]}` : step.name;
    }

    inspQuoteEl.textContent = step.quote;
    inspDiagEl.innerHTML = "";
    step.diag.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      inspDiagEl.appendChild(li);
    });
    inspChangeEl.innerHTML = "";
    step.changes.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      inspChangeEl.appendChild(li);
    });
    inspRuleEl.textContent = step.rule;

    if (prevStepBtn) {
      prevStepBtn.disabled = activeStep === 0;
    }
    if (nextStepBtn) {
      nextStepBtn.disabled = activeStep === dict.steps.length - 1;
    }
  }

  function renderStepTabs() {
    if (!stepTabsEl) {
      return;
    }
    const dict = COPY[currentLang];
    stepTabsEl.innerHTML = "";
    dict.steps.forEach((step, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-tab" + (idx === activeStep ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === activeStep));

      const numSpan = document.createElement("span");
      numSpan.className = "step-tab-num";
      numSpan.textContent = `0${idx + 1}`;

      const lblSpan = document.createElement("span");
      lblSpan.textContent = step.tab;

      btn.appendChild(numSpan);
      btn.appendChild(lblSpan);
      btn.addEventListener("click", () => {
        activeStep = idx;
        showWireframe = false;
        if (evoMode !== "step") {
          setEvolutionMode("step");
        } else {
          renderEvolutionStep();
        }
      });
      stepTabsEl.appendChild(btn);
    });
  }

  function renderHardRulesAndPlaybook() {
    const dict = COPY[currentLang];

    if (antiRulesGrid) {
      antiRulesGrid.innerHTML = "";
      dict.hardRules.forEach(([num, title, desc]) => {
        const card = document.createElement("article");
        card.className = "anti-rule-card";

        const numEl = document.createElement("span");
        numEl.className = "anti-rule-num";
        numEl.textContent = num;

        const titleEl = document.createElement("h4");
        titleEl.className = "anti-rule-title";
        titleEl.textContent = title;

        const descEl = document.createElement("p");
        descEl.className = "anti-rule-desc";
        descEl.textContent = desc;

        card.appendChild(numEl);
        card.appendChild(titleEl);
        card.appendChild(descEl);
        antiRulesGrid.appendChild(card);
      });
    }

    if (playbookRowsEl) {
      playbookRowsEl.innerHTML = "";
      dict.playbook.forEach(([bad, good, copyPayload]) => {
        const row = document.createElement("div");
        row.className = "playbook-row";

        const badP = document.createElement("p");
        badP.className = "play-bad";
        badP.textContent = bad;

        const goodP = document.createElement("p");
        goodP.className = "play-good";
        goodP.textContent = good;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "play-copy-btn";
        btn.innerHTML =
          '<svg class="icon-inline" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
          '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.5"/>' +
          '<path d="M10.5 5.5V3.5C10.5 2.95 10.05 2.5 9.5 2.5H3.5C2.95 2.5 2.5 2.95 2.5 3.5V9.5C2.5 10.05 2.95 10.5 3.5 10.5H5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
          "</svg>";
        const labelSpan = document.createElement("span");
        labelSpan.textContent = dict["play.copy"];
        btn.appendChild(labelSpan);

        btn.addEventListener("click", () => {
          copyTextWithFeedback(copyPayload, btn, labelSpan, "play.copy", "play.copied");
        });

        row.appendChild(badP);
        row.appendChild(goodP);
        row.appendChild(btn);
        playbookRowsEl.appendChild(row);
      });
    }
  }

  function setEvolutionMode(nextMode) {
    evoMode = nextMode === "compare" ? "compare" : "step";
    const isStep = evoMode === "step";

    if (modeStepBtn) {
      modeStepBtn.classList.toggle("is-active", isStep);
      modeStepBtn.setAttribute("aria-selected", String(isStep));
    }
    if (modeCompareBtn) {
      modeCompareBtn.classList.toggle("is-active", !isStep);
      modeCompareBtn.setAttribute("aria-selected", String(!isStep));
    }
    if (stepperRow) {
      stepperRow.classList.toggle("is-hidden", !isStep);
    }
    if (stepNavEl) {
      stepNavEl.classList.toggle("is-hidden", !isStep);
    }
    if (evoCanvasWrap) {
      evoCanvasWrap.classList.toggle("is-hidden", !isStep);
    }
    if (evoComparePanel) {
      evoComparePanel.classList.toggle("is-hidden", isStep);
    }

    renderEvolutionStep();
  }

  if (modeStepBtn) {
    modeStepBtn.addEventListener("click", () => setEvolutionMode("step"));
  }
  if (modeCompareBtn) {
    modeCompareBtn.addEventListener("click", () => setEvolutionMode("compare"));
  }
  if (wfToggleBtn) {
    wfToggleBtn.addEventListener("click", () => {
      showWireframe = !showWireframe;
      renderEvolutionStep();
    });
  }
  if (prevStepBtn) {
    prevStepBtn.addEventListener("click", () => {
      if (activeStep > 0) {
        activeStep -= 1;
        showWireframe = false;
        renderEvolutionStep();
      }
    });
  }
  if (nextStepBtn) {
    nextStepBtn.addEventListener("click", () => {
      if (activeStep < COPY[currentLang].steps.length - 1) {
        activeStep += 1;
        showWireframe = false;
        renderEvolutionStep();
      }
    });
  }

  /* Safe Keyboard ← / → Stepping (never collides with video scrubbing or inputs) */
  document.addEventListener("keydown", (event) => {
    if (evoMode !== "step" || (lightbox && lightbox.open)) {
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    const activeEl = document.activeElement;
    if (activeEl) {
      const tag = activeEl.tagName;
      if (
        tag === "VIDEO" ||
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        activeEl.isContentEditable ||
        (activeEl.closest && activeEl.closest(".video-stage, .compare-panel"))
      ) {
        return;
      }
    }

    const lastIdx = COPY[currentLang].steps.length - 1;
    if (event.key === "ArrowLeft" && activeStep > 0) {
      activeStep -= 1;
      showWireframe = false;
      renderEvolutionStep();
    } else if (event.key === "ArrowRight" && activeStep < lastIdx) {
      activeStep += 1;
      showWireframe = false;
      renderEvolutionStep();
    }
  });

  /* ------------------------------------------------------------------------
     Bilingual Toggle (中文 / EN)
     ------------------------------------------------------------------------ */
  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "zh";
    const dict = COPY[currentLang];

    document.documentElement.lang = currentLang === "zh" ? "zh-Hans" : "en";
    document.title = dict.pageTitle;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
      }
    });

    if (svgLeftLbl) svgLeftLbl.textContent = dict.svgLeftLbl;
    if (svgLeftCap) svgLeftCap.textContent = dict.svgLeftCap;
    if (svgRightLbl) svgRightLbl.textContent = dict.svgRightLbl;
    if (svgRightCap) svgRightCap.textContent = dict.svgRightCap;

    if (walkthroughLink) {
      walkthroughLink.setAttribute("href", dict.walkthroughHref);
      walkthroughLink.setAttribute("download", dict.walkthroughDownload);
    }

    if (langToggleBtn) {
      langToggleBtn.setAttribute("aria-label", dict.ariaLangToggle);
      langToggleBtn.querySelectorAll("[data-lang-label]").forEach((span) => {
        span.classList.toggle("is-current", span.getAttribute("data-lang-label") === currentLang);
      });
    }

    if (overlayPlayBtn) overlayPlayBtn.setAttribute("aria-label", dict.ariaPlayOverlay);
    if (compareRange) compareRange.setAttribute("aria-label", dict.ariaCompare);
    if (lightboxCloseBtn) lightboxCloseBtn.setAttribute("aria-label", dict.ariaCloseLightbox);
    if (menuToggleBtn) menuToggleBtn.setAttribute("aria-label", dict.ariaMenuToggle);
    if (evoZoomTrigger) evoZoomTrigger.setAttribute("aria-label", dict.ariaZoomStage);

    renderStepTabs();
    renderEvolutionStep();
    renderHardRulesAndPlaybook();

    if (lightbox && lightbox.open && lastZoomContext) {
      refreshLightboxLabels();
    }

    syncTrackLanguage(currentLang);
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      applyLanguage(currentLang === "zh" ? "en" : "zh");
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  if (menuToggleBtn && siteNav) {
    menuToggleBtn.addEventListener("click", () => {
      const open = siteNav.classList.toggle("is-open");
      menuToggleBtn.setAttribute("aria-expanded", String(open));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("is-open");
        menuToggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ------------------------------------------------------------------------
     Promo Video & Interactive Chapter Pills
     ------------------------------------------------------------------------ */
  function setActiveChapterByIndex(activeIndex) {
    chapterButtons.forEach((btn, idx) => {
      const active = idx === activeIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function chapterIndexForTime(seconds) {
    let matched = 0;
    for (let i = 0; i < chapterButtons.length; i += 1) {
      const start = Number(chapterButtons[i].getAttribute("data-time") || "0");
      if (seconds + 0.25 >= start) {
        matched = i;
      }
    }
    return matched;
  }

  function safePlayVideo() {
    if (!video) {
      return;
    }
    if (videoFrame) {
      videoFrame.classList.add("has-started");
    }
    const maybePromise = video.play();
    if (maybePromise && typeof maybePromise.catch === "function") {
      maybePromise.catch(() => {
        // Ignore autoplay restrictions in headless or muted policies.
      });
    }
  }

  function seekAndPlay(targetSeconds) {
    if (!video) {
      return;
    }
    pendingSeekTime = targetSeconds;
    try {
      video.currentTime = targetSeconds;
    } catch (_err) {
      // If media is not yet seekable, loadedmetadata listener will apply pendingSeekTime.
    }
    setActiveChapterByIndex(chapterIndexForTime(targetSeconds));
    safePlayVideo();
  }

  if (video) {
    video.addEventListener("loadedmetadata", () => {
      if (pendingSeekTime !== null) {
        try {
          video.currentTime = pendingSeekTime;
        } catch (_err) {
          // Ignore seek errors on unavailable media.
        }
        pendingSeekTime = null;
      }
    });

    video.addEventListener("play", () => {
      if (videoFrame) {
        videoFrame.classList.add("has-started");
      }
    });

    video.addEventListener("timeupdate", () => {
      setActiveChapterByIndex(chapterIndexForTime(video.currentTime));
    });
  }

  if (overlayPlayBtn) {
    overlayPlayBtn.addEventListener("click", () => safePlayVideo());
  }

  if (heroPlayBtn) {
    heroPlayBtn.addEventListener("click", () => {
      if (videoFrame) {
        videoFrame.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      safePlayVideo();
    });
  }

  chapterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.getAttribute("data-time") || "0");
      seekAndPlay(target);
    });
  });

  /* ------------------------------------------------------------------------
     Interactive Split Compare Slider (v1 vs v4.1)
     ------------------------------------------------------------------------ */
  function setComparePosition(rawValue) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(rawValue))));
    if (compareStage) {
      compareStage.style.setProperty("--pos", `${clamped}%`);
      compareStage.setAttribute("data-position", String(clamped));
      compareStage.classList.toggle("hide-before-label", clamped < 18);
      compareStage.classList.toggle("hide-after-label", clamped > 82);
    }
    if (compareRange && Number(compareRange.value) !== clamped) {
      compareRange.value = String(clamped);
    }
    if (compareReadout) {
      compareReadout.textContent = `${clamped}%`;
    }

    presetButtons.forEach((btn) => {
      const preset = Number(btn.getAttribute("data-preset"));
      const isMatch =
        (preset === 100 && clamped >= 92) ||
        (preset === 0 && clamped <= 8) ||
        (preset === 50 && clamped > 8 && clamped < 92);
      btn.classList.toggle("is-active", isMatch);
    });
  }

  if (compareRange) {
    compareRange.addEventListener("input", () => setComparePosition(compareRange.value));
    compareRange.addEventListener("change", () => setComparePosition(compareRange.value));
  }

  if (compareStage) {
    let dragging = false;

    const updateFromClientX = (clientX) => {
      const rect = compareStage.getBoundingClientRect();
      if (rect.width <= 0) {
        return;
      }
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setComparePosition(pct);
    };

    compareStage.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse") {
        event.preventDefault();
      }
      if (compareRange && typeof compareRange.focus === "function") {
        compareRange.focus({ preventScroll: true });
      }
      dragging = true;
      updateFromClientX(event.clientX);
    });

    window.addEventListener("pointermove", (event) => {
      if (!dragging) {
        return;
      }
      updateFromClientX(event.clientX);
    });

    const stopDragging = () => {
      dragging = false;
    };
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", stopDragging);
  }

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setComparePosition(btn.getAttribute("data-preset") || "50");
    });
  });

  /* ------------------------------------------------------------------------
     One-Click Copy Clone Command
     ------------------------------------------------------------------------ */
  if (copyCloneBtn) {
    copyCloneBtn.addEventListener("click", () => {
      const targetId = copyCloneBtn.getAttribute("data-copy-target");
      const codeEl = targetId ? document.getElementById(targetId) : null;
      const text = codeEl ? codeEl.textContent.trim() : "";
      if (!text) {
        return;
      }
      const label = copyCloneBtn.querySelector("[data-i18n]");
      copyTextWithFeedback(text, copyCloneBtn, label, "qs.copy", "qs.copied");
    });
  }

  /* ------------------------------------------------------------------------
     Accessible Specimen & Plate Lightbox (<dialog>)
     ------------------------------------------------------------------------ */
  function refreshLightboxLabels() {
    if (!lastZoomContext) {
      return;
    }
    const dict = COPY[currentLang];
    if (lastZoomContext.kind === "evolution") {
      const step = dict.steps[lastZoomContext.stepIdx];
      lightboxTitle.textContent = step.name;
      lightboxMeta.textContent = lastZoomContext.wireframe ? dict["evo.wfZoomMeta"] : step.badge;
    } else {
      lightboxTitle.textContent = (lastZoomContext.titleKey && dict[lastZoomContext.titleKey]) || "";
      lightboxMeta.textContent = (lastZoomContext.metaKey && dict[lastZoomContext.metaKey]) || "";
    }
  }

  function openLightbox(src, context) {
    if (!lightbox || !lightboxStage || !src) {
      return;
    }
    lastZoomContext = context;
    refreshLightboxLabels();

    lightboxStage.innerHTML = "";
    const img = document.createElement("img");
    img.src = src;
    img.alt = lightboxTitle.textContent || "Full-size preview";
    lightboxStage.appendChild(img);

    if (typeof lightbox.showModal === "function") {
      lightbox.showModal();
    } else {
      lightbox.setAttribute("open", "");
    }
  }

  function closeLightbox() {
    if (!lightbox) {
      return;
    }
    if (typeof lightbox.close === "function" && lightbox.open) {
      lightbox.close();
    } else {
      lightbox.removeAttribute("open");
    }
    if (lightboxStage) {
      lightboxStage.innerHTML = "";
    }
    if (lastZoomContext && lastZoomContext.trigger && typeof lastZoomContext.trigger.focus === "function") {
      lastZoomContext.trigger.focus();
    }
  }

  if (evoZoomTrigger) {
    evoZoomTrigger.addEventListener("click", () => {
      const step = COPY[currentLang].steps[activeStep];
      const showingWf = Boolean(step.wireframeImg) && showWireframe;
      const src = showingWf ? step.wireframeImg : step.img;
      openLightbox(src, {
        kind: "evolution",
        stepIdx: activeStep,
        wireframe: showingWf,
        trigger: evoZoomTrigger
      });
    });
  }

  document.querySelectorAll("[data-zoom-src]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      openLightbox(trigger.getAttribute("data-zoom-src"), {
        kind: "static",
        titleKey: trigger.getAttribute("data-zoom-title-key"),
        metaKey: trigger.getAttribute("data-zoom-meta-key"),
        trigger
      });
    });
  });

  if (lightboxCloseBtn) {
    lightboxCloseBtn.addEventListener("click", closeLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });
    lightbox.addEventListener("close", () => {
      if (lightboxStage) {
        lightboxStage.innerHTML = "";
      }
    });
  }

  /* ------------------------------------------------------------------------
     Filterable 5-Figure Output Gallery
     ------------------------------------------------------------------------ */
  function setGalleryFilter(filterRole) {
    const role = filterRole || "all";
    if (worksGrid) {
      worksGrid.setAttribute("data-active-filter", role);
    }
    filterTabs.forEach((tab) => {
      const active = tab.getAttribute("data-filter") === role;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    workCards.forEach((card) => {
      const show = role === "all" || card.getAttribute("data-role") === role;
      card.classList.toggle("is-hidden", !show);
    });
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setGalleryFilter(tab.getAttribute("data-filter") || "all");
    });
  });

  setupTracks();
  setComparePosition(50);
  setEvolutionMode("step");
  setGalleryFilter("all");
  applyLanguage("zh");
})();
