"""Cluster local reference swatches into source-linked, contrast-checked palette suggestions."""
import argparse
from collections import Counter
from colorsys import rgb_to_hsv
import hashlib
from itertools import combinations, product
import json
from pathlib import Path
import re
from tempfile import NamedTemporaryFile

import numpy as np

ROLES = ("实验", "方法", "宣传首图", "动机")
MIN_PAIR = 0.10
MIN_SPREAD = 0.035
LUMA = np.array([0.2126, 0.7152, 0.0722])
# Unique directions up to sign. Sorted projections retain multiple color modes
# without imposing a correspondence between swatches of different figures.
DIRECTIONS = np.array([v for v in product((-1, 0, 1), repeat=3) if v > (0, 0, 0)], dtype=float)
DIRECTIONS /= np.linalg.norm(DIRECTIONS, axis=1, keepdims=True)


def linear(rgb):
    c = np.asarray(rgb, dtype=float) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def oklab(rgb):
    lms = linear(rgb) @ np.array([
        [.4122214708, .5363325363, .0514459929],
        [.2119034982, .6806995451, .1073969566],
        [.0883024619, .2817188376, .6299787005],
    ]).T
    return np.cbrt(lms) @ np.array([
        [.2104542553, .7936177850, -.0040720468],
        [1.9779984951, -2.4285922050, .4505937099],
        [.0259040371, .7827717662, -.8086757660],
    ]).T


def contrast(rgb, background):
    a, b = linear(rgb) @ LUMA + .05, linear(background) @ LUMA + .05
    return np.maximum(a, b) / np.minimum(a, b)


def features(rgb, sizes=None):
    """Quantile approximation to the sliced 2-Wasserstein metric, order independent."""
    projected = oklab(rgb) @ DIRECTIONS.T
    if sizes is not None:
        projected[np.arange(rgb.shape[1]) >= sizes[:, None]] = np.inf
    projected.sort(axis=1)
    if sizes is not None:
        q = (sizes[:, None] - 1) * np.linspace(0, 1, 8)
        rows = np.arange(len(rgb))[:, None]
        lo, hi = np.floor(q).astype(int), np.ceil(q).astype(int)
        projected = projected[rows, lo] + (q - lo)[..., None] * (
            projected[rows, hi] - projected[rows, lo])
    flat = projected.reshape(len(rgb), -1)
    return flat * np.sqrt(3 / flat.shape[1])


