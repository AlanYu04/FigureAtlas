"""Build a local, restartable index without importing author choices or comments."""

import argparse
from collections import Counter
import csv
import hashlib
import json
import math
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
import unicodedata
from urllib.parse import urlsplit

from PIL import Image

if __package__:
    from .atlas_features import archive_layout, extract
else:
    from atlas_features import archive_layout, extract

VERSION = 1
FEATURES = ("visual", "colors", "tone", "whitespace", "width", "height",
            "dhash", "layoutHint", "paletteKind")
LABELS = {"用途": "role", "副用途": "also", "构图标签": "layout", "字体": "font",
          "图形": "chart", "arXiv 编号": "arxiv"}
ROLES = {"方法与框架": "方法", "动机与亮点": "动机", "问题与对比": "动机"}


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, sort_keys=True,
                      separators=(",", ":")).encode("utf8")


def publish(path, value):
    payload = encode(value)
    if len(payload) > 64 * 1024**2:
        raise ValueError("Index exceeds loader limit")
    with NamedTemporaryFile(dir=path.parent, delete=False) as out:
        tmp = Path(out.name)
        try:
            out.write(payload)
            out.close()
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)


def digest(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError("Missing or unsafe file")
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def text(value, size=128):
    if value is None:
        return ""
    if not isinstance(value, (str, int)):
        raise ValueError("Expected text")
    value = re.sub(r"[\x00-\x1f\u202a-\u202e\u2066-\u2069]|;base64,", " ", str(value), flags=re.I)
    value = " ".join(value.split())
    if len(value.encode("utf-16-le")) > 2 * size:
        raise ValueError("Field too long")
    return value


def normalize(value):
    return re.sub(r"\W", "", unicodedata.normalize("NFKC", value).casefold())


def read_labels(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return {(r["记录ID"], r["论文题名"]): {v: r[k] for k, v in LABELS.items() if r.get(k)}
                for r in csv.DictReader(stream)}


def base_record(root, archive, labels, row, stats):
    key, sha = row["id"], row["sha256"]
    if not re.fullmatch("[0-9a-f]{20}", key) or key != sha[:20]:
        raise ValueError("Bad archive id")
    source = archive / "images" / (key + ".png")
    if digest(source) != sha:
        raise ValueError("Source digest mismatch")
    identifier = "local-" + key
    cache = root / "base" / (identifier + ".json")
    preview = root / "preview" / (identifier + ".webp")
    metadata = {k: row[k] for k in ("title", "source", "caption", "year", "number",
                                    "page", "category", "venue", "sha256") if k in row}
    label = labels.get((identifier, row["title"]), {})
    metadata.update(label, id=identifier, version=VERSION,
                    roleSource="seed" if label.get("role") else "category")
    metadata.setdefault("role", ROLES.get(row.get("category"), "未知"))
    try:
        saved = json.loads(cache.read_bytes())
        checksum = saved.pop("recordSHA256")
        if (hashlib.sha256(encode(saved)).hexdigest() == checksum
                and all(saved.get(k) == v for k, v in metadata.items())
                and all(k in metadata or k not in saved for k in LABELS.values())
                and digest(preview) == saved["previewSHA256"]):
            stats["reused"] += 1
            return saved
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        pass
    metadata.update(extract(source, preview))
    metadata["previewSHA256"] = digest(preview)
    publish(cache, dict(metadata, recordSHA256=hashlib.sha256(encode(metadata)).hexdigest()))
    stats["extracted"] += 1
    return metadata


def validate_new(root, path):
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 1024**2:
        raise ValueError("Invalid record file")
    row = json.loads(path.read_bytes())
    if path.stem != row["id"] or not re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}", path.stem):
        raise ValueError("Unexpected id")
    if digest(root / "raw" / (path.stem + ".png")) != row.get("sha256"):
        raise ValueError("Missing or inconsistent source digest")
    preview = root / "preview" / (path.stem + ".webp")
    checksum = digest(preview)
    if preview.stat().st_nlink != 1 or preview.stat().st_size > 8 * 1024**2:
        raise ValueError("Unsafe preview")
    if checksum != row.get("previewSHA256"):
        raise ValueError("Preview digest mismatch")
    with Image.open(preview, formats=["WEBP"]) as image:
        if max(image.size) > 1400:
            raise ValueError("Preview too large")
        image.load()
    return row


def metadata(row):
    item = {k: text(row[k]) for k in (
        "id", "year", "page", "number", "venue", "role", "roleSource", "also", "arxiv",
        "layout", "font", "category", "chart", "sha256", "dhash", "review", "previewSHA256") if k in row}
    item.update({k: row[k] for k in FEATURES if k in row})
    item.update(title=text(row["title"], 800), caption=text(row.get("caption"), 16000),
                source=text(row["source"], 2048))
    url = urlsplit(item["source"])
    if (not normalize(item["title"]) or url.scheme not in ("http", "https")
            or not url.hostname or url.username or url.password or " " in url.netloc
            or ".." in item["id"]):
        raise ValueError("Invalid title, id or source")
    if not re.fullmatch(r"[0-9a-f]{64}", item["sha256"]) or not re.fullmatch(
            r"[0-9a-f]{32}", item["dhash"]):
        raise ValueError("Bad hash")
    if len(item["visual"]) != 32 or not all(isinstance(n, (float, int)) and 0 <= n <= 1
                                            for n in item["visual"]):
        raise ValueError("Invalid image grid")
    if not re.fullmatch(r"#[a-fA-F0-9]{6}( #[a-fA-F0-9]{6}){0,5}", item["colors"]):
        raise ValueError("Invalid palette")
    if item.get("tone") not in {"冷色", "暖色", "冷暖对照", "多彩", "中性"}:
        raise ValueError("Invalid tone")
    if item.get("role") in {"定量实验", "定性实验"}:
        also = [x for x in item.get("also", "").split("、") if x]
        item["also"] = text("、".join(dict.fromkeys([*also, item["role"]])))
        item["role"] = "实验"
    if "pdf" in row:
        item["pdf"] = text(row["pdf"], 2048)
        pdf = urlsplit(item["pdf"])
        if pdf.scheme not in ("https", "http") or not pdf.hostname or pdf.username or pdf.password:
            raise ValueError("Invalid PDF URL")
    if "clip" in row:
        clip = row["clip"]
        if not isinstance(clip, list) or len(clip) != 4 or not all(
                type(x) in (int, float) and math.isfinite(x) for x in clip):
            raise ValueError("Invalid clip")
        item["clip"] = clip
    if isinstance(row.get("fonts"), dict):
        counts = row["fonts"]
        if len(counts) > 64 or not all(type(v) is int and v >= 0 for v in counts.values()):
            raise ValueError("Invalid font counts")
        item["fonts"] = {text(k): v for k, v in counts.items()}
        if counts and not item.get("font"):
            item["font"] = text(max(counts, key=counts.get))
    elif isinstance(row.get("fonts"), list) and row["fonts"]:
        item["fonts"] = [text(v) for v in row["fonts"][:16]]
        if not item.get("font"):
            item["font"] = item["fonts"][0]
    return item


def build(root, archive, labels):
    labels = read_labels(labels)
    for name in ("preview", "base"):
        (root / name).mkdir(parents=True, exist_ok=True, mode=0o700)
    records, hashes, errors = [], [], []
    duplicates = Counter()
    seen = {k: set() for k in ("id", "title", "source", "sha256")}
    stats = dict(extracted=0, reused=0, new=0, base=0)

    def add(row, group):
        item = metadata(row)
        if group == "base" and item.get("caption"):
            # The PNG archive may include a caption. New PDF crops end before it.
            preview = root / "preview" / (item["id"] + ".webp")
            item["layoutHint"] = archive_layout(preview, item["layoutHint"])
        keys = dict(id=item["id"], title=normalize(item["title"]),
                    source=item["source"].split("#")[0].rstrip("/"), sha256=item["sha256"])
        for key, value in keys.items():
            if value in seen[key]:
                duplicates[key] += 1
                return
        signature = int(item["dhash"], 16)
        if any((signature ^ other).bit_count() <= 7 for other in hashes):
            duplicates["near"] += 1
            return
        hashes.append(signature)
        for key, value in keys.items():
            seen[key].add(value)
        records.append(item)
        stats[group] += 1

    failures = (ValueError, OSError, KeyError, TypeError, OverflowError, Image.DecompressionBombError)
    with (archive / "catalog.jsonl").open(encoding="utf8") as stream:
        for n, line in enumerate(stream, 1):
            try:
                add(base_record(root, archive, labels, json.loads(line), stats), "base")
            except failures as error:
                errors.append([n, type(error).__name__, str(error)[:160]])
            if n % 100 == 0:
                print("archive", n, stats, "errors", len(errors), flush=True)
    for path in sorted((root / "new").glob("*.json")):
        try:
            add(validate_new(root, path), "new")
        except failures as error:
            errors.append([path.name, type(error).__name__, str(error)[:160]])
    if errors:
        raise ValueError(f"Index not published, {len(errors)} invalid entries. First errors: {errors[:8]}")
    if not records or len(records) > 50000:
        raise ValueError("No valid entries or catalog exceeds loader limit")

    summary = dict(stats, total=len(records), duplicates=duplicates, errors=errors,
                   uniquePalettes=len({r["colors"] for r in records}))
    summary["missing"] = {}
    for name, field in (("roles", "role"), ("tones", "tone"), ("paletteKinds", "paletteKind"),
                        ("layouts", "layout"), ("layoutHints", "layoutHint"),
                        ("roleSources", "roleSource"), ("venues", "venue"), ("fonts", "font")):
        values = Counter(r.get(field) or "未知" for r in records)
        summary[name] = values
        summary["missing"][field] = values["未知"] + values["待核"]
    publish(root / "library.json", records)
    publish(root / "summary.json", summary)
    return summary


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ("root", "archive", "labels"):
        parser.add_argument("--" + flag, type=Path, required=True)
    report = build(**vars(parser.parse_args()))
    print("indexed", report["total"], "errors", len(report["errors"]), flush=True)
    raise SystemExit(int(bool(report["errors"])))
