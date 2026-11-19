"""Local, manually reviewed cheek-contrast benchmark. See README.md."""

import argparse
from collections import Counter
import csv
import os
from pathlib import Path
import sys
import tempfile

import cv2
import numpy as np


FIELDS = (
    "session", "pair_id", "condition", "baseline", "retake", "baseline_points",
    "retake_points", "patch", "review", "reason", "notes",
)
CONDITIONS = ("normal", "light", "angle", "distance")
THRESHOLD = 3.0


def load_manifest(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file, strict=True)
        if reader.fieldnames != list(FIELDS):
            raise ValueError("Use the header in pairs.example.csv.")
        rows = list(reader)
    seen = set()
    for row in rows:
        if None in row or None in row.values():
            raise ValueError("Each CSV row must have all columns, even when some are blank.")
        row.update((key, value.strip()) for key, value in row.items())
        pair = row["pair_id"]
        if not pair or pair in seen:
            raise ValueError(f"Missing or duplicate pair_id: {pair!r}.")
        seen.add(pair)
        if row["condition"] not in CONDITIONS:
            raise ValueError(f"{pair}: condition must be one of {', '.join(CONDITIONS)}.")
    return rows


def image_path(root, name):
    path = (root / name).resolve()
    if not path.is_relative_to(root) or path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
        raise ValueError("Use a JPG or PNG path inside the manifest directory.")
    return path


def load_images(root, row):
    images = []
    for field in ("baseline", "retake"):
        path = image_path(root, row[field])
        if not path.is_file():
            raise ValueError(f"{field} image is missing: {path.name}")
        image = cv2.imread(str(path))
        if image is None:
            raise ValueError(f"Cannot decode {field} image: {path.name}")
        images.append(image)
    return images


def landmarks(text, image):
    points = np.array([list(map(int, point.split(","))) for point in text.split()], dtype=float)
    if points.shape != (3, 2):
        raise ValueError("Mark exactly three landmarks as x,y x,y x,y.")
    if np.any(points < 0) or np.any(points >= image.shape[1::-1]):
        raise ValueError("Landmark outside the image.")
    first, second = points[1:] - points[0]
    area = float(first[0] * second[1] - first[1] * second[0])
    if area == 0:
        raise ValueError("Landmarks must not lie on one line.")
    return points, area


def aligned_crops(baseline, retake, row):
    dst, dst_area = landmarks(row["baseline_points"], baseline)
    src, src_area = landmarks(row["retake_points"], retake)
    if (dst_area > 0) != (src_area > 0):
        raise ValueError("Landmark order differs or one photo is mirrored.")
    x, y, width, height = map(int, row["patch"].split(","))
    if min(width, height) < 2:
        raise ValueError("The cheek patch must be at least 2 by 2 pixels.")
    pad_x, pad_y = width // 2, height // 2
    left, top = x - pad_x, y - pad_y
    w, h = width + 2 * pad_x, height + 2 * pad_y
    if left < 0 or top < 0 or left + w > baseline.shape[1] or top + h > baseline.shape[0]:
        raise ValueError("The patch and its surrounding skin must fit in the baseline.")

    # Least-squares similarity transform from all three points; write only the crop.
    dst_complex = (dst[:, 0] - left) + 1j * (dst[:, 1] - top)
    src_complex = src[:, 0] + 1j * src[:, 1]
    scale, offset = np.linalg.lstsq(
        np.column_stack((src_complex, np.ones(3))), dst_complex, rcond=None
    )[0]
    transform = np.array([[scale.real, -scale.imag, offset.real],
                          [scale.imag, scale.real, offset.imag]])
    if abs(scale) < 1e-6:
        raise ValueError("Degenerate landmark alignment.")
    corners = np.array([[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]], dtype=float)
    mapped = cv2.transform(corners[None], cv2.invertAffineTransform(transform))[0]
    if np.any(mapped < -1e-6) or np.any(mapped > np.array(retake.shape[1::-1]) - 1 + 1e-6):
        raise ValueError("Aligned retake does not cover the patch and surrounding skin.")
    return (
        baseline[top:top + h, left:left + w],
        cv2.warpAffine(retake, transform, (w, h), flags=cv2.INTER_LINEAR),
        (slice(pad_y, pad_y + height), slice(pad_x, pad_x + width)),
    )


