# Segmentation protocol review — proposed, not adopted

## Current implemented segmentation

Each complete 150 s recording is filtered independently, then divided into 75 non-overlapping 2 s / 256-sample epochs. No overlap, incomplete tail, artifact rejection, calibration window, or fixed test region is implemented. The engine uses 0.5–45 Hz bandpass plus 50 Hz notch.

## Supplied audit segmentation

- lo: adaptation 0–30 s; buffer 30–34 s; calibration 34–74 s (20 epochs); buffer 74–78 s; test 78–150 s (36 epochs).
- hi: calibration 0–40 s (20 epochs); buffer 40–78 s; test 78–150 s (36 epochs).
- Audit filtering differs: 1–45 Hz and no notch.

## Empirical finding

The fixed quotas are not robust to cleaning. Flatline-only screening leaves both 36-epoch test regions for 29/48 subjects. The 100-unit rule leaves them for 0/48; the 200-unit rule leaves them for 1/48. k=20 is supported by 27/48 with flatline-only screening and 1/48 under either amplitude rule. See `ARTIFACT_REJECTION_REPORT.md` and `artifact_epoch_counts.csv`.

## Recommended alternative

Pending approval:

1. Keep non-overlapping 2 s epochs aligned to recording onset.
2. Retain k=0; do not create calibration windows.
3. Apply one approved artifact rule consistently across subjects and folds.
4. Use all surviving epochs instead of duplicating epochs or forcing 36 per class.
5. Save every epoch's recording, onset, rejection reason, and inclusion status before training.
6. Require both classes and a prespecified minimum number of clean epochs per subject; report failures rather than repairing quotas selectively.
7. Compute metrics per held-out subject, then aggregate subjects equally.
8. Fix high-pass, notch, amplitude thresholds, channel handling, and minimum retention before seeing model results.

No segmentation code or configuration was changed by this review.
