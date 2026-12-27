<div align="center">

<img src="media/motivation.png" alt="FigureAtlas — Editable Layered Scientific Figures" width="100%"/>

# FigureAtlas

<p><strong>Draw editable scientific figures inside your AI chat: swipe pure images for 2 minutes to lock your taste, then export layered SVG, PowerPoint, and Figma files.</strong></p>

<p>
  <a href="https://alanyu04.github.io/FigureAtlas/"><img src="https://img.shields.io/badge/Website-Official_Site_%26_Film-1E5BB8?style=for-the-badge" alt="Website"/></a>
  <a href="https://huggingface.co/datasets/Xiaoguanbx/FigureAtlas-Assets"><img src="https://img.shields.io/badge/Hugging_Face-11.9k_Reference_Atlas-C85E18?style=for-the-badge" alt="Hugging Face Dataset"/></a>
  <a href="docs/WALKTHROUGH.md"><img src="https://img.shields.io/badge/Walkthrough-4--Round_Log-33465B?style=for-the-badge" alt="Walkthrough"/></a>
  <a href="README.md"><img src="https://img.shields.io/badge/语言-简体中文-156A5D?style=for-the-badge" alt="简体中文"/></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-485B70?style=for-the-badge" alt="MIT"/></a>
</p>

</div>

Describing visual taste to an AI in plain text rarely works, and image generators output flat bitmaps you cannot edit. FigureAtlas splits the job in two: first you swipe pure-image references in a local browser so the agent learns from both what you keep and what you skip; then it writes structured, named vector layers and exports **SVG, 2× PNG, native PPTX, and Figma JSON** together.

