# From AI-Slop First Draft to Editable Top-Venue Figure: A Real 4-Round Walkthrough

**English Walkthrough** · [中文完整实录](WALKTHROUGH_ZH.md) · [Interactive Before/After Page (Slider + Stepper)](https://alanyu04.github.io/FigureAtlas/#evolution) · Download real editable outputs: [SVG](../media/showcase/figureatlas-method.svg) · [Native PPTX](../media/showcase/figureatlas-method.pptx) · [Figma Layers JSON](../media/showcase/figureatlas-method.scene.json)

![FigureAtlas Real 4-Round Evolution: v1 AI Default -> v3 Skeleton Shift -> v4.1 Publication Grade](../media/showcase/evolution-banner.png)

> **Why publish an unvarnished iteration log?**
> Most AI diagramming repos drop a single cherry-picked hero figure in the README and hide the messy path that produced it.
> This log documents a real, start-to-finish session where the author and an AI agent used **FigureAtlas to draw FigureAtlas's own method overview figure**—keeping every awkward intermediate render, every blunt critique, and the lessons learned along the way.
>
> **A note on aesthetic taste:** The final v4.1 style and the 6 reference guidelines below reflect **one author's personal taste** (borderless islands, bold ink, warm restrained palette, color vector characters) offered strictly as an **optional starter baseline**. When you use FigureAtlas, **your own Keep/Skip picker votes and explicit instructions always win**—whether you prefer crisp hairline strokes, monochrome Nature/Science schematics, or any other visual style.

---

## 5-Iteration Progression at a Glance

| Stage | Core Shift | Author Critique (Polished) | Root Failure Exposed | Permanent Rule Baked Into FigureAtlas |
| :--- | :--- | :--- | :--- | :--- |
| **Act 0 · Pure-Image Picker** | Swiped 65 caption-free figures (29 kept / 36 skipped) | *"Hide captions so I judge visuals only, and don't make me pick abstract color dots."* | Reading only *kept* picks misses half the signal—*why* 36 figures were rejected matters just as much. | **Mandatory Keep vs. Skip 4-angle visual attribution** + compact 4×10 default deck (40 cards, zero fatigue). |
| **v1 · AI Default Draft** | Rigid 4-column box-in-box + tiny grey text + multi-theme sheet | *"These colors look muddy. Stop drawing rigid equal columns, drop every border, tiny grey fonts are the worst—did you ignore every layout I picked?"* | Even after seeing reference picks, agents reflexively fall back to 1-2-3-4 nested boxes and thin grey sublabels. | **Must explicitly name and adopt a kept asymmetric layout skeleton** + borderless, bold-by-default primitives. |
| **v2 · Midway Attempt** | Shifted to top-flow + bottom zoom-in | Structure loosened up, but borders, grey subtext, and thin wireframe icons lingered. | Surface tweaks without abandoning box-drawing habits; legend line even clipped text. | Enforced **Stage 1 Wireframe → Stage 2 Color & QA → Stage 3 Zero-Issue Hard Gate**. |
| **v3 · Skeleton Breakthrough** | Adopted kept 2-over-1 clockwise loop + zero borders + color Fluent SVGs | *"Much closer—feels right, but too little text, too little information, too empty."* | Over-correction: stripping borders and grey fluff hollowed out academic substance, leaving blank placeholder mini-boxes. | **High Academic Density Rule**: zero blank placeholder shapes; every mini-diagram carries concrete mechanisms & metrics. |
| **v4 · Dense Academic Draft** | Filled every mini-diagram, metric readout, and stage card | *"Info density works now, but the colors look a bit too loud/busy—dial them back slightly, not too much."* | Adding structured chips tempted the agent into 6 rainbow candy colors competing across 3 tinted zones. | **Color Restraint Rule**: 70%+ calm neutral white/slate, locked to 2 primary hues + at most 1 supporting semantic accent. |
| **v4.1 · Final Deliverable** | Kept warm 3-zone balance & 9 native color SVGs; unified chips to crisp slate | *"Spot on—lively without being loud."* | **0 overlaps, 0 contrast warnings**, lossless export to SVG, 2× PNG, native PPTX & Figma layers. | All 6 rules committed to default primitives, CLI gates & agent skills (**338/338 tests passing**). |

---

## Act 0: Swipe First, Draw Second — Extracting Real Taste From Keep vs. Skip

Before a single coordinate is written, FigureAtlas enforces a hard gate: **the author swipes pure-image references first so the agent never guesses aesthetic taste blindly.**

In this session, the author reviewed **65 caption-free references** (`← Keep`, `→ Skip`, `Z Undo`, `Space Zoom`), keeping **29** and skipping **36**. Comparing what was *kept* directly against what was *skipped* revealed four concrete preferences that prose prompts almost always miss:

1. **Composition Skeleton**: Rejected figures were overwhelmingly rigid 4-column grids, nested tables, and crowded screenshots; kept figures favored **asymmetric hierarchy, clear directional loops, and floating color islands** (notably a 2-over-1 clockwise evolution loop).
2. **Information Density (Measured, Not Guessed)**: Kept figures averaged **46% whitespace** vs. **55%** on skipped figures—quantitatively proving the author prefers **dense, informative top-venue method figures**, not airy marketing posters.
3. **Visual Elements**: Favored crisp vector schematics paired with expressive color vector icons over raw screenshots or sterile monochrome wireframes.
4. **Palette Restraint**: Favored clean white/neutral surfaces with high-contrast ink and soft regional tints over neon highlights or muddy four-color pastel washes.

```text
  AI Reflex Default (Skipped)                 Kept Skeleton Anchor (Explicitly Adopted)
 ┌────┐   ┌────┐   ┌────┐   ┌────┐          ╭──────────────╮   ╭──────────────────╮
 │ 1  │ → │ 2  │ → │ 3  │ → │ 4  │          │ A) Picker &  │ ➔ │ B) Craft & Multi-│
 │Box │   │Box │   │Box │   │Box │          │   Taste Gate │   │   Angle Critics  │
 └────┘   └────┘   └────┘   └────┘          ╰──────────────╯   ╰──────────────────╯
  Equal columns, nested strokes, flat              ▲                     │
                                                   │                     ▼
                                            ╭─────────────────────────────────────╮
                                            │ C) Confirmed Memory & 3-Stage Loop  │
                                            ╰─────────────────────────────────────╯
```

---

## Act 1 (v1): The Classic AI-Slop First Draft

Despite having just seen 65 votes, the agent's first draft immediately triggered the #1 failure mode of AI scientific drawing: **ignoring the chosen layout skeleton and snapping back to four symmetrical, heavily bordered columns.**

![v1 AI Default Draft: rigid 4-column nested boxes, harsh strokes, tiny grey sublabels, muted pastels](../media/showcase/v1-ai-default.png)

> **Author critique:**
> *"These colors look muddy. Don't make it so rigid and symmetrical—equal boxes look ugly. Remove every single border and rely purely on internal fill color. Either make all text bold and legible or remove it; tiny light grey text is the ugliest thing here. Did you even look at the architectures I selected?"*

**Why v1 failed:**
- **Skeleton amnesia**: Without an explicit rule forcing the agent to name and map a kept layout pick before coding, LLM priors default straight to 1-2-3-4 columns.
- **Border nesting**: Columns had strokes, cards inside had strokes, pills inside cards had strokes—visual clutter without hierarchy.
- **Tiny grey filler**: Thin light-grey subtitles looked messy at full size and become unreadable at two-column conference width.

---

## Act 1.5 (v2): The Awkward Midway Draft

Round 2 broke away from the 4-column grid into a top pipeline + bottom zoom-in callout and switched typography to `Avenir Next`, yet **kept the underlying box-and-stroke mindset intact**.

<details>
<summary>Expand v2 midway draft (preserved honestly as part of the real process)</summary>

![v2 Midway Draft: asymmetric layout, but still bordered boxes, grey small labels, monochrome wireframe icons](../media/showcase/v2-asymmetric-draft.png)

- **Progress**: Abandoned rigid 4-column symmetry and introduced sweeping curved arrows.
- **Still broken**: Heavy strokes remained everywhere, icons were sterile monochrome outlines, and a dashed arrow even clipped the `Critic refine` label—proving prompt advice alone isn't enough; defaults and automated lint gates must enforce the craft.

</details>

---

## Act 2 (v3): Skeleton Breakthrough — Borderless 2-over-1 Loop + Color Native Vector Characters

Round 3 rebuilt the figure from the ground up:
1. **Explicitly anchored to the kept layout skeleton**: An asymmetric **2-over-1 clockwise evolution loop** (Island A: Picker & Taste Gate → Island B: Precision Craft & 4 Critics → Island C: Style Memory & Progressive Delivery → loop back to A).
2. **Zero borders anywhere**: Every island, card, speech bubble, and badge uses pure internal color fills + whisper-soft offset shadows (`stroke: none`).
3. **100% bold high-contrast typography**: Eliminated every tiny thin grey subtitle.
4. **9 native open-license color vector icons**: Pulled directly from FigureAtlas's built-in library (5 expressive character icons—teacher, robot, artist, detective, judge—plus drafting tools & database), all exporting as clean editable vector layers.

![v3 Skeleton Breakthrough: borderless 2-over-1 loop, bold typography, vibrant color vector characters](../media/showcase/v3-borderless-loop.png)

> **Author critique (catching the over-correction):**
> *"This already feels pretty good, but it's still not quite there—**too little text, too little information, too empty.**"*

Looking at v3 honestly, the flaw jumps out: **stripping borders and grey filler overshot into an empty marketing poster.** The miniature artboard in Panel B and all three stage thumbnails in Panel C were completely blank colored rectangles, surrounded by wide empty pockets—clean, yes, but lacking the concrete technical substance a NeurIPS/ICML reviewer expects.

---

## Act 3 (v4): Packing Real Top-Venue Information Density — And Hitting the "Rainbow Candy" Trap

Round 4 kept v3's clean borderless shell and bold typography while filling every empty placeholder with real, scannable mechanisms:
- **Island A**: Added the 4-axis compact deck breakdown (`Layout 10 / Style 10 / Color 10 / Icons 10`), extracted skeleton & visual rules, and a bottom corpus bar (`11,961 Caption-Free · 5,120 Open SVGs · 360 Curated Palettes`).
- **Island B**: Turned the blank mini-canvas into a labeled **Structured Scene Graph**, upgraded the scorecard, and expanded each critic from a 2-word slogan into a concrete 2-line verdict + bottom check pill.
- **Island C**: Labeled every stage thumbnail (`Wireframe → Theme & Icons → Critic Polish → 4 Native Exports`), structured the Local Style Memory rules, and added a crisp bottom synthesis line.

![v4 Dense Draft: zero blank boxes and strong academic density, but too many competing rainbow chip colors](../media/showcase/v4-dense-draft.png)

> **Author critique (final visual calibration):**
> *"The colors got a bit too loud and busy—**dial back the colors slightly, but don't strip too much away.**"*

Bullseye. While filling in structured chips, six saturated hues (blue, teal, orange, purple, bright green, coral) crept onto small tags across three already-tinted islands, turning a clean diagram into a candy rainbow.

---

## Act 4 (v4.1 Final): Lively Yet Restrained + 0-Warning Export to 4 Editable Formats

The final refinement was surgical—**quiet the rainbow noise while keeping all warmth and character**:
- **Calm 3-zone balance**: Kept soft sky-blue (A) and warm cream (B), and cooled Island C from bright mint to **calm cool mist-slate**—matching the timeless visual balance of the author's kept reference.
- **Unified neutral chips**: Dropped purple and bright candy greens; unified secondary pills (axis tags, memory items, and the 4 export rows) onto **crisp neutral light slate** with sleek 5px color accent bars so attention stays on the mechanisms and vibrant vector characters.
- **Pure white critic bubbles in Island B**: Replaced 4 competing pastel bubbles with crisp white speech bubbles so the 4 color cartoon critics read clearly at a glance.
- **Hard-gate verified**: Passed Stage 1 monochrome wireframe → Stage 2 visual QA → Stage 3 automated review with **0 overlaps, 0 clipping, 0 contrast issues**, exporting cleanly to **SVG, 2× PNG, native editable PPTX, and Figma Layers JSON**.

![v4.1 Final Publication-Grade Figure: dense labeled mechanisms, zero borders, bold legible ink, cohesive 2+1 palette](../media/showcase/v4_1-final.png)

<details>
<summary>Expand the Stage 1 monochrome wireframe for v4.1 (lock geometry before adding color)</summary>

![v4.1 Stage 1 Monochrome Wireframe: asymmetric skeleton locked with zero overlap before styling](../media/showcase/v4_1-wireframe.png)

</details>

---

## Appendix 1: Curated Author Reference Baseline (Optional Starter — Your Taste Always Wins)

These 6 guidelines come directly from this walkthrough and serve as an **optional anti-AI-slop starting baseline** when no specific style is requested. **Whenever your picker votes or instructions point elsewhere (e.g. hairline borders, classic monochrome, serif journal styles), FigureAtlas always follows your taste first:**

| # | Rule | Failure Mode Eliminated |
| :--- | :--- | :--- |
| **1** | **Never default to symmetrical 1-2-3-4 equal columns** | Forces naming and replicating an asymmetric kept layout skeleton before writing geometry. |
| **2** | **Borderless by default; separate hierarchy with pure fill + whisper shadow** | Eliminates triple-nested strokes around zones, cards, and pills. |
| **3** | **Bold, high-contrast typography throughout; zero tiny thin grey text** | Eliminates illegible conference-scale footnotes and sterile default fonts. |
| **4** | **High academic density paired with palette restraint** | Bans both empty placeholder boxes *and* rainbow candy chips (70%+ neutral white/slate, max 2 primary hues + 1 supporting accent). |
| **5** | **Sculpted directional arrows** | Thick block arrows across islands + sweeping curved/S-curve barbed arrows internally; bans thin stick lines. |
| **6** | **Native open-license color vector icons** | Leverages 5,000+ editable SVGs (including 294 color character icons) that export losslessly to PPTX & Figma. |

---

## Appendix 2: High-Leverage Feedback Cheat Sheet for Authors

How you critique an AI draft determines whether you converge in 3 rounds or spin for 20:

| Low-Signal Feedback (Agent Guesses) | High-Leverage Feedback (Agent Fixes Immediately) |
| :--- | :--- |
| *"Make it look more professional."* | *"Drop the 4 equal columns—use the 2-over-1 clockwise loop from the layout reference I kept."* |
| *"It feels too AI-generated."* | *"Remove every outer stroke on islands, cards, and bubbles; use internal fill colors only."* |
| *"The text feels messy."* | *"Eliminate all small light-grey subtitles; keep every label bold and ≥ 15pt."* |
| *"Clean, but looks like a marketing slide."* | *"Too sparse—replace every blank colored mini-box with real module names, arrows, and concrete counts."* |
| *"The palette feels off."* | *"Dial back the rainbow chip colors slightly—keep the warm zone tints and color icons, unify small tags to neutral slate."* |

---

👉 **Want to morph between versions in place?** Open [showcase.html](https://alanyu04.github.io/FigureAtlas/#evolution) for an interactive **v1 → v2 → v3 → v4 → v4.1** proof sheet with keyboard stepping (`←` / `→`) and a drag-to-compare split curtain slider.
