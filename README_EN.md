<div align="center">

# FigureAtlas

Draw editable scientific figures inside your AI coding chat: swipe pure images for 2 minutes to pin down your taste, then export layered SVG, PowerPoint, and Figma files.

[简体中文](README.md) · **English** · [Interactive Compare](https://alanyu04.github.io/FigureAtlas/showcase.html) · [4-Round Walkthrough](docs/WALKTHROUGH.md) · [Style Presets](presets/index.json) · [Agent Entry](AGENTS.md)

</div>

<br/>

![FigureAtlas — Planner, Drawing Agent, and Review collaborating around one editable layered figure](media/motivation.png)

Describing visual taste to an AI in plain text rarely works, and image generators output flat bitmaps you cannot edit. FigureAtlas splits the job in two: first you swipe pure-image references in a local browser so the agent learns from both what you keep and what you skip; then it writes structured, named vector layers and exports **SVG, 2× PNG, native PPTX, and Figma JSON** together.

The repository already bundles **11,961 caption-free paper figures**, **5,120 open-license vector icons** (5,038 export natively as editable vector shapes), **360 palettes**, and **24 font specimens**. It runs locally on **Node.js 22+** with Chrome, Chromium, or Edge—no API keys and no `npm install`.

---

## Real Outputs (Download & Edit Directly)

Both figures below were produced with this workflow, passed overlap and contrast checks with zero warnings, and include their original editable files:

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

We also kept the unvarnished conversation and intermediate drafts from first attempt to final delivery:

![FigureAtlas 4-Round Evolution](media/showcase/evolution-banner.png)

<p align="center">
  <a href="docs/WALKTHROUGH.md">English Walkthrough</a> ·
  <a href="docs/WALKTHROUGH_ZH.md">中文改图实录</a> ·
  <a href="https://alanyu04.github.io/FigureAtlas/showcase.html">Interactive Split-Slider Compare (v1 vs v4.1)</a>
</p>

---

## How to Use

### 1. Clone the Repo

Because the 11,961 offline reference thumbnails are bundled (~920 MB), use a shallow clone:

```sh
git clone --depth 1 https://github.com/AlanYu04/FigureAtlas.git
cd FigureAtlas
```

Works on macOS, Windows, and Linux with Node.js 22+ and Chrome / Chromium / Edge.

### 2. Start in Your AI Chat

Open the repo in Claude Code, Codex, Cursor, or any file-capable agent and send:

> Read `skills/figure-atlas/SKILL.md` first. Using my paper draft, build a method figure—start the local picker so I can pick references first.

The workflow runs in three steps:

1. **Swipe 40 pure images.** The agent starts an isolated local picker (10 cards each for layout, style, colors, and icons; captions hidden). Use **`←` Keep, `→` Skip, `Z` Undo, `Space` Zoom**, then reply *"done"*.
2. **Compare Keep vs. Skip and lock the skeleton.** The agent inspects both what you kept and what you rejected, summarizes the visual differences, and explicitly picks a kept layout skeleton before coding.
3. **Draw in three stages.** Wireframe first to check structure, then full color and icons with visual inspection, then an automated overlap/contrast check exporting SVG, 2× PNG, native PPTX, and Figma layers. Preferences are saved locally only when you explicitly confirm a finished figure.

---

## Optional Pre-Stored Style Presets

If you want to try drawing right away without swiping, [`presets/`](presets/index.json) includes 3 opt-in starting styles. **They are strictly optional references**—whenever you swipe or give your own instructions, your taste always takes precedence.

| Preset ID | Summary | Preview & Source |
| :--- | :--- | :--- |
| `alan-clockwise-loop` | Author reference: 2-over-1 clockwise loop, borderless islands, bold ink, color vector characters | [PNG](media/showcase/v4_1-final.png) · [PPTX](media/showcase/figureatlas-method.pptx) |
| `alan-analytical-dual` | Author reference: left math/gain curve column + right dual case lanes + bottom legend | [PNG](media/showcase/icml-specdec-final.png) · [PPTX](media/showcase/icml-specdec.pptx) |
| `classic-journal-clean` | Alternative: pure white canvas, 1px slate hairlines, single accent, line icons | [SVG](samples/architecture.svg) |

To try one directly, tell your agent: *"List the built-in presets and use `alan-analytical-dual` as an optional starting reference for this figure."*

---

## Edit One Layer Without Redrawing

Every label, shape, arrow, and icon is a named layer. Try a single-layer edit on the bundled coastal map ([PPTX](samples/coast.pptx) · [SVG](samples/coast.svg) · [Scene JSON](samples/coast.json) · [Figma Guide](figma/README.md)):

> Open `samples/coast.json`, change only the upper route and its arrowhead to `#7650B2`, leave the dash pattern and every other layer unchanged, and export SVG, PPTX, and Figma files.

---

## Tools & Documentation

<details>
<summary>Expand: test suite, manual board.html workbench, CLI commands, and docs</summary>

- **Run tests:** `node --test tests/*.test.js` (339 tests)
- **CLI shortcuts:**
  ```sh
  node tools/studio-draw.js presets                                      # List optional style presets
  node tools/studio-draw.js start .private/my-fig --role "方法" --brief "..."
  node tools/studio-draw.js gate .private/my-fig                         # Close session & build Keep-vs-Skip sheet
  node tools/studio-draw.js icons "robot" --color-only                   # Search built-in color vector icons
  ```
- **Manual workbench:** Open `board.html` in your browser (see [Workbench Guide](docs/BOARD.md))
- **Docs:**
  - [English Walkthrough](docs/WALKTHROUGH.md) · [中文改图实录](docs/WALKTHROUGH_ZH.md) · [Interactive Compare](https://alanyu04.github.io/FigureAtlas/showcase.html)
  - [Agent Conventions](AGENTS.md) · [Skill Spec](skills/figure-atlas/SKILL.md) · [CLI & Server Guide](docs/AGENT_GUIDE.md)
  - [Editable Gallery](docs/GALLERY.md) · [5,120 Vector Icons](docs/VECTORS.md) · [Palettes](docs/PALETTES.md) · [Custom Libraries](docs/PRIVATE_LIBRARY.md) · [API](docs/API.md) · [Changelog](docs/CHANGELOG.md)

</details>

---

## Privacy, Reference Notice & Licenses

- **Privacy:** Picker votes, saved preferences, and unpublished manuscripts stay local and are never uploaded automatically.
- **Licenses:** Source code is under the [MIT License](LICENSE). Bundled open-license vector icons keep their upstream licenses in [`licenses/`](licenses/).
- **Academic reference thumbnails:** Bundled paper figure thumbnails are included solely for non-commercial academic research, layout retrieval, and visual style reference. Original copyrights remain with the respective authors, venues, and publishers. Rights holders can open a GitHub issue for prompt removal.

[MIT License](LICENSE) · [Contributing](.github/CONTRIBUTING.md) · [Asset Licenses](licenses/) · [All Docs](docs/README.md)
