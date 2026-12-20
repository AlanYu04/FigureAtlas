"""End-to-end checks using synthetic PNGs and synthetic labels only."""

import csv
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from tools.atlas_index import build


class IndexTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.archive = Path(tmp.name) / "archive"
        self.root = Path(tmp.name) / "index"
        self.labels = Path(tmp.name) / "labels.csv"
        (self.archive / "images").mkdir(parents=True)
        test = self.archive / "sample.png"
        Image.new("RGB", (100, 100), "red").save(test)
        digest = hashlib.sha256(test.read_bytes()).hexdigest()
        self.key = "local-" + digest[:20]
        self.png = self.archive / "images" / (digest[:20] + ".png")
        test.rename(self.png)
        row = dict(id=digest[:20], sha256=digest, title="Paper A",
                   source="https://example.org/a", category="方法与框架", number=1)
        (self.archive / "catalog.jsonl").write_text(json.dumps(row) + "\n", encoding="utf8")
        with self.labels.open("w", encoding="utf-8-sig", newline="") as out:
            writer = csv.writer(out)
            writer.writerow(["记录ID", "论文题名", "用途", "构图标签", "选择", "备注"])
            writer.writerow([self.key, "Paper A", "动机", "待核", "keep", "private-note"])

    def run_index(self):
        return build(self.root, self.archive, self.labels)

    def test_resume_and_validate(self):
        self.assertEqual(self.run_index()["extracted"], 1)
        catalog = (self.root / "library.json").read_text()
        self.assertNotIn("private-note", catalog)
        self.assertNotIn("keep", catalog)
        row, = json.loads(catalog)
        self.assertEqual(row["role"], "动机")
        self.assertEqual(row["id"], self.key)
        self.assertEqual(len(row["visual"]), 32)
        self.assertEqual(self.run_index()["reused"], 1)
        (self.root / "preview" / (self.key + ".webp")).write_bytes(b"invalid")
        self.assertEqual(self.run_index()["extracted"], 1)
        cache = self.root / "base" / (self.key + ".json")
        cache.write_text(cache.read_text().replace("#ff0000", "#000000"))
        self.assertEqual(self.run_index()["extracted"], 1)
        self.png.write_bytes(b"corrupted")
        with self.assertRaises(ValueError):
            self.run_index()
        self.assertEqual((self.root / "library.json").read_text(), catalog)

    def test_merge_dedup_and_load(self):
        self.run_index()
        (self.root / "new").mkdir()
        (self.root / "raw").mkdir()
        item, = json.loads((self.root / "library.json").read_text())
        preview = (self.root / "preview" / (self.key + ".webp")).read_bytes()
        for i, changed in enumerate([dict(title="Paper-B"), dict(title="paper a"),
                                     dict(source="https://example.org/a#fig"),
                                     dict(dhash="0"*31+"1"), dict(sha256=item["sha256"])]):
            key = f"extra-{i}"
            raw = self.root / "raw" / (key + ".png")
            if i == 4:
                raw.write_bytes(self.png.read_bytes())
            else:
                Image.new("RGB", (100, 100), (0, i, 255)).save(raw)
            row = dict(item, id=key, title="Paper C", source=f"https://example.org/{key}",
                       sha256=hashlib.sha256(raw.read_bytes()).hexdigest(), dhash="f"*32,
                       fonts={"Georgia": 80, "Arial": 3}, pdf="https://example.org/test.pdf",
                       previewSHA256=hashlib.sha256(preview).hexdigest(), review="pending",
                       clip=[0, 3, 100, 104.5], role="定量实验", also="宣传首图")
            row.update(changed)
            (self.root / "new" / (key + ".json")).write_text(json.dumps(row))
            (self.root / "preview" / (key + ".webp")).write_bytes(preview)
        report = self.run_index()
        self.assertEqual(report["total"], 2)
        self.assertEqual(sum(report["duplicates"].values()), 4)
        subprocess.run(["node", "-e", """
            const lib=require('./tools/library').load(process.argv[1],process.argv[2]);
            if(lib.rows.length!==2 || lib.rows.some(r=>!lib.image(r.id)))process.exit(1);
        """, str(self.root / "library.json"), str(self.root / "preview")],
                       cwd=Path(__file__).resolve().parents[1], check=True)

        library = (self.root / "library.json").read_bytes()
        saved = json.loads(library)[1]
        self.assertEqual(saved["fonts"], {"Georgia": 80, "Arial": 3})
        self.assertEqual(saved["review"], "pending")
        self.assertEqual(saved["clip"], [0, 3, 100, 104.5])
        self.assertEqual(saved["pdf"], "https://example.org/test.pdf")
        self.assertEqual(saved["role"], "实验")
        self.assertEqual(saved["also"], "宣传首图、定量实验")
        doc = self.root / "new" / "extra-0.json"
        record = json.loads(doc.read_bytes())
        for field in ("previewSHA256", "sha256"):
            for bad in ({k: v for k, v in record.items() if k != field},
                        {**record, field: "a"*64}):
                doc.write_text(json.dumps(bad))
                with self.assertRaisesRegex(ValueError, "extra-0"):
                    self.run_index()
                self.assertEqual((self.root / "library.json").read_bytes(), library)
                self.assertEqual(json.loads((self.root / "summary.json").read_bytes()), report)