def parse(records):
    if not isinstance(records, list) or not records:
        raise ValueError("Expected a non-empty JSON array")
    data = {}
    for row in records:
        key = row.get("id") if isinstance(row, dict) else None
        if (not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-][\w.-]{0,99}", key, re.ASCII)
                or ".." in key or key in ("__proto__", "prototype", "constructor") or key in data):
            raise ValueError("Invalid or duplicate image ID")
        swatches = row.get("colors")
        if isinstance(swatches, str):
            swatches = swatches.split()
        if (not isinstance(swatches, list) or not 1 <= len(swatches) <= 8
                or not all(isinstance(c, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", c) for c in swatches)):
            raise ValueError(f"Expected 1–8 hex colors for {key}")
        data[key] = sorted({c.lower() for c in swatches})
        if not isinstance(row.get("role", ""), str):
            raise ValueError(f"Invalid role for {key}")
    ids = sorted(data)
    sizes = np.array([len(data[k]) for k in ids])
    rgb = np.zeros((len(ids), max(4, int(sizes.max())), 3), dtype=np.uint8)
    for i, key in enumerate(ids):
        rgb[i, :sizes[i]] = [list(bytes.fromhex(c[1:])) for c in data[key]]
    return ids, rgb, sizes


def prepare(rgb, sizes, stretch=False):
    # Keep the source fills. Derive separate inks for strokes on light paper.
    valid = np.arange(rgb.shape[1]) < sizes[:, None]
    lum = linear(rgb) @ LUMA
    rows = np.arange(len(rgb))
    light = rgb[rows, np.where(valid, lum, -1).argmax(axis=1)]
    dark = rgb[rows, np.where(valid, lum, 2).argmin(axis=1)]
    background = np.rint(255 * .96 + light * .04).astype(int)
    text = np.rint(np.array([18, 20, 22]) + dark * .21).astype(int)
    target = (linear(background) @ LUMA + .05) / 3.06 - .05
    limit = target[:, None]
    if stretch:
        # Very light series can collapse to one luminance after contrast correction.
        order = np.argsort(np.where(valid, lum, 2), axis=1, kind="stable")
        rank = np.argsort(order, axis=1, kind="stable")
        limit = limit * (.1 + .9 * rank / np.maximum(sizes[:, None] - 1, 1))
    gain = np.minimum(1, limit / np.maximum(lum, 1e-8))
    ink = linear(rgb) * gain[..., None]
    srgb = np.where(ink <= .0031308, 12.92 * ink, 1.055 * ink ** (1 / 2.4) - .055)
    ink = np.rint(srgb * 255).astype(int)

    # For each figure maximize the closest separation among four real swatches.
    lab = oklab(ink)
    pair = np.linalg.norm(lab[:, :, None] - lab[:, None, :], axis=-1)
    original = oklab(rgb)
    pair[np.linalg.norm(original[:, :, None] - original[:, None, :], axis=-1) < .05] = -1.
    best = np.full(len(rgb), -1.)
    selected = np.zeros((len(rgb), 4), dtype=int)
    for subset in combinations(range(rgb.shape[1]), 4):
        gap = np.minimum.reduce([pair[:, a, b] for a, b in combinations(subset, 2)])
        better = (sizes > subset[-1]) & (gap > best)
        selected[better] = subset
        best[better] = gap[better]
    # Start with the most chromatic ink, then maximize contrast to that accent.
    chroma = np.linalg.norm(lab[rows[:, None], selected, 1:], axis=-1)
    accent = selected[rows, chroma.argmax(axis=1)]
    distance = pair[rows[:, None], accent[:, None], selected]
    distance[selected == accent[:, None]] = 2.
    order = np.argsort(-distance, axis=1, kind="stable")
    selected = np.take_along_axis(selected, order, axis=1)
    return background, text, ink[rows[:, None], selected], rgb[rows[:, None], selected], best


def distance(points, target):
    return np.linalg.norm(points - target, axis=1)


def representatives(source, ink, roles, count):
    """Round-robin farthest starts, then swap to same-role squared-distance medoids."""
    # A damped kernel-density weight limits isolated neon outliers. Sample
    # deterministically from sorted IDs and bound peak RAM on larger catalogues.
    sample = source[np.linspace(0, len(source) - 1, min(512, len(source)), dtype=int)]
    density = np.empty(len(source))
    for start in range(0, len(source), 2048):
        batch = source[start:start + 2048]
        squared = np.sum(batch**2, axis=1)[:, None] + np.sum(sample**2, axis=1) - 2 * batch @ sample.T
        density[start:start + len(batch)] = np.exp(-np.maximum(0, squared) / .065**2).sum(axis=1)
    weight = (density + .25)**.18
    source_gap = np.full(len(roles), np.inf)
    ink_gap = np.full(len(roles), np.inf)
    selected = []
    while len(selected) < count:
        before = len(selected)
        for role in ROLES:
            eligible = (roles == role) & (ink_gap >= MIN_SPREAD) & (source_gap >= MIN_SPREAD)
            if not eligible.any():
                continue
            if not selected:
                score = -distance(source, source[eligible].mean(axis=0))
            else:
                score = np.minimum(source_gap, ink_gap) * weight
            index = np.where(eligible, score, -np.inf).argmax()
            selected.append(index)
            np.minimum(source_gap, distance(source, source[index]), out=source_gap)
            np.minimum(ink_gap, distance(ink, ink[index]), out=ink_gap)
            if len(selected) == count:
                break
        if len(selected) == before:
            break
    if not selected:
        raise ValueError("No eligible palette with four distinct series colors")
    selected = np.array(selected)
    # Within each provisional cluster the point nearest the mean minimizes
    # squared distance to all its members. Keep separations valid after swaps.
    groups, _ = nearest(source, source[selected])
    for i, index in enumerate(selected):
        members = groups == i
        options = np.flatnonzero(members & (roles == roles[index]))
        cost = distance(source[options], source[members].mean(axis=0))
        rest = np.delete(selected, i)
        for opt in options[np.argsort(cost, kind="stable")]:
            if (np.all(distance(ink[rest], ink[opt]) >= MIN_SPREAD)
                    and np.all(distance(source[rest], source[opt]) >= MIN_SPREAD)):
                selected[i] = opt
                break
    return selected


def nearest(points, centers):
    best = np.full(len(points), np.inf)
    groups = np.zeros(len(points), dtype=int)
    for index, center in enumerate(centers):
        gap = distance(points, center)
        groups[gap < best] = index
        np.minimum(best, gap, out=best)
    return groups, best


def hex_color(rgb):
    return "#%02x%02x%02x" % tuple(rgb)


def tone(colors):
    hues = {int((rgb_to_hsv(*rgb)[0] * 360 + 15) % 360 // 30)
            for rgb in colors if np.ptp(rgb) >= 23}
    warm = hues & {11, 0, 1, 2}
    if not hues:
        return "中性"
    if len(hues) >= 4:
        return "多彩"
    return ("冷暖对照" if hues - warm else "暖色") if warm else "冷色"


def cluster(records, count=360):
    if not 1 <= count <= 1000:
        raise ValueError("Choose 1–1000 palettes")
    ids, rgb, sizes = parse(records)
    by_id = {row["id"]: row for row in records}
    roles = np.array([by_id[k].get("role", "") for k in ids], dtype=str)
    background, text, ink, fills, gap = prepare(rgb, sizes)
    pale = (gap < MIN_PAIR) & (sizes >= 4)
    if pale.any():
        _, _, ink[pale], fills[pale], gap[pale] = prepare(rgb[pale], sizes[pale], stretch=True)
    text_ratio = contrast(text, background)
    series_ratio = contrast(ink, background[:, None]).min(axis=1)
    eligible = np.flatnonzero(np.isin(roles, ROLES) & (gap >= MIN_PAIR)
                              & (text_ratio >= 4.5) & (series_ratio >= 3))
    source = features(rgb, sizes)
    if not len(eligible):
        raise ValueError("No eligible palette with four distinct series colors")
    picked = representatives(source[eligible], features(ink[eligible]), roles[eligible], count)
    chosen = eligible[picked]
    assignment, distances = nearest(source, source[chosen])
    counts = np.bincount(assignment, minlength=len(chosen))
    palettes = []
    for i, j in enumerate(chosen):
        series = list(map(hex_color, ink[j]))
        code = hashlib.sha256("".join(sorted(series)).encode()).hexdigest()[:16]
        palettes.append({
            "id": "pal-" + code, "role": str(roles[j]), "tone": tone(ink[j]),
            "representativeId": ids[j], "count": int(counts[i]),
            "background": hex_color(background[j]), "text": hex_color(text[j]),
            "accent": series[0], "series": series, "sourceColors": list(map(hex_color, fills[j])),
            "textContrast": round(float(text_ratio[j]), 3),
            "minSeriesContrast": round(float(series_ratio[j]), 3),
            "minSeriesDistance": round(float(gap[j]), 4),
        })
    if len({p["id"] for p in palettes}) != len(palettes):
        raise ValueError("Duplicate palette id")
    mapping = {key: palettes[assignment[i]]["id"] for i, key in enumerate(ids)}
    result = {
        "singletons": int(np.sum(counts == 1)), "largestCluster": int(counts.max()),
        "images": len(ids), "eligible": len(eligible), "requested": count, "palettes": len(palettes),
        "roles": Counter(p["role"] for p in palettes), "tones": Counter(p["tone"] for p in palettes),
        "minTextContrast": min(p["textContrast"] for p in palettes),
        "minSeriesContrast": min(p["minSeriesContrast"] for p in palettes),
        "minSeriesDistance": min(p["minSeriesDistance"] for p in palettes),
        "medianSourceDistance": round(float(np.median(distances)), 4),
        "p95SourceDistance": round(float(np.quantile(distances, .95)), 4),
    }
    return palettes, mapping, result


def save(path, data):
    content = json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2).encode()
    out = NamedTemporaryFile(dir=path.parent, delete=False)
    temp = Path(out.name)
    try:
        with out:
            out.write(content)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--count", type=int, default=360)
    args = parser.parse_args()
    files = [args.output / name for name in ("palettes.json", "palette-map.json", "palette-report.json")]
    if any(f.resolve() == args.catalog.resolve() for f in files):
        parser.error("Source and output must be different")
    records = json.loads(args.catalog.read_bytes())
    result = cluster(records, args.count)
    args.output.mkdir(parents=True, mode=0o700, exist_ok=True)
    for path, data in zip(files, result, strict=True):
        save(path, data)
    print(json.dumps(result[-1], ensure_ascii=False))


if __name__ == "__main__":
    main()
