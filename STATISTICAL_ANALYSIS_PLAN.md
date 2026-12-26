# QuantumMind subject-level statistical analysis plan (PROPOSED — not approved, not implemented)

Proposed 2026-12-26 UTC, before any full-study result exists. It would replace the fold-level Wilcoxon analysis currently in `backend/evaluation/metrics.py`. Nothing here is in force until approved; after approval it is frozen and any deviation must be reported.

## Design recap (already approved)

48 subjects, eight subject-grouped folds (42 train / 6 test, `KFold(8, shuffle=True, random_state=42)` on sorted IDs), k=0, condition-proxy labels, flatlines-only rejection, variable epoch counts. Every subject is held out exactly once.

## 1. Experimental unit

The subject. For each model and subject, one value per metric, computed from that subject's held-out epoch predictions only. Epochs and folds are never treated as independent observations. n = 48.

- Primary metric: per-subject balanced accuracy at threshold 0.5.
- Secondary metrics: per-subject ROC-AUC, macro-F1, sensitivity (hi), specificity (lo).
- Model-level summary: unweighted mean across subjects (each subject counts once, whatever its epoch count), with SD, median, IQR, minimum and maximum.

## 2. Paired comparison methodology

For models A and B, the paired difference d_s = metric_A(s) − metric_B(s) on the same subject, same fold, same held-out epochs. Comparisons are fixed in advance:

Primary family (3 comparisons, confirmatory):

1. QM-AdapNet-Lite vs MLP-Adapter-44 — quantum vs classical adapter with the same 44 parameters on the same frozen backbone.
2. QM-AdapNet-Lite vs Unentangled-VQC — effect of entanglement at 44 parameters.
3. QM-AdapNet-Lite vs LogReg-6D — quantum adapter vs a linear classifier on the same six features.

Secondary family (3 comparisons, exploratory; not parameter-matched): QM-AdapNet-Lite vs Riemannian-TS-LogReg, vs RBF-SVM-TS, vs EEGNet-EndToEnd.

Chance family (7 tests): each model's per-subject balanced accuracy against 0.5.

## 3. Statistical test

- Main test: two-sided exact/normal-approximation Wilcoxon signed-rank test on the 48 paired differences (zeros handled with the Pratt method). For the chance family, the same test on (balanced accuracy − 0.5).
- Sensitivity test 1: two-sided paired sign-flip permutation test on the mean difference, 100,000 permutations, RNG seed 42.
- Sensitivity test 2 (dependence within folds): the six subjects of a fold are scored by the same trained model, so they are not fully independent. Repeat the sign-flip test flipping signs per fold (all 2^8 = 256 assignments, exact) on fold-mean differences. With eight folds the smallest possible two-sided p is 2/256 ≈ 0.0078; this is reported as a robustness check, not as the primary result.
- Significance level: 0.05, two-sided, after correction.
- Non-significance is reported as "no evidence of a difference", never as equivalence.

## 4. Effect size

- Mean and median paired difference in balanced accuracy, in percentage points.
- Matched-pairs rank-biserial correlation (from the Wilcoxon rank sums).
- Standardised mean difference d_z = mean(d) / SD(d), secondary.
- Number of subjects favouring A, favouring B, and tied.

## 5. Confidence intervals

- 95% bias-corrected and accelerated bootstrap intervals, resampling subjects, 10,000 resamples, RNG seed 42, for: each model's subject-mean of every metric, and the mean paired difference of every predeclared comparison.
- Sensitivity: 95% fold-cluster bootstrap (resampling the eight folds) for the same quantities, labelled as coarse because there are only eight clusters.
- Primary-family intervals are also reported at the Holm-compatible Bonferroni level (98.33%).

## 6. Multiple-comparison correction

Holm step-down, applied separately within each family: 3 primary, 3 secondary, 7 chance tests. Only the primary family supports confirmatory statements. Secondary metrics (AUC, macro-F1, sensitivity, specificity) are descriptive: estimates and intervals only, no p-values.

## 7. Random seeds

- Fold partition: seed 42, fixed, never varied.
- Neural training repetitions: three base seeds, 42, 43 and 44 (user-selected 2026-12-26). Retaining the proposed fold-offset convention, the actual training seed is base seed + zero-based fold index; record both values for each run.
- Bootstrap and permutation RNG: 42.
- Seed-count decision resolved: use three repetitions for the neural models. The proposed aggregation remains to average each subject's metric over repetitions before any test and report the between-seed SD. Repetitions are not independent experimental units. This roughly triples neural compute; the remaining plan amendments and execution approval are still pending.

## 8. Subject-level variability

- Report the full per-subject table for every model and metric, plus distribution plots and the proportion of subjects above 0.5.
- Report between-subject SD and IQR alongside every mean; never report a pooled-epoch metric as the headline.
- All inference is on within-subject paired differences, which removes each subject's overall difficulty.
- Unweighted subject means; a sensitivity table weighted by epoch count is descriptive only.
- No subject is excluded for poor performance, missing rating (05, 24, 42) or low epoch count. A metric that is undefined for a subject is reported as undefined and that subject is dropped from that metric's pairs only, with the count stated.
- If a fold-model run fails, its six subjects are missing for that model; affected comparisons use complete pairs, the failure is reported, and nothing is imputed or rerun with changed settings.

## 9. Safeguards

- Pre-full-study step selected by the user on 2026-12-26: a training-only adequacy check at 30 epochs, once this plan is settled. Use training subjects only; do not touch held-out subjects or their data. Predeclare the check's subject split, model scope, seeds and adequacy criteria before execution. This choice does not authorize immediate training or the full study.
- Hyperparameters, epochs and threshold are fixed before execution; no early stopping, no checkpoint selection, no tuning on held-out subjects. The final-epoch checkpoint is evaluated.
- All statistics are computed from saved predictions by a script that does not import the training code, and are regenerated from the saved files in the verification step.
- Unfavourable and null results are reported in full.
- No power analysis is claimed: the pilot (two test subjects) gives no usable variance estimate. With n = 48 small differences may go undetected; this is stated as a limitation.
- Claims are limited to condition-proxy labels (rest vs SIMKAP), a noiseless simulator and STEW; no quantum-advantage claim.

## Decisions needed

1. Approve, amend or reject this plan.
2. Resolved: three neural training base seeds (42, 43, 44). The fold-offset and aggregation conventions above remain part of the proposed plan pending its final approval.
3. Resolved: perform a training-only, 30-epoch adequacy check before the full study, once the plan is settled and the check is predeclared.
