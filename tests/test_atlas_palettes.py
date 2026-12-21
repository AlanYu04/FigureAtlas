"""Synthetic local swatches, independent of the private catalogue."""
from contextlib import redirect_stdout
from io import StringIO
from itertools import combinations
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import numpy as np

from tools import atlas_palettes as palettes


def rgb(color):
    return list(bytes.fromhex(color[1:]))


def sources():
    colors = [
        "#d33438 #146e73 #6a4bad #dc9900 #2c3d46",
        "#003355 #395588 #008ac5 #64cefb #adeeff",
        "#f39b21 #fc4331 #ae1515 #712607 #a8673a #ffcc00",
        "#050505 #424242 #727272 #b4b4b4 #dfdfdf",
    ]
    return [dict(id=f"r{i}", colors=c, role=role) for i, (c, role) in enumerate(zip(colors, palettes.ROLES))]


class PaletteTest(unittest.TestCase):
    def test_numeric_scale(self):
        self.assertAlmostEqual(float(palettes.contrast([255] * 3, [0] * 3)), 21.)
        np.testing.assert_allclose(palettes.oklab([255] * 3), [1., 0., 0.], atol=1e-6)
        np.testing.assert_allclose(palettes.oklab([255, 0, 0]), [.62796, .22486, .12585], atol=1e-5)

    def test_balance_and_real_swatches(self):
        rows = sources()
        cards, mapping, stats = palettes.cluster(rows, count=4)
        self.assertEqual(stats["roles"], dict.fromkeys(palettes.ROLES, 1))
        self.assertEqual(set(mapping), {r["id"] for r in rows})
        for card in cards:
            row = next(r for r in rows if r["id"] == card["representativeId"])
            self.assertEqual(mapping[row["id"]], card["id"])
            self.assertLessEqual(set(card["sourceColors"]), set(row["colors"].split()))
            self.assertEqual(card["accent"], card["series"][0])
            self.assertEqual(len(set(card["series"])), 4)
            background = rgb(card["background"])
            self.assertGreaterEqual(palettes.contrast(rgb(card["text"]), background), 4.5)
            colors = np.array(list(map(rgb, card["series"])))
            self.assertGreaterEqual(palettes.contrast(colors, background).min(), 3)
            for a, b in combinations(palettes.oklab(colors), 2):
                self.assertGreaterEqual(np.linalg.norm(a - b), palettes.MIN_PAIR)

    def test_order_independent_and_votes_do_not_leak(self):
        rows = sources()
        changed = [dict(r, colors=r["colors"].upper().split()[::-1], decision="keep",
                        note="do not export", featured=True) for r in reversed(rows)]
        self.assertEqual(palettes.cluster(rows, 3), palettes.cluster(changed, 3))
        self.assertNotIn("do not export", json.dumps(palettes.cluster(changed)))

    def test_near_duplicates_and_sparse_input(self):
        row = sources()[0]
        rows = [row, dict(row, id="copy", colors=row["colors"].replace("d33438", "d33439")),
                dict(row, id="mono", colors="#bbbbbb"), dict(sources()[2], role="待核")]
        cards, mapping, report = palettes.cluster(rows)
        self.assertEqual(len(cards), 1)
        self.assertEqual(len(mapping), report["images"])
        self.assertEqual(cards[0]["count"], 4)
        self.assertEqual(set(mapping.values()), {cards[0]["id"]})
        self.assertNotIn(cards[0]["representativeId"], ("mono", "r2"))
        # Tiny numerical variations cannot become four distinct inks by stretching.
        with self.assertRaises(ValueError):
            palettes.cluster([dict(row, colors="#fffffe #ffffff #fefefd #fcfcfc")])

    def test_invalid_records(self):
        row = sources()[0]
        for records in ([], [row, row], [dict(row, id="__proto__")], [dict(row, id="../file")],
                        [dict(row, colors="#123456 red")], [dict(row, colors=[])], [dict(row, role=[])],
                        [dict(row, colors=["#aabbcc"] * 9)]):
            with self.subTest(records=records), self.assertRaises(ValueError):
                palettes.cluster(records)
        for n in (0, 1001):
            with self.assertRaises(ValueError):
                palettes.cluster([row], n)

    def test_cli_keeps_catalogue(self):
        with TemporaryDirectory() as d:
            root = Path(d)
            catalog = root / "input.json"
            original = json.dumps(sources())
            catalog.write_text(original)
            output = root / "result"
            with patch("sys.argv", ["palettes", str(catalog), str(output), "--count", "2"]), \
                    redirect_stdout(StringIO()):
                palettes.main()
            self.assertEqual(catalog.read_text(), original)
            for name, data in zip(("palettes", "palette-map", "palette-report"), palettes.cluster(sources(), 2)):
                file = output / (name + ".json")
                self.assertEqual(json.loads(file.read_bytes()), data)
                self.assertFalse(file.stat().st_mode & 0o077)