def panel(image, title):
    width, height = 680, 480
    scale = min(width / image.shape[1], (height - 36) / image.shape[0])
    size = tuple(max(1, round(length * scale)) for length in image.shape[1::-1])
    resized = cv2.resize(image, size, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_NEAREST)
    panel = np.full((height, width, 3), 25, np.uint8)
    x = (width - resized.shape[1]) // 2
    y = 36 + (height - 36 - resized.shape[0]) // 2
    panel[y:y + resized.shape[0], x:x + resized.shape[1]] = resized
    cv2.putText(panel, title, (10, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 1, cv2.LINE_AA)
    return panel


def preview(root, row):
    images = load_images(root, row)
    full = np.hstack([panel(images[0], "Baseline"), panel(images[1], "Retake")])
    if all(row[field] for field in ("baseline_points", "retake_points", "patch")):
        before, after, (ys, xs) = aligned_crops(*images, row)
        before = before.copy()
        for crop in (before, after):
            cv2.rectangle(crop, (xs.start, ys.start), (xs.stop - 1, ys.stop - 1), (0, 255, 255), 1)
        full = np.vstack([full, np.hstack([panel(before, "Baseline cheek"), panel(after, "Aligned retake cheek")])])
    ok, encoded = cv2.imencode(".jpg", full)
    if not ok:
        raise ValueError("Could not encode preview.")
    with tempfile.NamedTemporaryFile(dir=root, prefix="preview-", suffix=".jpg", delete=False) as file:
        file.write(encoded.tobytes())
    print(file.name)


def lightness(image):
    return cv2.cvtColor(image.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)[:, :, 0]


def contrast(light, patch, ring):
    return float(np.median(light[ring]) - np.median(light[patch]))


def measure(before, after, patch):
    before_l, after_l = lightness(before), lightness(after)
    ring = np.ones(before_l.shape, dtype=bool)
    ring[patch] = False
    start = contrast(before_l, patch, ring)
    end = contrast(after_l, patch, ring)
    # shortcut: Ideal Lab edits verify score direction, not responsiveness to real skin changes.
    edits = [start]
    for amount in (2, 4, 6):
        edited = before_l.copy()
        edited[patch] = np.maximum(0, edited[patch] - amount)
        edits.append(contrast(edited, patch, ring))
    return start, end, all(a < b for a, b in zip(edits, edits[1:]))


def validate_reviews(root, rows, split):
    sessions = ("1", "2", "3") if split == "tune" else ("4", "5", "6")
    normal_counts = Counter()
    photo_sessions = {}
    normal_photos = set()
    for row in rows:
        pair, session, review = row["pair_id"], row["session"], row["review"]
        if session not in sessions:
            raise ValueError(f"{pair}: {split} session must be one of {', '.join(sessions)}.")
        if review not in {"accept", "reject", "unsure"}:
            raise ValueError(f"{pair}: finish review before scoring (accept, reject, or unsure).")
        if review != "accept" and not row["reason"]:
            raise ValueError(f"{pair}: record a reason for {review}.")
        paths = [image_path(root, row[field]) for field in ("baseline", "retake")]
        if paths[0] == paths[1]:
            raise ValueError(f"{pair}: baseline and retake must be different files.")
        normal = row["condition"] == "normal"
        for path in paths:
            if not path.is_file():
                raise ValueError(f"{pair}: missing image {path.name!r}.")
            if photo_sessions.setdefault(path, session) != session:
                raise ValueError(f"{pair}: a photo cannot be used in multiple sessions.")
            if normal and path in normal_photos:
                raise ValueError(f"{pair}: use fresh photos for each normal pair.")
            if normal:
                normal_photos.add(path)
        if normal:
            normal_counts[session] += 1
    if split == "holdout" and any(normal_counts[s] != 3 for s in sessions):
        raise ValueError("Holdout requires exactly three normal pairs in each of sessions 4, 5, and 6.")
    if not normal_counts:
        raise ValueError("A split needs at least one normal pair.")


def score(root, rows, split):
    validate_reviews(root, rows, split)
    counts, reasons, synthetic = Counter(), Counter(), []
    results = []
    for row in rows:
        pair, condition, review = row["pair_id"], row["condition"], row["review"]
        result = {field: row[field] for field in ("session", "pair_id", "condition", "review", "reason", "notes")}
        counts[condition, "total"] += 1
        if review != "accept":
            result["outcome"] = "not_comparable"
            counts[condition, "rejected"] += 1
            reasons[condition, row["reason"]] += 1
        else:
            try:
                start, end, control_ok = measure(*aligned_crops(*load_images(root, row), row))
            except (OSError, ValueError, cv2.error) as error:
                raise ValueError(f"{pair}: {error}") from error
            delta = end - start
            flag = abs(delta) >= THRESHOLD
            result.update(outcome="flagged" if flag else "no_detectable_change",
                          baseline_contrast=repr(start), retake_contrast=repr(end), delta_lstar=repr(delta))
            counts[condition, "accepted"] += 1
            counts[condition, "flagged"] += flag
            if condition == "normal":
                synthetic.append(control_ok)
                result["synthetic_direction_ok"] = "yes" if control_ok else "no"
        results.append(result)

    writer = csv.DictWriter(sys.stdout, fieldnames=(
        "session", "pair_id", "condition", "review", "reason", "notes", "outcome",
        "baseline_contrast", "retake_contrast", "delta_lstar", "synthetic_direction_ok",
    ))
    writer.writeheader()
    writer.writerows(results)

    for condition in CONDITIONS:
        total, rejected, accepted, flagged = (counts[condition, key] for key in ("total", "rejected", "accepted", "flagged"))
        if total:
            label = "false flags" if condition == "normal" else "flags"
            flags = f"{flagged}/{accepted} {label} among accepted" if accepted else "none accepted"
            print(f"{condition}: {rejected}/{total} rejected; {accepted}/{total} accepted; {flags}",
                  file=sys.stderr)
    for (condition, reason), count in reasons.items():
        print(f"  {condition} rejection: {count} × {reason}", file=sys.stderr)
    print(f"Synthetic direction: {sum(synthetic)}/{len(synthetic)} accepted normal pairs passed", file=sys.stderr)
    if split == "holdout":
        passed = (counts["normal", "rejected"] <= 2 and counts["normal", "flagged"] <= 1
                  and bool(synthetic) and all(synthetic))
        print(f"Holdout smoke test: {'PASS' if passed else 'FAIL'}", file=sys.stderr)
        return 0 if passed else 1
    return 0


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    previews = commands.add_parser("preview", help="write a score-free JPEG next to the manifest")
    previews.add_argument("manifest", type=Path)
    previews.add_argument("pair_id")
    scores = commands.add_parser("score", help="score a reviewed split; write CSV to stdout and counts to stderr")
    scores.add_argument("manifest", type=Path)
    scores.add_argument("split", choices=("tune", "holdout"))
    args = parser.parse_args()
    try:
        manifest = args.manifest.resolve()
        rows = load_manifest(manifest)
        if args.command == "score":
            return score(manifest.parent, rows, args.split)
        row = next((row for row in rows if row["pair_id"] == args.pair_id), None)
        if row is None:
            raise ValueError(f"Unknown pair_id: {args.pair_id!r}.")
        preview(manifest.parent, row)
    except (OSError, ValueError, csv.Error, cv2.error) as error:
        parser.exit(2, f"benchmark: {error}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