The GitHub repo stays lightweight—bundling all code, **5,120 open-license vector icons** (5,038 export natively as editable shapes), **360 palettes**, and **24 font specimens**. The full **11,961 caption-free paper reference atlas (~908 MB)** is hosted separately on [Hugging Face Datasets](https://huggingface.co/datasets/Xiaoguanbx/FigureAtlas-Assets) and installs in one command (with `--mirror` for fast China downloads). Runs locally on **Node.js 22+** with Chrome, Chromium, or Edge—no API keys and no `npm install`.

---

## Real Outputs (Download & Edit Directly)

Both figures below were built with this workflow, passed overlap and contrast checks with zero warnings, and include their original editable files:

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="media/showcase/v4_1-final.png"><img src="media/showcase/v4_1-final.png" alt="FigureAtlas Method Overview"/></a>
      <p align="center">
        <strong>FigureAtlas Method Overview</strong><br/>
        <sub>2-over-1 clockwise loop · 9 native color vector icons</sub><br/>
        <a href="media/showcase/figureatlas-method.pptx">PPTX</a> ·
        <a href="media/showcase/figureatlas-method.svg">SVG</a> ·
        <a href="media/showcase/figureatlas-method.scene.json">Figma JSON</a>
      </p>
    </td>
    <td width="50%" valign="top">
      <a href="media/showcase/icml-specdec-final.png"><img src="media/showcase/icml-specdec-final.png" alt="Speculative Decoding ICML 2023 Redraw"/></a>
      <p align="center">
        <strong>Speculative Decoding (ICML 2023 Redraw)</strong><br/>
        <sub>Built in one pass after 40 swipes · exact paper curve &amp; formulas</sub><br/>
        <a href="media/showcase/icml-specdec.pptx">PPTX</a> ·
        <a href="media/showcase/icml-specdec.svg">SVG</a> ·
        <a href="media/showcase/icml-specdec.scene.json">Figma JSON</a>
      </p>
    </td>
  </tr>
</table>

The full conversation and intermediate drafts from first attempt to final delivery are public too:

![FigureAtlas 4-Round Evolution](media/showcase/evolution-banner.png)

<p align="center">
  <a href="https://alanyu04.github.io/FigureAtlas/"><strong>Open Official Website (Promo Film &amp; Interactive Compare)</strong></a> &nbsp;·&nbsp;
  <a href="docs/WALKTHROUGH.md">English Walkthrough</a> &nbsp;·&nbsp;
  <a href="docs/WALKTHROUGH_ZH.md">中文改图实录</a>
</p>

---

## How to Use

### 1. Clone & Download the Reference Atlas

```sh
git clone https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas

# Download the 11,961-figure caption-free reference atlas from Hugging Face (~908 MB, SHA-256 verified)
node tools/figureatlas.js download-atlas

# Mainland China mirror (fast via hf-mirror.com)
node tools/figureatlas.js download-atlas --mirror
```

You can also try the built-in examples first before downloading the full atlas. Works on macOS, Windows, and Linux with Node.js 22+ and Chrome / Chromium / Edge.

### 2. Start in Your AI Chat

Open the repo in Claude Code, Codex, Cursor, or any file-capable agent and send:

> Read `skills/figure-atlas/SKILL.md` first. Using my paper draft, build a method figure—start the local picker so I can pick references first.

The workflow runs in three steps:

1. **Swipe 40 pure images.** The agent opens an isolated local picker (10 cards each for layout, style, colors, and icons; captions hidden). Use **`←` Keep, `→` Skip, `Z` Undo, `Space` Zoom**, then reply *"done"*.
2. **Compare Keep vs. Skip and lock the skeleton.** The agent inspects both what you kept and what you rejected, summarizes the visual differences, and explicitly picks a kept layout skeleton before coding.
3. **Draw in three stages.** Wireframe first to check structure, then full color and icons with visual inspection, then an automated overlap/contrast check exporting SVG, 2× PNG, native PPTX, and Figma layers. Preferences are saved locally only when you explicitly confirm a finished figure.

---

## Optional Pre-Stored Style Presets

If you want to try drawing right away without swiping, [`presets/`](presets/index.json) includes 3 opt-in starting styles. **They are strictly optional references**—whenever you swipe or give your own instructions, your taste always takes precedence.

| Preset ID | Summary | Preview & Source |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | Author reference: 2-over-1 clockwise loop, borderless islands, bold ink, color vector characters | [PNG](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | Author reference: left math/gain curve column + right dual case lanes + bottom legend | [PNG](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | Alternative: pure white canvas, 1px slate hairlines, single accent, line icons | [SVG](media/navigation.svg) |

To try one directly, tell your agent: *"List the built-in presets and use `alan-analytical-dual` as an optional starting reference for this figure."*

---

## Edit One Layer Without Redrawing

Every label, shape, arrow, and icon is a named layer. Try a single-layer edit on the bundled coastal map ([PPTX](samples/coast.pptx) · [SVG](samples/coast.svg) · [Scene JSON](samples/coast.json) · [Figma Guide](figma/README.md)):

> Open `samples/coast.json`, change only the upper route and its arrowhead to `#7650B2`, leave the dash pattern and every other layer unchanged, and export SVG, PPTX, and Figma files.

---

## Architecture, CLI & Documentation

<details>
<summary>Expand: 3-layer architecture, unified CLI, tests, and docs</summary>

- **3-layer core**: `src/picker/` (compact picker, deterministic harness `workflow.js`, 6 anti-AI SVG rules `rules.js`) · `src/craft/` (`precision.js` vector DSL, `scene.js`, 5,120 open icons `vectors.js`) · `src/export/` (native SVG/PPTX, surgical layer edit, automated review)
- **Run tests:** `node --test tests/*.test.js` (214 core & harness tests)
- **Unified CLI (state-machine enforced):**
  ```sh
  node tools/figureatlas.js download-atlas
  node tools/figureatlas.js presets
  node tools/figureatlas.js start .private/my-fig --role "方法" --brief "..."
  node tools/figureatlas.js gate .private/my-fig
  node tools/figureatlas.js status .private/my-fig
  node tools/figureatlas.js rules check path/to/final.svg --kinds all
  node tools/figureatlas.js icons "robot" --color-only
  ```
- **Docs:**
  - [English Walkthrough](docs/WALKTHROUGH.md) · [中文改图实录](docs/WALKTHROUGH_ZH.md) · [Docs Index](docs/README.md)
  - [Agent Conventions](AGENTS.md) · [Skill Spec](skills/figure-atlas/SKILL.md) · [CLI & Server Guide](docs/AGENT_GUIDE.md)
  - [Figma Importer](figma/README.md) · [Optional Style Presets](presets/index.json) · [Custom Libraries](docs/PRIVATE_LIBRARY.md) · [Open-Source Licenses](licenses/)

</details>

---

## Privacy, Reference Notice & Licenses

- **Privacy:** Picker votes, saved preferences, and unpublished manuscripts stay local and are never uploaded automatically.
- **Licenses:** Source code is under the [MIT License](LICENSE). Bundled open-license vector icons keep their upstream licenses in [`licenses/`](licenses/).
- **Academic reference thumbnails:** Bundled paper figure thumbnails are included solely for non-commercial academic research, layout retrieval, and visual style reference. Original copyrights remain with the respective authors, venues, and publishers. Rights holders can open a GitHub issue for prompt removal.
