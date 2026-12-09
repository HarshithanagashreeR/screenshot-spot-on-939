# QuantumMind experiment readiness — 2026-12-09

## Ready

- Original STEW ZIP import validates all 48 subjects, 96 recordings, 14 channels, 19,200 samples, ratings, and SHA-256 hashes.
- Raw data can be imported to the Python service's private `QUANTUMMIND_DATA_DIR`; the current sandbox copy is under `/tmp/quantummind-runtime` and is temporary.
- The dataset status API reports availability and the frontend displays integrity and label provenance.
- Seven model implementations and synthetic software tests exist; no real-data model result is claimed.

## Not ready: approval required

- Primary outcome wording: condition proxy versus subjective ratings.
- k=0 confirmation and exclusion of calibration/±150 sensitivity.
- 0.5 versus 1 Hz high-pass and 50 Hz notch choice.
- Artifact detection, repair/rejection, amplitude units/thresholds, and minimum retention.
- Variable clean epochs versus fixed 36-epoch test quotas.
- Eight-fold primary evaluation versus optional LOSO sensitivity.
- Subject-level statistical inference and parameter-matching claim scope.

Read `METHODOLOGY_REVIEW.md` for evidence and recommendations. The supplied fixed k=20/36 segmentation is not feasible after its strict artifact rules.

## Missing external inputs

- Original pretrained EEGNet weights and verifiable provenance remain unavailable. The implemented alternative trains and freezes EEGNet within each training fold.
- A persistent, protected Python service volume is required outside this temporary sandbox. Raw EEG must never be committed to GitHub.

## Execution status

**No model training was started; no predictions, checkpoints, accuracy metrics, or statistical results were generated.** The active experiment history is empty. Full training waits for methodology approval and a subsequent pilot gate.
