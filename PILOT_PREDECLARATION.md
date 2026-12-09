# QuantumMind real-data pilot predeclaration

Declared before pilot execution on 2026-12-09 UTC. This is a smoke/feasibility pilot, not the eight-fold full experiment. The request authorizes a small pilot; the statement that a pilot has already been reviewed is not evidence of review of this as-yet-unexecuted run. Stop after this pilot and present its actual results before full training.

- Dataset: uploaded actual STEW archive; preprocess all 48 subjects, but fit/evaluate only subjects 01–08, chosen by ID without viewing model results.
- Split: `numpy.random.default_rng(42).permutation` of sorted IDs 01–08; first six train, last two test. One held-out subject-wise split; no calibration, no inner model selection, no epoch duplication or fixed quotas.
- Seed: 42 for this pilot's sole fold (the production configuration uses seed 42 plus fold index).
- Filtering: demean per recording; fourth-order zero-phase 1–45 Hz Butterworth; no notch. Offline inference only.
- Segmentation: 256-sample nonoverlapping epochs from sample zero; reject any epoch overlapping a raw per-channel run of at least 10 identical samples. Channel quality is descriptive; no amplitude rejection or channel repair.
- Labels: lo/rest=0, hi/SIMKAP=1 experimental-condition proxies; missing subjective ratings never imputed or used for exclusion.
- Models: Riemannian-TS-LogReg classical baseline and QM-AdapNet-Lite quantum adapter. Train a new EEGNet backbone on training subjects only, then freeze; no original pretrained weights available.
- Budget: one backbone epoch and one quantum-adapter epoch, batch size 32, Adam learning rate 0.001; logistic regression C=1 and max_iter=2000. This deliberately small budget is not a convergence or superiority study.
- Dimensions: epochs × 14 × 256, backbone embeddings × 6, quantum circuit 6 qubits, tangent features × 105.
- Counts: verify 31+13=44 quantum adapter and 2,109 backbone parameters. Classical logistic regression is not parameter-matched to the adapter. Only the three configured 44-parameter adapters have parameter-count matching; this two-model pilot does not establish matched capacity.
- Learned operations: channel scaling, backbone, latent scaling, tangent reference, and classifiers fit on training subjects only. Test data used only for frozen transformation and prediction.
- Preflight: verify data hashes, disjoint IDs, dimensions, finite quantum forward output and nonzero angle gradients on an actual training EEG embedding before execution.
- Outputs: all retained held-out epoch predictions, per-subject metrics, equal-subject mean metrics, checkpoints, loss logs, exact configuration, split, software versions and source SHA; recalculate metrics from saved predictions and replay both checkpoints.
- Stopping: preserve failures and logs; stop on unavailable data, failed preflight, absent class after rejection, nonfinite training, or failed checkpoint replay. Never fabricate missing outputs or retry with test-selected parameters.
- Inference: descriptive pilot metrics only, no significance tests or quantum-advantage claims. Subject-level uncertainty/statistical details for the full study require a predeclared analysis, not the old dependent-fold Wilcoxon implementation.
