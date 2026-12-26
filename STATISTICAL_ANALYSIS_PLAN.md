# QuantumMind subject-level statistical analysis plan (APPROVED WITH AMENDMENTS 2026-12-26 — not implemented)

Proposed 2026-12-26 UTC, before any full-study result exists, and approved by the user the same day with the amendments recorded below (three seeds, training-only adequacy check, three headline metrics, revised primary comparison family, two separate cohorts, verification before any retraining). It replaces the fold-level Wilcoxon analysis currently in `backend/evaluation/metrics.py`, which has not yet been changed. The plan is frozen except for the definition of the strict sensitivity cohort (section 10), which is still open; any later deviation must be reported. Approval of this plan does not authorize training.

## Design recap (already approved)

48 subjects, eight subject-grouped folds (42 train / 6 test, `KFold(8, shuffle=True, random_state=42)` on sorted IDs), k=0, condition-proxy labels, flatlines-only rejection, variable epoch counts. Every subject is held out exactly once.

## 1. Experimental unit

The subject. For each model and subject, one value per metric, computed from that subject's held-out epoch predictions only. Epochs and folds are never treated as independent observations. n = 48.

- Headline metrics (user amendment 2026-12-26), all per subject: balanced accuracy at threshold 0.5, macro-F1 at threshold 0.5, and ROC-AUC from the predicted probabilities.
- Balanced accuracy is the single confirmatory metric; macro-F1 and ROC-AUC are reported beside it for every model with estimates and intervals.
- Supporting descriptive outputs: per-subject sensitivity (hi), specificity (lo) and confusion matrices.
- Multiple recordings and epochs from one person are never counted as independent participants.
- Model-level summary: unweighted mean across subjects (each subject counts once, whatever its epoch count), with SD, median, IQR, minimum and maximum.

## 2. Paired comparison methodology

For models A and B, the paired difference d_s = metric_A(s) − metric_B(s) on the same subject, same fold, same held-out epochs. Comparisons are fixed in advance:

Primary family (3 comparisons, confirmatory):

1. QM-AdapNet-Lite vs MLP-Adapter-44 — quantum vs classical adapter with the same 44 parameters on the same frozen backbone.
2. QM-AdapNet-Lite vs Unentangled-VQC — effect of entanglement at 44 parameters.
3. QM-AdapNet-Lite vs RBF-SVM-TS — quantum adapter vs the strong classical benchmark (user amendment 2026-12-26). This comparison is not parameter-matched and uses different features (tangent space rather than the frozen backbone); it is reported with that caveat.

Secondary family (3 comparisons, exploratory): QM-AdapNet-Lite vs LogReg-6D, vs Riemannian-TS-LogReg, vs EEGNet-EndToEnd. LogReg-6D moved here from the primary family when RBF-SVM-TS replaced it. All seven models are still trained, evaluated and reported.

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

Holm step-down, applied separately within each family: 3 primary, 3 secondary, 7 chance tests. Only the primary family supports confirmatory statements. Wilcoxon tests with Holm–Bonferroni correction are run on balanced accuracy only. Macro-F1 and ROC-AUC are reported with estimates and paired-bootstrap intervals, and sensitivity and specificity descriptively, without p-values.

## 7. Random seeds

- Fold partition: seed 42, fixed, never varied.
- Neural training repetitions: three base seeds, 42, 43 and 44 (user-selected 2026-12-26). Retaining the proposed fold-offset convention, the actual training seed is base seed + zero-based fold index; record both values for each run.
- Bootstrap and permutation RNG: 42.
- Three repetitions apply to the stochastic (neural and quantum) models; deterministic classical baselines are fitted once per fold. Each subject's metric is averaged over repetitions before any test and the between-seed SD is reported. Repetitions are not independent experimental units. This roughly triples neural compute; execution approval is still pending.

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

## 10. Cohorts (user amendment 2026-12-26)

Two cohorts are analysed and reported separately. Their results are never pooled, averaged, or placed in one table without a cohort label, and no statistic is computed across them.

- Policy 1 (primary, confirmatory): all 48 subjects under the approved flatlines-only rule. Every confirmatory statement comes from this cohort.
- Strict ±150 sensitivity cohort (exploratory): requested by the user as 42 subjects. This cohort is NOT YET DEFINED in the project. The specification never stated what ±150 measures, and the 42-subject count has not been reproduced from the data: the existing audit tabulated only 50, 100 and 200 raw-unit thresholds on filtered amplitude, under a different retention criterion. Before it can be run, the rule must be fixed in writing (quantity thresholded, units, whether it is applied to raw or filtered signal, whether it rejects epochs or whole subjects, and the minimum a subject needs to stay in). The cohort membership is then derived from the data by that rule and reported as found, whether or not it equals 42; it is never adjusted to reach a target count. This supersedes the earlier exclusion of ±150 studies only once that definition is approved.
- The sensitivity cohort reuses the same folds, seeds, models and tests, restricted to its subjects, and carries no confirmatory weight.

## 11. Order of work (user amendment 2026-12-26)

1. No immediate retraining. First re-verify the dataset (hashes, manifest, 48 subjects, 96 recordings), the backend service and all seven model implementations (parameter counts, gradients, tests).
2. Then predeclare and run the training-only 30-epoch adequacy check.
3. Then implement the subject-level statistics script and request separate approval for the full study.

Original results, configurations, logs and the pilot artifacts are preserved unchanged. No accuracy figure is written that was not computed from saved predictions, and no quantum-superiority claim is made without evidence.

## Decisions needed

1. Open: the exact definition of the strict ±150 sensitivity cohort (section 10).
2. Resolved: three training base seeds (42, 43, 44).
3. Resolved: training-only, 30-epoch adequacy check before the full study, after verification and predeclaration.
4. Resolved: headline metrics, primary comparison family, Wilcoxon with Holm–Bonferroni, 10,000-resample paired bootstrap, 48 subjects as the independent units, eight subject-grouped folds.
