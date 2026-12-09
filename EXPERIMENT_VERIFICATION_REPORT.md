# QuantumMind experiment verification — actual pilot only

## Scope and approval boundary
The requested preprocessing has been implemented and tested. A real STEW pilot was predeclared before execution and completed. The request's statements that the pipeline already existed and that this pilot was already reviewed did not match the preserved project state: no real-data pilot existed before this turn. Consequently the full experiment was NOT executed. Review these actual results before authorizing the full study; do not treat the request's anticipated review as evidence of a completed review.

## Evidence
- Exact pilot source commit: `f063f1ea4f01a2c310412f6c0fb7d7dc3c61e37c`; working tree clean at execution. Declaration and exact configuration preserved in the bundle.
- Actual dataset preprocessing: 48 subjects, 96 recordings, 7,200 original epochs, 148 rejected, 7,052 retained (3,525 lo / 3,527 hi). Every subject retains both classes; missing ratings 05/24/42 are never imputed.
- Train subjects: 02/03/04/05/07/08. Test subjects: 01/06. Single predeclared seed-42 split, no calibration or test-selected model choices. Production eight-fold evaluation was not run.
- Input: 14 × 256 per epoch; latent 6; tangent features 105; quantum statevector simulator 6 qubits, shots=None.
- Quantum adapter parameters: 31 shared + 13 adaptive = 44; backbone 2,109; classical logistic regression 106 coefficients including intercept. This pilot is not a two-model parameter-matched capacity comparison.
- Quantum preflight on actual EEG embeddings produced finite outputs and nonzero angle-gradient L1=1.044661283493042. The actual quantum adapter trained and generated real held-out predictions.
- Two successful model evaluations, 292 held-out epochs each = 584 unique model/epoch prediction rows. No training errors. Preserved unfavorable results: subject-mean balanced accuracy classical=0.484386, quantum=0.394499. Neither is evidence of a useful or converged workload classifier.
- Both checkpoints reproduce probabilities exactly (maximum absolute difference=0). CSV arrays match NPZ arrays; saved metrics recompute exactly.
- Independent verification confirms training-only channel scaling, latent scaling and tangent reference; disjoint train/test IDs; 16 artifact hashes verified. No test data used for model selection. This is code-path and numerical artifact evidence, not an omniscient proof of all possible leakage.
- 60 Python tests passed with three warnings. Initial synthetic-fixture mismatch and its test-only correction are documented. Runtime warning: PyTorch same-padding with even kernels; no runtime training failure.

## Preserved outputs
`pilot_metrics.csv`, `pilot_predictions.csv`, `pilot_run_manifest.json`, `pilot_verification.json`, `PILOT_RESULTS.md`, `preprocessing_subject_summary.csv`, `preprocessing-summary.json`, both trained model checkpoints, backbone checkpoint, loss logs, fold membership, dataset hashes, exact config, software versions and source SHA. Test and execution logs are included. No raw EEG is bundled or committed.

## What was deliberately not produced
No `final_metrics.csv`, `per_subject_metrics.csv`, `predictions.csv`, `statistical_tests.csv`, `experiment_summary.json`, `reproducibility_manifest.json`, or `FINAL_EXPERIMENT_REPORT.md` for a full study: no such experiment was run. Creating those as if final would misrepresent the evidence. No final research paper was created.

## Full-study blockers and limitations
1. Review of this actual pilot, followed by explicit full-study execution authorization.
2. A predeclared subject-level inferential analysis and uncertainty procedure. The existing engine's fold-level Wilcoxon tests remain exploratory and are not the approved subject-level analysis; they must not be presented as valid final confirmatory statistics. Pilot statistics are intentionally empty.
3. Persistent protected dataset/artifact volume for execution outside this temporary sandbox. Original pretrained weights and provenance remain unavailable for exact backbone reproduction; train-per-fold is the implemented alternative.
4. This pilot used only eight subjects, two held-out subjects, one seed and one neural epoch. No convergence, generalization, significance, or quantum advantage conclusion. Residual amplitude/channel/line-noise artifacts, condition-proxy labels and simulator-only execution remain explicit limitations.

## Reproduction
Install the project's locked Python dependencies, import the original ZIP using `python -m scripts.import_stew`, and run `python -m scripts.run_pilot --dataset /private/dataset/folder --output /private/new-pilot-folder`. Existing output directories are never silently overwritten. `--preprocessing-only` validates preprocessing without any training. The full study is never automatically started by this command.
