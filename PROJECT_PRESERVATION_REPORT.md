# Project preservation report — 2026-12-09

## Pre-change evidence

- Commit: `c03a59afcf8ccf08b0d4b24f476b73a50ec54710` (`Implement QuantumMind research models, reproducible Python pipeline and honest EEG dashboard`).
- The working tree was clean before this request.
- Available remotes are internal Lovable storage URLs. A GitHub provider URL and provider-side synchronization cannot be verified from this environment; inspect Project settings → Git.
- Existing model implementations, experiment configuration, training engine, dashboard structure, and original uploaded audit script were not replaced or redesigned.

## Preservation during this request

- The uploaded raw archive remained read-only at `/mnt/user-uploads/project/STEW_Dataset.zip` and was extracted only under `/tmp`.
- Validated imports live under `/tmp/quantummind-runtime`, outside tracked source. No raw EEG recording or ZIP is staged for commit.
- Only hashes, recording metadata, corrected audit reports, source code, and tests are repository deliverables.
- The supplied `stew_dataset_audit.py` was not edited. Its NumPy compatibility issue was handled at runtime; corrected outputs are explicitly labeled v2.
- `configs/experiment.yaml`, fold logic, model definitions, and training hyperparameters were not changed. No training endpoint was called.

## New implementation scope

Secure original-ZIP import, private manifest generation, dataset status endpoint, integrity panel, focused tests, documentation, and reproducibility instructions. A final commit records these changes for the platform's configured synchronization; GitHub synchronization itself remains provider-verified only.
