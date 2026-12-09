# QuantumMind scientific methodology review

**Status:** review completed against the uploaded STEW archive and supplied audit outputs on 2026-12-09 UTC. **The recommended k=0 methodology direction was approved by the user on 2026-12-09 UTC. No real-data models were trained.** The approval covers the condition-proxy outcome, all 48 subjects, variable retained epochs with subject-level aggregation, eight-fold subject-grouped evaluation, subject-level inference, restricted parameter-matching claims, a 1 Hz high-pass, removal of the 50 Hz notch, and flatlines-only epoch rejection. Pilot execution and full training remain unapproved; `configs/experiment.yaml` and the training engine remain unchanged.

## Implementation and pilot update — 2026-12-09

Following the subsequent implementation-and-pilot request, the approved 1–45 Hz/no-notch and flatlines-only pipeline is implemented. Actual preprocessing retains 7,052 of 7,200 epochs across all 48 subjects. A separately predeclared eight-subject, two-model pilot completed with 584 real predictions and exact checkpoint replay; full training has not started. `PREPROCESSING_VERIFICATION_REPORT.md`, `PILOT_RESULTS.md`, and `EXPERIMENT_VERIFICATION_REPORT.md` contain current evidence. The review below preserves the pre-implementation findings and approval history; its descriptions of the old engine and pending pilot are historical, not current execution status.

## Evidence and scope

Primary evidence is the uploaded `STEW_Dataset.zip` (54,811,358 bytes; SHA-256 `539aeb2c307b267548278638b2fcba16b205ce107775b7dd5b88f639367bee1d`), all 96 recordings, `ratings.txt`, and outputs from the supplied `stew_dataset_audit.py`. The original audit files were preserved. `dataset_integrity_report.md`, `ARTIFACT_REJECTION_REPORT.md`, and `artifact_epoch_counts.csv` are corrected v2 outputs. The audit's statement that 43 subjects are missing is wrong: its inventory and direct parsing establish 48/48 subjects.

