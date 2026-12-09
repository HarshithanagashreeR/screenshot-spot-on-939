# QuantumMind preprocessing verification report

Verified against the actual uploaded STEW recordings on 2026-12-09 UTC. No full experiment was run.

## Approved and implemented protocol

- 48 subjects, 96 original recordings, 19,200 samples × 14 channels each; documented 128 Hz.
- Channel order: AF3, F7, F3, FC5, T7, P7, O1, O2, P8, T8, FC6, F4, F8, AF4.
- Per-recording demeaning followed by fourth-order zero-phase Butterworth 1–45 Hz filtering; no notch. Offline only.
- Deterministic nonoverlapping 256-sample epochs from sample zero. Reject every epoch overlapping a confirmed raw per-channel run of at least 10 identical samples, including runs spanning epoch boundaries.
- No amplitude rejection, channel interpolation, ICA/ASR, fabricated labels, fixed quotas, duplicated epochs, or held-out calibration.
- Labels are lo/rest=0 and hi/SIMKAP=1 experimental-condition proxies. Missing ratings 05/24/42 remain missing; all 48 subjects retained.
- Quality checks report each channel standard deviation, peak-to-peak amplitude, zero variance and flatline runs, without unapproved repair.
- Population channel scaling, latent scaling, EEGNet fitting, tangent reference and classifiers fit only on training subjects. Eight-fold subject-grouped partitioning remains the production protocol; the pilot uses a separately declared single subject-wise split.

## Actual validation

- Original epochs: 7,200; rejected: 148; usable: 7,052.
- Usable class counts: lo=3,525; hi=3,527. All 48 subjects retain both classes.
- All imported source hashes matched, including manifest and ratings; raw files unchanged. Dataset fingerprint: `7de80abb9401466c908b6b005aead34076e5f77c136c959578bd1c27b25020ef`.
- Original ZIP SHA-256: `539aeb2c307b267548278638b2fcba16b205ce107775b7dd5b88f639367bee1d`.
- Per-recording runs, rejected original indices, channel checks and retained indices are in preprocessing-summary.json. Every subject has calibration_k=0, calibration availability "not applicable", and test availability true.

## Actual per-subject summary

| Subject | Original | Rejected | Usable | lo | hi | Test available | Rating available |
|---|---:|---:|---:|---:|---:|---|---|
| 01 | 150 | 8 | 142 | 73 | 69 | yes | yes |
| 02 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 03 | 150 | 2 | 148 | 73 | 75 | yes | yes |
| 04 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 05 | 150 | 1 | 149 | 75 | 74 | yes | no |
| 06 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 07 | 150 | 1 | 149 | 75 | 74 | yes | yes |
| 08 | 150 | 5 | 145 | 71 | 74 | yes | yes |
| 09 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 10 | 150 | 4 | 146 | 71 | 75 | yes | yes |
| 11 | 150 | 1 | 149 | 75 | 74 | yes | yes |
| 12 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 13 | 150 | 5 | 145 | 73 | 72 | yes | yes |
| 14 | 150 | 3 | 147 | 74 | 73 | yes | yes |
| 15 | 150 | 8 | 142 | 68 | 74 | yes | yes |
| 16 | 150 | 1 | 149 | 74 | 75 | yes | yes |
| 17 | 150 | 1 | 149 | 74 | 75 | yes | yes |
| 18 | 150 | 25 | 125 | 50 | 75 | yes | yes |
| 19 | 150 | 1 | 149 | 74 | 75 | yes | yes |
| 20 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 21 | 150 | 3 | 147 | 72 | 75 | yes | yes |
| 22 | 150 | 3 | 147 | 74 | 73 | yes | yes |
| 23 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 24 | 150 | 0 | 150 | 75 | 75 | yes | no |
| 25 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 26 | 150 | 10 | 140 | 74 | 66 | yes | yes |
| 27 | 150 | 4 | 146 | 71 | 75 | yes | yes |
| 28 | 150 | 1 | 149 | 75 | 74 | yes | yes |
| 29 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 30 | 150 | 4 | 146 | 72 | 74 | yes | yes |
| 31 | 150 | 1 | 149 | 75 | 74 | yes | yes |
| 32 | 150 | 2 | 148 | 75 | 73 | yes | yes |
| 33 | 150 | 16 | 134 | 75 | 59 | yes | yes |
| 34 | 150 | 17 | 133 | 75 | 58 | yes | yes |
| 35 | 150 | 4 | 146 | 75 | 71 | yes | yes |
| 36 | 150 | 2 | 148 | 73 | 75 | yes | yes |
| 37 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 38 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 39 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 40 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 41 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 42 | 150 | 3 | 147 | 72 | 75 | yes | no |
| 43 | 150 | 1 | 149 | 74 | 75 | yes | yes |
| 44 | 150 | 10 | 140 | 69 | 71 | yes | yes |
| 45 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 46 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 47 | 150 | 0 | 150 | 75 | 75 | yes | yes |
| 48 | 150 | 1 | 149 | 74 | 75 | yes | yes |

All rejections above have the sole reason `confirmed_raw_flatline_at_least_10_samples`; counts are unique rejected epochs, not the number of channel runs. Subject-level CSV also records reason counts and calibration/test availability.

## Automated tests and independent pilot checks

Command: `PYTHONDONTWRITEBYTECODE=1 /tmp/quantummind-venv/bin/python -m pytest backend/tests -q`

Actual output: `60 passed, 3 warnings in 57.70s`.

Eleven new tests cover deterministic shapes, exact 10-sample versus 9-sample boundaries, cross-epoch runs, no amplitude rejection, descriptive channel quality, approved filter/notch/rate, channel ordering, missing ratings and k=0 availability. Existing tests cover disjoint 42/6 subject folds, training-only tangent reference, seven actual model implementations, and checkpoint reproduction on labeled synthetic fixtures; those synthetic results are not STEW results.

Initial regression attempt: 59 passed, 1 failed because the synthetic API fixture contained 256 samples but production now requires 19,200. Fixed by an explicit test-only configuration override; production validation was not relaxed. Full suite rerun passed.

Independent real-pilot verification matched checkpoint channel means/stds to training-only epochs, latent means/stds to training-only embeddings, and tangent reference to training-only covariance fitting. Saved CSV predictions match NPZ arrays, saved metrics recompute exactly, and both model checkpoints replay with maximum absolute error 0.

## Remaining limitations

Flatline-only rejection is limited screening, not comprehensive artifact cleaning. Large-amplitude, bad-channel and residual line-noise artifacts remain. Sampling rate, channel order and physical units are documentation-derived rather than encoded in TXT headers. Zero-phase filtering uses future samples within each recording and is not a real-time causal deployment claim. Variable retained epochs are reported and subject metrics receive equal weighting. Original pretrained backbone weights/provenance remain absent; the pilot trains its own backbone on training subjects only.

The runtime dataset copy is temporary under /tmp/quantummind-runtime; reimport the uploaded original ZIP on a protected persistent Python-service volume for future runs. Raw EEG is not in Git or the result bundle.
