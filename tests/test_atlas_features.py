"""Tests use only synthetic figures and a temporary output directory."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image, ImageDraw

from tools.atlas_features import extract


class FeatureTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.source = Path(tmp.name) / "source.png"
        self.target = Path(tmp.name) / "previews" / "card.webp"

    def measure(self, image):
        image.save(self.source)
        result = extract(self.source, self.target)
        json.dumps(result, allow_nan=False)
        return result

    def test_transparency_palette_and_grid(self):
        image = Image.new("RGBA", (480, 480), (255, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        draw.rectangle((0, 0, 119, 119), fill="red")
        draw.rectangle((360, 360, 479, 479), fill="blue")
        result = self.measure(image)
        self.assertEqual(result["visual"], [0.701] + [0.0] * 14 + [0.886] +
                         [1.0] + [0.0] * 14 + [1.0])
        self.assertEqual(result["whitespace"], 0.875)
        self.assertEqual(set(result["colors"].split()), {"#ff0000", "#0000ff"})
        self.assertEqual(result["tone"], "冷暖对照")
        self.assertEqual(result["paletteKind"], "彩色")

    def test_grey_fallback_and_hash_direction(self):
        image = Image.new("L", (192, 128))
        image.putdata(list(range(192)) * 128)
        result = self.measure(image)
        self.assertEqual(result["dhash"], "ff" * 16)
        self.assertEqual(result["paletteKind"], "灰度")
        self.assertEqual(result["tone"], "中性")
        self.assertTrue(1 <= len(result["colors"].split()) <= 6)
        result = self.measure(Image.new("L", (64, 64), 255))
        self.assertEqual(result["colors"], "")
        self.assertEqual(result["layoutHint"], "未知")

    def test_diffuse_colours_and_legacy_hash(self):
        rgba = np.random.default_rng(8).integers(0, 256, (384, 384, 4), dtype="uint8")
        image = Image.fromarray(rgba)
        result = self.measure(image)
        self.assertTrue(1 <= len(result["colors"].split()) <= 6)
        # Compatibility with the original collect.py, including the alpha mask.
        small = image.resize((192, 128), Image.Resampling.BOX)
        white = Image.new("RGB", small.size, "white")
        white.paste(small, mask=small.getchannel("A"))
        gray = np.array(white.convert("L").resize((17, 8), Image.Resampling.LANCZOS))
        signature = np.packbits(gray[:, 1:] > gray[:, :-1]).tobytes().hex()
        self.assertEqual(result["dhash"], signature)
        result = self.measure(image.convert("RGB"))
        self.assertTrue(1 <= len(result["colors"].split()) <= 6)

    def test_gap_patterns(self):
        for shape, expected in [([2, 1], "上二下一"), ([1, 2], "上一下二"),
                                ([2, 2], "矩阵"), ([2], "双栏"),
                                ([3], "三栏"), ([1], "未知")]:
            with self.subTest(shape=shape):
                image = Image.new("RGB", (600, 400), "white")
                draw = ImageDraw.Draw(image)
                for i, n in enumerate(shape):
                    w, h = 600 // n, 400 // len(shape)
                    for j in range(n):
                        draw.rectangle((j*w+15, i*h+15, (j+1)*w-15, (i+1)*h-15),
                                       fill="#2255aa")
                result = self.measure(image)
                self.assertEqual(result["layoutHint"], expected)
                self.assertEqual(result["tone"], "冷色")

    def test_caption_is_not_an_extra_panel(self):
        from tools.atlas_features import archive_layout
        image = Image.new("RGB", (640, 440), "white")
        draw = ImageDraw.Draw(image)
        for x in (20, 350):
            draw.rectangle((x, 20, x+260, 270), fill="blue")
        # Rows of fine monochrome strokes stand in for a paragraph of figure text.
        for y in (316, 343, 370, 397):
            for x in range(20, 610, 7):
                draw.rectangle((x, y, x+2, y+15), fill="black")
        result = self.measure(image)
        self.assertEqual(result['layoutHint'], '上二下一')
        self.assertEqual(archive_layout(self.target, result['layoutHint']), '双栏')
        draw.rectangle((20, 316, 620, 415), fill="black")
        result = self.measure(image)
        self.assertEqual(archive_layout(self.target, result['layoutHint']), '上二下一')

    def test_atomic_webp(self):
        image = Image.new("RGB", (2800, 1000), "orange")
        result = self.measure(image)
        self.assertEqual((result["width"], result["height"]), image.size)
        with Image.open(self.target) as preview:
            self.assertEqual(preview.format, "WEBP")
            self.assertEqual(preview.size, (1400, 500))
        previous = self.target.read_bytes()
        with patch.object(Image.Image, "save", side_effect=OSError("failed")):
            with self.assertRaises(OSError):
                extract(self.source, self.target)
        self.assertEqual(self.target.read_bytes(), previous)
        self.assertEqual(list(self.target.parent.iterdir()), [self.target])
        with self.assertRaises(ValueError):
            extract(self.source, self.source)
