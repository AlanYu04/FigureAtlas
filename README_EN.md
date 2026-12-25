<div align="center">

# FigureAtlas

**Swipe pure-image references for 2 minutes. Craft editable top-venue paper figures directly in your AI chat.**

[![License: MIT](https://img.shields.io/badge/License-MIT-1E5BB8?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-1E5BB8?style=flat-square)](https://nodejs.org/)
[![Reference Atlas](https://img.shields.io/badge/Paper_Figures-11%2C961_Caption--Free-33465B?style=flat-square)](#whats-bundled-out-of-the-box)
[![Vector Icons](https://img.shields.io/badge/Open_SVGs-5%2C120_Native_Editable-156A5D?style=flat-square)](docs/VECTORS.md)
[![Automated Tests](https://img.shields.io/badge/Tests-339%2F339_Passing-156A5D?style=flat-square)](#advanced-tools--documentation)

[简体中文](README.md) · **English** · [Interactive Before/After Demo](https://alanyu04.github.io/FigureAtlas/showcase.html) · [Real 4-Round Walkthrough](docs/WALKTHROUGH.md) · [Style Presets](presets/index.json) · [Agent Entry](AGENTS.md)

</div>

<br/>

![FigureAtlas — Planner, Drawing Agent, and Review collaborating around one editable layered figure](media/motivation.png)

---

## Real 4-Round Evolution (From AI-Slop First Draft to Top-Venue Figure)

![FigureAtlas — From AI-Slop First Draft to Editable Top-Venue Figure](media/showcase/evolution-banner.png)

<p align="center">
  <em>Every figure below was built through the exact same workflow and exported with <strong>0 overlaps, 0 contrast warnings</strong> into native editable PowerPoint, SVG, and Figma layers.</em><br/>
  Read the unvarnished <a href="docs/WALKTHROUGH.md"><strong>English Walkthrough</strong></a> · <a href="docs/WALKTHROUGH_ZH.md"><strong>中文完整实录</strong></a> · Try the <a href="https://alanyu04.github.io/FigureAtlas/showcase.html"><strong>Live Interactive Split-Slider Proof Sheet</strong></a>
</p>

---

## Live Editable Showcase (Download & Edit Directly in PPTX / Figma)

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="media/showcase/v4_1-final.png"><img src="media/showcase/v4_1-final.png" alt="FigureAtlas Method Overview v4.1"/></a>
      <p align="center">
        <strong>FigureAtlas Method Overview</strong><br/>
        <sub>Asymmetric 2-over-1 clockwise loop · borderless islands · 9 native color vector characters · 0 warnings</sub><br/>
        <a href="media/showcase/figureatlas-method.pptx">PowerPoint (.pptx)</a> ·
        <a href="media/showcase/figureatlas-method.svg">SVG</a> ·
        <a href="media/showcase/figureatlas-method.scene.json">Figma JSON</a> ·
        <code>alan-clockwise-loop</code>
      </p>
    </td>
    <td width="50%" valign="top">
      <a href="media/showcase/icml-specdec-final.png"><img src="media/showcase/icml-specdec-final.png" alt="Speculative Decoding ICML 2023 Oral Redraw"/></a>
      <p align="center">
        <strong>Speculative Decoding (ICML 2023 Oral Redraw)</strong><br/>
        <sub>One-shot result after 40 pure-image swipes · exact ICML 2023 curve &amp; formulas · 0 warnings</sub><br/>
        <a href="media/showcase/icml-specdec.pptx">PowerPoint (.pptx)</a> ·
        <a href="media/showcase/icml-specdec.svg">SVG</a> ·
        <a href="media/showcase/icml-specdec.scene.json">Figma JSON</a> ·
        <code>alan-analytical-dual</code>
      </p>
    </td>
  </tr>
</table>

---

## Why FigureAtlas?

| Pain Point in Typical AI Drawing | How FigureAtlas Solves It |
| :--- | :--- |
| **Prompt guessing** — describing visual taste in text almost always misses the mark | **2-minute pure-image picker** (`← Keep` / `→ Skip`, 40 cards, zero caption noise) + **Keep vs. Skip 4-angle visual attribution** |
| **Rigid 1-2-3-4 nested boxes** — LLMs default to flat columns and tiny grey text | **Explicit skeleton anchoring** directly from your kept layout picks + clean borderless / hairline precision primitives |
| **Uneditable bitmaps** — fixing one typo means regenerating the entire image | **100% structured vector scenes** exported simultaneously to **SVG, 2× PNG, native editable PPTX, and Figma named layers** |
| **Silent style drift** — one-off drafts pollute your future figures | **Strict 3-stage gate** (Wireframe → Color QA → 0-Warning Export) + **opt-in local memory** saved only when you confirm |

---

## What's Bundled Out of the Box

| Bundled Offline Asset | Scale | What You Get Immediately |
| :--- | :--- | :--- |
| **Caption-Free Top-Venue Figures** | **11,961** | Spanning 11,691 NeurIPS / ICML / ICLR / CVPR papers (tagged by method, teaser, motivation, experiment); pure visual judgment with zero caption clutter |
| **Open-License Vector Icons** | **5,120** | 27 categories (incl. 1,164 colorful Microsoft Fluent &amp; 294 character icons); **5,038 export as native editable vector shapes** in PPTX &amp; Figma |
| **Palettes &amp; Typography** | **360 + 24** | 360 curated palettes &amp; 24 font specimens; compare 2–3 themes directly on your real figure wireframe instead of abstract color dots |
| **Optional Style Presets** | **3** | 2 battle-tested author reference styles + 1 classic hairline journal alternative ready for 10-second try-outs |

---

## Quick Start in 60 Seconds

### 1. Shallow Clone (Zero `npm install`, Zero API Keys)

Because the full 11,961-figure offline reference atlas is bundled directly in the repo (~920 MB), use `--depth 1` for a fast download:

```sh
git clone --depth 1 https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas
```

**Requirements:** macOS, Windows, or Linux with **Node.js 22+** and any local Chrome / Chromium / Edge browser.

### 2. Ask Your AI Assistant to Draw

Open the repo in **Claude Code, Codex, Cursor, Antigravity**, or any file-capable AI agent (it automatically reads [AGENTS.md](AGENTS.md) and [skills/figure-atlas/SKILL.md](skills/figure-atlas/SKILL.md)) and send:

> Read `skills/figure-atlas/SKILL.md` first. Using my paper draft, let's build a method overview figure—start the picker so I can choose visual references first.

### 3. Follow the 3-Stage Flow

1. **Swipe 40 pure images (~2 min)** — The agent launches an isolated local picker on a free port (`layout`, `style`, `colors`, `icons` × 10). Use **`←` Keep · `→` Skip · `Z` Undo · `Space` Zoom**, then reply *"done"*.
2. **Review Keep vs. Skip attribution** — The agent generates a visual Keep-vs-Skip sheet, explains what you preferred and rejected across 4 angles, and locks onto a specific asymmetric skeleton you kept.
3. **Inspect & export 4 editable formats** — Runs **Stage 1 Wireframe → Stage 2 Full Color & Visual QA → Stage 3 Automated Overlap & Contrast Gate**, delivering **SVG, 2× PNG, native PPTX, and Figma Layers JSON**.

---

## Optional Pre-Stored Style Presets (Reference Only — Your Votes Always Win)

Want a 10-second starting point without swiping first? FigureAtlas ships **3 opt-in reference presets** in [`presets/`](presets/index.json). **Author presets are strictly optional starting references—whenever you use the picker or specify your own taste, your preferences always take priority.**

| Preset ID | Style Summary | Reference Proof |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | **Author Ref 1 · Borderless Clockwise Loop** — 2-over-1 evolution loop, zero outer strokes, bold legible ink, dense mechanisms, restrained 2+1 palette &amp; color Fluent icons | [PNG](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | **Author Ref 2 · Analytical Curve + Dual-Case Flow** — left exact math/gain column + right dual parallel lanes + unified state legend | [PNG](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | **Alternative · Classic Hairline Minimal** — pure white ground, 1px slate hairlines, single muted accent, clean monochrome line icons for Nature/Science aesthetics | [SVG](samples/architecture.svg) |

> **Instant try-out prompt:** *"List built-in style presets and use `alan-analytical-dual` as an optional starting reference to draft my method figure."*

---

## Targeted Single-Layer Revisions

Every text label, island, arrow, and vector icon is exported as a named layer—change one element without touching anything else. Try it on the bundled coastal map sample ([PPTX](samples/coast.pptx) · [SVG](samples/coast.svg) · [Scene JSON](samples/coast.json) · [Figma Plugin Guide](figma/README.md)):

> Open `samples/coast.json`, change only the upper route and its arrowhead to `#7650B2`, keep the dash pattern and every other layer untouched, and export SVG, PPTX, and Figma layers.

---

## Advanced Tools & Documentation

<details>
<summary>Expand: full test self-check, manual board.html workbench, CLI commands, and documentation index</summary>

- **Verify your environment:** `node --test tests/*.test.js` (339/339 automated tests covering picker gates, presets, precision primitives, PPTX/SVG/Figma export, and single-layer edits)
- **CLI quick reference:**
  ```sh
  node tools/studio-draw.js presets                                      # List optional style presets
  node tools/studio-draw.js start .private/my-fig --role "方法" --brief "..."
  node tools/studio-draw.js gate .private/my-fig                         # Auto-finish + Keep-vs-Skip sheet
  node tools/studio-draw.js icons "robot" --color-only                   # Search 5,038 native vector icons
  ```
- **Manual composition workbench:** Open `board.html` directly in your browser (see [Workbench Guide](docs/BOARD.md))
- **Documentation index:**
  - [Real 4-Round Walkthrough (EN)](docs/WALKTHROUGH.md) · [中文完整实录 (ZH)](docs/WALKTHROUGH_ZH.md) · [Live Interactive Showcase](https://alanyu04.github.io/FigureAtlas/showcase.html)
  - [Agent Conventions](AGENTS.md) · [Skill Specification](skills/figure-atlas/SKILL.md) · [Agent CLI Guide](docs/AGENT_GUIDE.md)
  - [Editable Gallery](docs/GALLERY.md) · [5,120 Vector Icons](docs/VECTORS.md) · [Palettes](docs/PALETTES.md) · [Custom Library Expansion](docs/PRIVATE_LIBRARY.md) · [API Reference](docs/API.md) · [Changelog](docs/CHANGELOG.md)

</details>

---

## Privacy, Academic Reference Notice & Licenses

- **Local-first privacy:** Your picker votes, confirmed preferences, and unpublished manuscript drafts stay strictly local in isolated directories and are never uploaded automatically.
- **Code & icon licenses:** Source code in this repository is released under the [MIT License](LICENSE). Bundled open-license vector icons retain their respective upstream licenses (see [`licenses/`](licenses/)).
- **Academic reference thumbnails disclaimer:** The bundled paper figure thumbnails are provided **solely for non-commercial academic research, layout retrieval, and visual style reference** (never for copying or redistributing original figure content). All copyrights remain with the original authors, conferences, and publishers. If you are a rights holder and would like any reference thumbnail removed, please open a GitHub issue and it will be removed promptly.

[MIT License](LICENSE) · [Contributing](.github/CONTRIBUTING.md) · [Third-Party Asset Licenses](licenses/) · [Docs Directory](docs/README.md)
