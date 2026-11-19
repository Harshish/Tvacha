# Tvacha: local repeatability benchmark

**Question:** Can one person retake a cheek photo without the engine mistaking capture variation for a visible difference? This is a software smoke test, not a clinical measure or a claim that the score detects real skin changes.

## 1. Set up

```sh
uv venv --python 3.12
uv pip install -r requirements.txt
.venv/bin/python -m unittest -v
```

Make a private folder **outside this repo**, on encrypted storage with no cloud sync. Keep the photos, CSVs, and previews together there. The tool never uploads or changes the source photos. Use only your own photos for this step; no volunteer collection.

## 2. Capture and record

- Capture six short sessions across different days. In each session make three independent normal pairs: take a baseline, put the phone down, move away, reset, and retake minutes later. Use fresh photos for each normal pair.
- Hold the phone, camera/lens mode, position, distance, neutral pose, and diffuse light as constant as you can. Turn off filters and retouching. Compare the same cheek and the same visible patch each time. Restart the baseline if you change phones.
- Take separate challenge pairs, changing just one thing: light, angle, or distance. Record that condition before reviewing. Challenge pairs never count toward the nine normal holdout pairs.
- Use sRGB JPEG or PNG at full size. If the phone exports HEIC, save a JPEG or PNG copy locally before marking coordinates. Keep orientation consistent with the image as displayed. Do not resize the file after marking it.
- Copy `pairs.example.csv` to `tune.csv` (sessions 1–3) and `holdout.csv` (sessions 4–6) in your private folder. Replace the examples. Use relative image paths and distinct session files; do not copy or reuse capture files between splits.

## 3. Mark and review before scoring

For each candidate usable pair, use an image editor that shows native pixel coordinates (origin at top left). Mark the same three stable landmarks in the same order in both photos, such as the two outer eye corners and the base of the nose. Enter `x,y x,y x,y` in the two points columns. Mark the baseline's patch as `x,y,width,height`. The comparison ring extends half a patch width/height outward on each side; pick a patch with unobstructed surrounding cheek skin, not eyes, lips, facial hair, or background.

```sh
.venv/bin/python benchmark.py preview /path/to/private/tune.csv s1-01
```

Open the JPEG path it prints. The preview contains the original pair and, if all geometry was supplied, aligned cheek close-ups. Check blur in the original files at full size. Record `accept`, `reject`, or `unsure` in `review` **before** seeing the score. Reject blur, glare or shadow over the patch, or poor alignment. `unsure` counts as not comparable. A rejected/unsure pair needs a reason; it can leave coordinates blank. If coordinates prevent a preview, fix them or clear them to get just the original side-by-side view. Inspect and record all reviews for the current split before scoring; leave the holdout alone until the rules are frozen.

## 4. Score and decide

```sh
umask 077
.venv/bin/python benchmark.py score /path/to/private/tune.csv tune > /path/to/private/tune-results.csv
# Freeze capture, marking, review and comparison rules before opening the holdout.
.venv/bin/python benchmark.py score /path/to/private/holdout.csv holdout > /path/to/private/holdout-results.csv
```

For accepted pairs the score is median surrounding L\* minus median patch L\*, using the same aligned crop. The CSV gives both scores and the signed retake-minus-baseline delta. An absolute delta of **3 L\*** or more flags a difference. `no_detectable_change` only means the delta is below that cutoff. The synthetic software check darkens the baseline patch in Lab by 2, 4, then 6 L\* points and checks that its contrast score increases at each step.

The CLI prints counts and reasons to the terminal. A holdout pass requires **at most 2 of 9 normal pairs rejected**, **at most 1 false flag among the accepted normal pairs**, and all reported synthetic direction checks to pass. Exit codes: `0` completed (pass for holdout), `1` completed but holdout failed, `2` invalid input or processing error. Keep order and split discipline yourself; the tool cannot prove when a review was made.

In the private readout, record the normal rejection and false-flag counts, which challenges were accepted or flagged, synthetic results, and representative pair IDs and failure reasons. If many pairs are rejected, fix capture or alignment. If accepted normal pairs flag, inspect lighting and the metric. If you change the rules after seeing holdout results, test again on fresh sessions. A pass only earns a separate decision about a consenting adult volunteer repeatability pilot; no app, recruitment, upload, or training is part of this benchmark.
