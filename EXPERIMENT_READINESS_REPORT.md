# QuantumMind experiment readiness — 2026-12-09

## Ready

- Original STEW ZIP import validates all 48 subjects, 96 recordings, 14 channels, 19,200 samples, ratings, and SHA-256 hashes.
- Raw data can be imported to the Python service's private `QUANTUMMIND_DATA_DIR`; the current sandbox copy is under `/tmp/quantummind-runtime` and is temporary.
- The dataset status API reports availability and the frontend displays integrity and label provenance.
- Seven model implementations and synthetic software tests exist; no real-data model result is claimed.

## Approved methodology direction — 2026-12-09

**Implementation update:** the approved filter and flatlines-only rule are now implemented; actual preprocessing and the predeclared pilot have completed. The bullets below describe their original approval scope. Read `PREPROCESSING_VERIFICATION_REPORT.md`, `PILOT_RESULTS.md`, and `EXPERIMENT_VERIFICATION_REPORT.md` for current execution evidence. No full experiment has started.

- Primary outcome is the lo/hi experimental-condition proxy, not subjective rating classification.
- Retain all 48 subjects, including 05/24/42; missing ratings remain descriptive-metadata limitations only.
- k=0 only; calibration and ±150 sensitivity studies remain excluded.
- Use variable counts of prespecified clean epochs with subject-level aggregation, not fixed 36-epoch test quotas.
- Retain eight-fold subject-grouped primary evaluation and subject-level statistical inference; LOSO requires separate sensitivity-analysis approval.
- Restrict parameter-count matching to the three 44-parameter adapters and disclose the backbone; no quantum-kernel model is approved.
- Use a 1 Hz high-pass, matching the supplied audit; this is a protocol decision only and has not yet been implemented in the execution configuration.
- Remove the 50 Hz notch, matching the supplied audit; residual line noise is reported through signal-quality review. This is a protocol decision only and has not yet been implemented in the execution configuration.
- Flatlines-only rejection: drop 2 s epochs overlapping confirmed raw flatline runs of at least 10 identical samples; retain variable counts and all 48 subjects. No amplitude-based rejection or channel repair is approved. Residual amplitude and bad-channel artifacts remain limitations. Code and execution configuration are unchanged.

## Not ready: approval required

- Review of the actual completed pilot and separate full-training approval.
- A predeclared subject-level statistical/uncertainty plan; the old exploratory fold-level Wilcoxon implementation is not sufficient.

Read `METHODOLOGY_REVIEW.md` for evidence and recommendations. The supplied fixed k=20/36 segmentation is not feasible after its strict artifact rules.

## Missing external inputs

- Original pretrained EEGNet weights and verifiable provenance remain unavailable. The implemented alternative trains and freezes EEGNet within each training fold.
- A persistent, protected Python service volume is required outside this temporary sandbox. Raw EEG must never be committed to GitHub.

## Execution status

**The real-data pilot completed with two model evaluations and 584 predictions.** Both checkpoints replay exactly; actual results are preserved, including the quantum model's poorer performance. No full experiment was run and no full-study statistics exist. Review the actual pilot and approve a predeclared full-study plan before further training.
