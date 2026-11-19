import csv
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import cv2
import numpy as np

from benchmark import FIELDS, aligned_crops, measure


POINTS = "20,12 55,12 38,30"
SHIFTED_POINTS = "25,8 60,8 43,26"
PATCH = "31,42,12,10"


class BenchmarkTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name).resolve()
        self.baseline = np.full((80, 80, 3), 160, dtype=np.uint8)
        self.baseline[42:52, 31:43] = 125
        self.retake = cv2.warpAffine(self.baseline, np.array([[1., 0, 5], [0, 1, -4]]), (80, 80))
        self.rows = []
        for i in range(9):
            before, after = f"{i}-a.png", f"{i}-b.png"
            self.assertTrue(cv2.imwrite(str(self.root / before), self.baseline))
            self.assertTrue(cv2.imwrite(str(self.root / after), self.retake))
            self.rows.append(dict(session=4 + i // 3, pair_id=f"p{i}", condition="normal",
                                  baseline=before, retake=after, baseline_points=POINTS,
                                  retake_points=SHIFTED_POINTS, patch=PATCH, review="accept"))
        self.manifest = self.root / "holdout.csv"

    def run_cli(self, command, arg):
        with self.manifest.open("w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=FIELDS)
            writer.writeheader()
            writer.writerows(self.rows)
        return subprocess.run([sys.executable, str(Path(__file__).with_name("benchmark.py")),
                               command, str(self.manifest), arg], capture_output=True, text=True)

    def test_alignment_and_direction(self):
        crop1, crop2, patch = aligned_crops(self.baseline, self.retake, self.rows[0])
        np.testing.assert_array_equal(crop1, crop2)
        darker = crop2.copy()
        darker[patch] = 100
        before, after, ok = measure(crop1, darker, patch)
        self.assertGreater(after - before, 3)
        self.assertTrue(ok)

    def test_preview_without_review_and_score_blocks_pending(self):
        self.rows[0]["review"] = ""
        preview = self.run_cli("preview", "p0")
        self.assertEqual(preview.returncode, 0, preview.stderr)
        path = Path(preview.stdout.strip())
        self.assertEqual(path.parent, self.root)
        self.assertEqual(cv2.imread(str(path)).shape, (960, 1360, 3))
        pending = self.run_cli("score", "holdout")
        self.assertEqual(pending.returncode, 2)
        self.assertIn("finish review", pending.stderr)
        self.assertEqual(pending.stdout, "")

    def test_holdout_gate_counts_rejections_and_false_flags(self):
        for i in (0, 1):
            self.rows[i].update(review="unsure", reason="shadow", patch="")
        passed = self.run_cli("score", "holdout")
        self.assertEqual(passed.returncode, 0, passed.stderr)
        self.assertIn("2/9 rejected", passed.stderr)
        self.assertIn("0/7 false flags", passed.stderr)
        self.assertEqual(passed.stdout.count("not_comparable"), 2)
        darker = self.retake.copy()
        darker[38:48, 36:48] = 100
        for i in (2, 3):
            self.assertTrue(cv2.imwrite(str(self.root / self.rows[i]["retake"]), darker))
        failed = self.run_cli("score", "holdout")
        self.assertEqual(failed.returncode, 1, failed.stderr)
        self.assertIn("2/7 false flags", failed.stderr)
        self.assertIn("FAIL", failed.stderr)

    def test_holdout_requires_all_sessions(self):
        self.rows.pop()
        run = self.run_cli("score", "holdout")
        self.assertEqual(run.returncode, 2)
        self.assertIn("exactly three normal pairs", run.stderr)