The official [STEW release documentation](https://ieee-dataport.org/open-access/stew-simultaneous-task-eeg-workload-dataset) supports 48 subjects, 14 channels, 128 Hz, 150 seconds, the `subNN_lo/hi.txt` convention, channel order, and recording-level 1–9 ratings. Sampling frequency and units are documentation-derived, not encoded in each TXT file.

## 1. Current protocol

### Implemented engine

- **Outcome:** lo/rest → 0 and hi/SIMKAP task → 1. These are condition labels, currently described as workload-related proxies.
- **Cohort:** 48 subjects, each with both conditions; 14 channels; declared 128 Hz; 19,200 samples per recording.
- **Filtering:** fourth-order 0.5–45 Hz Butterworth plus a 50 Hz notch, zero-phase within each complete recording.
- **Epochs:** non-overlapping 2 s / 256-sample epochs, 75 per recording and 7,200 overall; no artifact rejection currently implemented.
- **Evaluation:** sorted subject IDs, shuffled eight-fold `KFold`, seed 42; 42 training and six held-out subjects per fold. No epoch-random splitting.
- **Calibration:** k=0 only. k=5, 10, and 20 are rejected by configuration validation. Primary Policy 1 and ±150 sensitivity units are undefined.
- **Features:** fold-training-only channel scaling; per-fold supervised EEGNet-8,2 six-dimensional bottleneck, then frozen; training-only latent scaling and Riemannian tangent reference.
- **Comparators:** two 44-trainable-parameter VQCs and a 44-parameter MLP adapter; EEGNet, latent logistic regression, tangent-space logistic regression, and RBF-SVM have different model classes and parameterization.
- **Inference:** exploratory paired Wilcoxon tests on eight fold balanced accuracies with Holm correction.

### Segmentation proposed by the supplied audit, not implemented by the engine

- `_lo`: 0–30 s rest adaptation; 30–34 s buffer; 34–74 s class-0 calibration pool (20 epochs); 74–78 s buffer; 78–150 s test region (36 epochs).
- `_hi`: 0–40 s class-1 calibration pool (20 epochs); 40–78 s buffer; 78–150 s test region (36 epochs).
- Audit artifact screening: demeaning, 1–45 Hz filtering, no notch, confirmed flatline runs of at least 10 identical samples, and maximum absolute filtered-amplitude thresholds in raw units.

These two filter specifications and the engine's k=0 scope must not be silently merged.

## 2. Problems found and dataset evidence

### A. Fixed calibration/test counts are not robust to artifact rejection

Before cleaning, 20 calibration and 36 test epochs per class are arithmetically available for every subject. After applying the audit's rules, feasibility changes drastically:

| Audit screening rule | k=5, both classes | k=10, both classes | k=20, both classes | 36 test epochs, both classes |
|---|---:|---:|---:|---:|
| Confirmed-flatline rejection only | 48/48 | 47/48 | 27/48 | 29/48 |
| Flatline + maximum amplitude ≤100 raw units | 29/48 | 19/48 | 1/48 | 0/48 |
| Flatline + maximum amplitude ≤200 raw units | 40/48 | 34/48 | 1/48 | 1/48 |

**Answer:** the proposed fixed k=20 / 36-test-epoch design is infeasible after the audited artifact rejection. Even k=5 is not universal once amplitude screening is applied. Flatline-only screening is not adequate artifact handling because it ignores large-amplitude and channel-quality defects. Exact per-subject counts and exclusion lists are in `ARTIFACT_REJECTION_REPORT.md`; ineligibility is not a silent subject exclusion.

The dataset has 259 confirmed flatline segments across 39 recordings and substantial amplitude/channel anomalies. The supplied audit flags 25 recordings with interpolation candidates under exploratory variance rules. Thresholds are in raw units (putative µV), with no per-file unit metadata, so a final amplitude threshold needs methodological approval rather than optimization against outcomes.

### B. Labels are condition proxies, not epoch-level subjective workload labels

`_lo` and `_hi` encode rest versus SIMKAP task. They can support **experimental-condition classification**. They do not establish that every epoch has a particular subjective workload rating. The ratings file supplies one ordinal rest and one ordinal task rating per rated subject, after the stage; it supplies no within-recording epoch ratings.

There are 45 rated subjects; 05, 24, and 42 are missing. Task-only thresholding at >4 yields 42 positive versus 3 negative subjects, while rest-only thresholding at >4 yields 1 versus 44. Such severe imbalance does not support a credible primary binary subjective-rating study. Propagating a recording rating to epochs would create weak context labels, not genuine epoch-level measurements, and would inflate the apparent sample size if epochs were treated as independent.

### C. Missing ratings need outcome-specific handling

Never impute or fabricate ratings. For the recommended condition-proxy study, retain all 48 subjects and use ratings only as descriptive metadata. For a separately approved rating-dependent analysis, use a 45-subject complete-case cohort, explicitly report subjects 05/24/42 as excluded for missing ratings, and discuss complete-case selection bias. Do not remove them from the condition study merely because ratings are unavailable.

### D. Eight folds are subject-independent; the current code is not LOSO

The current eight-fold evaluation is scientifically compatible with subject-independent classification because each test subject is absent from training. It is **not leave-one-subject-out (LOSO)**: the splitter and audit assert eight folds, 42 training subjects, and six test subjects. LOSO would require 48 folds with 47 training subjects and one test subject, corresponding changes to audit expectations, roughly six times the fold count, and a prespecified reason for the added computation. LOSO is a valid sensitivity analysis, not inherently less biased or automatically preferable.

### E. Learned preprocessing is mostly leakage-safe, but artifact policy is unresolved

Leakage-safe aspects in the current engine:

- Filtering is performed independently within each recording and learns no cross-subject parameters.
- Channel scaling, latent scaling, EEGNet/backbone fitting, tangent-space reference estimation, scalers, and classifiers use training subjects only.
- Subject-wise folds prevent test epochs from entering fitting.
- SVC probability calibration uses training epochs only. Its internal calibration is not subject-grouped, which is not test leakage but is unsuitable if well-calibrated subject-independent probabilities are a primary endpoint.

Unresolved leakage/scientific risks:

- Any artifact threshold, channel-repair rule, feature selector, or hyperparameter estimated from all subjects would leak test information. Fix rules a priori or fit them within training folds.
- Per-recording unsupervised operations on a held-out recording can be acceptable for offline deployment, but their exact deployment assumptions must be declared. No held-out subject calibration is permitted in k=0.
- Test folds must not choose between the 0.5/1 Hz high-pass, notch, amplitude threshold, ICA/ASR, epoch rule, or model. Those choices require approval or nested training-only validation.
- Zero-phase filtering uses future samples within a recording and is appropriate only for the declared offline setting, not real-time causal inference.
- Current fold-level Wilcoxon comparisons have overlapping training sets and dependent epoch observations. Holm correction does not repair that dependence.

### F. Parameter matching is valid only in a narrow sense

The quantum adapters each have 44 trainable values (31 shared + 13 adaptive), and the MLP adapter has 44. This is a valid arithmetic match of directly optimized adapter parameters. It does **not** establish equal model capacity, equal optimization difficulty, equal inductive bias, equal total pretrained parameters, or a fair quantum-versus-classical resource comparison. The shared frozen EEGNet has 2,109 additional parameters. Riemannian logistic regression has 106 coefficients, LogReg-6D has 7, EEGNet is end-to-end, and the SVM has learned support vectors rather than a comparable fixed parameter count.

At k=0 both “shared” and “adaptive” quantum groups are optimized on training subjects; these labels do not represent held-out adaptation. The defensible claim is **parameter-count-matched adapters**, not a parameter-matched seven-model study. Independent verification should report counts, included/excluded backbone parameters, circuit resources, optimization budgets, and all fitted preprocessing parameters.

### G. There is no existing quantum-kernel methodology

The repository implements variational quantum circuits, not a quantum kernel or quantum-kernel SVM. Therefore no “existing quantum kernel methodology” can be validated for STEW. Adding one would be a new model and protocol requiring separate approval. A valid future design would fit all scaling and kernel-learning choices on training subjects, compute test kernels only against training data, preserve subject-separated inner validation, and report simulation cost and noise assumptions. It should not be added merely to strengthen a quantum-advantage narrative; no quantum advantage is claimed.

## 3. Alternatives, pros, and cons

| Alternative | Advantages | Disadvantages |
|---|---|---|
| **A. k=0 condition-proxy study with variable retained epochs** | Keeps the approved scope, can retain all eligible subjects, avoids filling quotas, and uses all prespecified clean data | Unequal epochs per subject; requires subject-level aggregation and a fixed artifact rule |
| **B. Fixed k≤5 after flatline-only screening** | Arithmetic availability for all 48 and simple calibration bookkeeping | Does not remove amplitude/channel artifacts; conflicts with the approved k=0 scope; calibration policy still undefined |
| **C. Artifact repair (bad-channel interpolation, ICA/ASR)** | May retain more epochs and reduce quota failures | Fourteen channels and 150 s recordings limit ICA stability; repair can distort EEG and must be validated without test-driven tuning |
| **D. Complete-case fixed k=20/36 design** | Simple balanced epoch counts | Audited thresholds leave 0–1 eligible subjects for parts of the design; severe selection bias and not scientifically viable |
| **E. Subject-specific quotas** | Maximizes each subject's usable data | Different estimands/cohorts and easy selective-reporting risk; needs strong prespecification |
| **F. Rating-derived secondary study** | Directly uses self-report metadata | Only 45 subjects, recording-level weak labels, severe imbalance for obvious thresholds, and no epoch-level ground truth |
| **G. LOSO sensitivity analysis** | Maximizes training cohort per fold and gives one prediction set per subject | About 48 backbone/fold fits per model, higher compute, and no automatic statistical superiority |

## 4. Recommended protocol — direction approved; execution details pending

**Direction approved on 2026-12-09:** items 1–9 are adopted at the methodology level, with item 5 restricted to the user's flatlines-only choice. The **1 Hz high-pass is approved**, the **50 Hz notch is approved for removal**, and **flatlines-only rejection is approved**; item 10 remains a gate rather than approval to execute a pilot. No training has started.

1. **Primary estimand:** rest versus SIMKAP task, explicitly an experimental-condition proxy for workload. Keep subjective ratings as secondary descriptive metadata, not epoch labels.
2. **Cohort:** all 48 subjects for the condition study. Do not exclude 05/24/42 for missing ratings. Report any signal-quality exclusions and reasons before fitting; do not silently drop subjects.
3. **Adaptation:** retain k=0. Do not implement k=5/10/20 or ±150 sensitivity until their policies and units are defined and separately approved.
4. **Segmentation:** retain non-overlapping 2 s epochs. Prefer all epochs surviving one prespecified artifact rule over forcing 20/36 quotas. Aggregate metrics per subject so subjects with more clean epochs do not dominate.
5. **Artifact handling — flatlines only approved 2026-12-09:** reject 2 s epochs overlapping confirmed raw flatline runs of at least 10 identical samples. Use the same rule for all subjects and both conditions, retain variable surviving epoch counts, and do not force fixed quotas. No amplitude threshold, bad-channel repair, interpolation, ICA, or ASR is approved. Retain all 48 subjects as supported by the supplied audit; disclose retained counts and stop for review rather than silently exclude a subject if either class has no retained epochs. This is limited screening, not comprehensive artifact removal: amplitude and bad-channel artifacts remain and must be reported as limitations.
6. **Evaluation:** retain the fixed eight-fold subject-grouped primary analysis for feasible computation. Generate out-of-fold predictions for every subject. Optionally add LOSO as a prespecified sensitivity analysis, not a second result to cherry-pick.
7. **Preprocessing:** fit every learned transformation on training subjects only. Keep the current training-fold backbone unless original pretrained weights and provenance are supplied. Use the approved 1 Hz high-pass with no 50 Hz notch when execution is later authorized; report residual line noise through signal-quality review.
8. **Metrics:** balanced accuracy, macro-F1, sensitivity, specificity, ROC-AUC where valid, and confusion matrices, plus per-subject results and exclusions. Use subjects as the inferential units; derive uncertainty from subject-level resampling or another reviewed method rather than treating epochs or overlapping CV folds as independent.
9. **Comparisons:** describe only the three adapters as trainable-parameter-count matched. Report the backbone and all model/resource differences. Keep the two VQCs as simulator-based circuits; do not introduce a quantum kernel in this study without a new approval.
10. **Pilot gate:** after approval, run a small predeclared real-data pilot with one classical and one quantum model, verify artifacts and reproduction, and obtain approval before full training.

## 5. Exact unresolved decisions requiring approval

The 2026-12-09 direction approval resolves the primary outcome, k=0-only adaptation, all-48-subject cohort, variable retained epochs with subject-level aggregation, eight-fold subject-grouped primary evaluation, subject-level inference, restricted parameter-matching claims, and VQC-only scope. Subsequent decisions approve a **1 Hz high-pass**, **removal of the 50 Hz notch**, and **flatlines-only rejection** as defined above. None of these decisions authorizes execution.

1. **Resolved 2026-12-09:** remove the 50 Hz notch, matching the supplied audit. Residual line noise is reported through signal-quality review instead of an additional filter.
2. **Resolved 2026-12-09:** flatlines-only rejection, with no amplitude-based rejection or channel repair. Residual artifacts remain a declared study limitation; no fixed retention quota is imposed.
3. Is a specific predeclared **pilot execution** approved? Its models, folds, budgets, retention checks, and stopping criteria must be presented before execution approval.
4. After pilot review, is **full training** approved?

Training remains blocked pending a predeclared pilot and explicit pilot-execution approval. Full training requires a separate approval after pilot review. Code and execution configuration remain unchanged.
