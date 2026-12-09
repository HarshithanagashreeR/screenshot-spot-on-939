# Labeling protocol — proposed, not adopted

## Recommended primary outcome

Use `lo → 0` for resting and `hi → 1` for SIMKAP multitasking. Name the outcome **rest-versus-task experimental-condition proxy for cognitive workload**. Do not describe it as a direct epoch-level subjective workload rating.

All 48 subjects have both recordings and remain eligible for this outcome, including subjects 05, 24, and 42. Their EEG files are not missing.

## Ratings policy

`ratings.txt` contains recording-level ordinal 1–9 self-reports for 45 subjects. Preserve the original values and SHA-256; treat them as descriptive or as a separately approved weak-label outcome. Never create epoch-specific ratings, interpolate missing ratings, or treat propagated ratings as independent epoch observations.

For any rating-dependent analysis:

- use only the 45 complete-case subjects;
- list 05, 24, and 42 as excluded specifically for missing ratings;
- report the ordinal scale and recording-level granularity;
- assess class balance before choosing an outcome;
- keep subject-level splitting and inference;
- disclose that applying a recording rating to epochs produces weak context labels.

The observed task-only >4 split (42 versus 3) and rest-only >4 split (1 versus 44) are not recommended primary outcomes.

## Prohibited practices

- No rating imputation or synthetic labels.
- No threshold selected using held-out performance.
- No mixing of condition and rating outcomes in one metric.
- No removal of unfavorable subjects or results.
- No claim of quantum advantage or subjective-workload validity from condition accuracy alone.

This proposal awaits approval and does not modify `configs/experiment.yaml`.
