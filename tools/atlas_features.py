"""Local PNG measurements. No OCR, semantic edges or inferred user preferences.

Whitespace projections estimate visible panel divisions on light backgrounds.
Captions, connectors and photos can obscure seams or mimic extra panels. Palette
bins describe prominent ink, not necessarily the author's intended design tokens.
"""

from colorsys import rgb_to_hsv
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from PIL import Image


def _on_white(rgba):
    canvas = Image.new("RGB", rgba.size, "white")
    canvas.paste(rgba, mask=rgba.getchannel("A"))
    return canvas


def _dhash(rgba):
    # Preserve the old archive's resize order, alpha handling and bit direction.
    small = _on_white(rgba.resize((192, 128), Image.Resampling.BOX))
    gray = small.convert("L").resize((17, 8), Image.Resampling.LANCZOS)
    values = np.asarray(gray)
    return np.packbits(values[:, 1:] > values[:, :-1]).tobytes().hex()


def _grid(rgb):
    # src/visual.js: sixteen darkness values, then sixteen chroma values.
    pixels = np.asarray(rgb.resize((48, 48), Image.Resampling.BOX), dtype=float)
    darkness = 1 - (pixels @ [0.299, 0.587, 0.114]) / 255
    chroma = np.ptp(pixels, axis=2) / 255
    grid = np.stack((darkness, chroma)).reshape(2, 4, 12, 4, 12)
    values = grid.mean(axis=(2, 4)).clip(0, 1).round(4).ravel().tolist()
    fraction = float((pixels.min(axis=2) > 235).mean())
    return values, round(fraction, 3)


def _palette(pixels):
    ink = pixels[pixels.min(axis=2) <= 235].astype(np.int32)
    if not len(ink):
        return "", "中性", "灰度"
    vivid = ink[np.ptp(ink, axis=1) >= 23]
    colored = len(vivid) >= max(1, len(ink) * 0.005)
    if colored:
        ink = vivid
    else:
        ink = np.repeat(ink.mean(axis=1, keepdims=True).round().astype(np.int32), 3, axis=1)

    # Frequency-weighted RGB bins with the actual mean, not the bin midpoint.
    keys = (ink // 32) @ [64, 8, 1]
    counts = np.bincount(keys)
    sums = np.stack([np.bincount(keys, weights=channel) for channel in ink.T], axis=1)
    swatches, hues = [], set()
    cutoff = max(1, min(len(ink) * 0.005, counts.max() * 0.1))
    for key in np.argsort(-counts, kind="stable"):
        if counts[key] < cutoff or len(swatches) >= 6:
            break
        color = (sums[key] / counts[key]).round().astype(int)
        if any(np.linalg.norm(color - other) < 52 for other in swatches):
            continue
        swatches.append(color)
        hues.add(int((rgb_to_hsv(*color)[0] * 360 + 15) % 360 // 30))
    colors = " ".join("#%02x%02x%02x" % tuple(c) for c in swatches)
    warm = hues & {11, 0, 1, 2}
    if not colored:
        tone = "中性"
    elif len(hues) >= 4:
        tone = "多彩"
    elif warm and hues - warm:
        tone = "冷暖对照"
    else:
        tone = "暖色" if warm else "冷色"
    return colors, tone, "彩色" if colored else "灰度"


def _bands(projection):
    # Ignore short gaps within words, small labels and isolated specks.
    occupied = np.flatnonzero(projection >= 0.025)
    cuts = np.flatnonzero(np.diff(occupied) > max(2, len(projection) * 0.045)) + 1
    return [slice(part[0], part[-1] + 1) for part in np.split(occupied, cuts)
            if len(part) and part[-1] - part[0] >= len(projection) * 0.14]


def _layout(pixels):
    mask = pixels.min(axis=2) < 220
    rows = _bands(mask.mean(axis=1))
    columns = [_bands(mask[row].mean(axis=0)) for row in rows]
    shape = tuple(map(len, columns))
    if len(rows) > 1 and len(set(shape)) == 1 and shape[0] >= 2:
        aligned = all(abs(a.start - b.start) < mask.shape[1] * 0.08
                      and abs(a.stop - b.stop) < mask.shape[1] * 0.08
                      for row in columns[1:] for a, b in zip(row, columns[0]))
        if aligned:
            return "矩阵"
    return {(2,): "双栏", (3,): "三栏", (1, 1): "上下分区",
            (2, 1): "上二下一", (1, 2): "上一下二"}.get(shape, "未知")


def archive_layout(preview: Path, hint: str) -> str:
    """Discount likely caption lines on legacy previews, leaving the original intact."""
    if hint not in {"上下分区", "上二下一", "上一下二", "矩阵"}:
        return hint
    with Image.open(preview, formats=["WEBP"]) as image:
        image.thumbnail((640, 640), Image.Resampling.LANCZOS)
        pixels = np.asarray(image.convert("RGB"))
    mask = pixels.min(axis=2) < 205
    rows = _bands(mask.mean(axis=1))
    if len(rows) < 2:
        # No reproducible split at the second scale.
        return "未知"
    # Dense monochrome text has a high frequency of ink/white transitions
    # along several separated baselines. A divider or a solid panel does not.
    band = rows[-1]
    ink = mask[band]
    coloured = np.ptp(pixels[band], axis=2) > 45
    # References and hyperlinks can add a little colour to a caption.
    if (ink & coloured).sum() > 0.12 * ink.sum():
        return hint
    edges = np.count_nonzero(np.diff(ink, axis=1), axis=1)
    dense = edges > max(28, ink.shape[1] * 0.12)
    lines = np.count_nonzero(dense & ~np.r_[False, dense[:-1]])
    if lines < 2 or dense.mean() < 0.24:
        return hint
    if band.start < mask.shape[0] * 0.45:
        return "未知"
    return _layout(pixels[:band.start])


def extract(path: Path, preview: Path) -> dict:
    """Return JSON-ready measurements and atomically replace a WebP preview."""
    path, preview = Path(path), Path(preview)
    if path.resolve() == preview.resolve():
        raise ValueError("Preview must not overwrite the source")
    with Image.open(path, formats=["PNG"]) as source:
        width, height = source.size
        if width * height > 40_000_000:
            raise ValueError("PNG exceeds 40 megapixels")
        rgba = source.convert("RGBA")
    signature = _dhash(rgba)
    rgb = _on_white(rgba)
    del rgba
    visual, whitespace = _grid(rgb)
    sample = rgb.copy() if max(rgb.size) <= 384 else rgb.resize(
        tuple(max(1, round(n * 384 / max(rgb.size))) for n in rgb.size), Image.Resampling.BOX
    )
    pixels = np.asarray(sample)
    colors, tone, kind = _palette(pixels)
    layout = _layout(pixels)
    rgb.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
    preview.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=preview.parent, delete=False) as out:
        temporary = Path(out.name)
        try:
            rgb.save(out, format="WEBP", quality=87, method=3)
            out.close()
            temporary.replace(preview)
        finally:
            temporary.unlink(missing_ok=True)
    return dict(visual=visual, colors=colors, tone=tone, whitespace=whitespace,
                width=width, height=height, dhash=signature, layoutHint=layout,
                paletteKind=kind)
