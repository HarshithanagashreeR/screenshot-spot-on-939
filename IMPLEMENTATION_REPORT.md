# QuantumMind implementation report

## 1. Source files created

- Frontend: `src/components/research/{workspace,overview,panels}.tsx`, `src/lib/research-api.ts`, `src/test/research-api.test.ts`; replaced the placeholder index; customized global design tokens and app metadata.
- Backend: `backend/app/main.py`, `backend/data/stew.py`, `backend/preprocessing/riemann.py`.
- Models: `backend/models/{eegnet,qm_adapnet_lite,unentangled_vqc,mlp_adapter,classical_baselines}.py`.
- Training: `backend/training/{protocol,engine,checkpoints}.py`.
- Evaluation: `backend/evaluation/{metrics,audit}.py`.
- Tests: `backend/tests/{conftest,test_research,test_api,test_pipeline,test_stew_import}.py`.
- Reproduction: `configs/experiment.yaml`, `scripts/{validate_dataset,run_experiment,audit_experiment,import_stew}.py`, `requirements.txt`, `requirements.lock`, `Dockerfile`, `compose.yaml`, `.dockerignore`, `REPRODUCIBILITY.md`, `REPRODUCIBILITY_GUIDE.md`, `docs/{DATASET,METHODOLOGY,API}.md`, updated `README.md` and architecture rules.
- Real-data integrity/methodology: `dataset_{manifest,hashes}.csv`, `artifact_epoch_counts.csv`, `dataset_integrity_report.md`, `dataset_label_provenance.md`, `METHODOLOGY_REVIEW.md`, `ARTIFACT_REJECTION_REPORT.md`, `LABELING_PROTOCOL.md`, `SEGMENTATION_PROTOCOL.md`, `TEST_REPORT.md`, and readiness/preservation/inventory reports.

## 2. Genuinely implemented models

All seven: QM-AdapNet-Lite, Unentangled-VQC, MLP-Adapter-44, RBF-SVM-TS, Riemannian-TS-LogReg, LogReg-6D, EEGNet-EndToEnd. Genuine PennyLane six-qubit statevector circuits execute and backpropagate. Quantum adapters count 31 shared + 13 adaptive = 44; MLP has 44. Classical estimators genuinely fit; no predefined outputs.

Architecture details missing from the brief were explicitly instantiated and documented, not claimed recovered from an original publication. A supplied original pretrained EEGNet backbone was absent. The pipeline trains a shared EEGNet backbone on each training fold, then freezes it. This is a documented alternative, not a reproduced external checkpoint.

## 3. Verification observed

- **49 Python tests passed** in this review; three non-fatal library warnings. Includes six new original-ZIP importer/status tests and actual optimization of all seven models across eight folds on **synthetic software-unit fixtures only**, saved prediction/label metrics, checkpoint reloading, duplicate/leakage checks, quantum gradients, exact counts, API validation, Holm calculations, and tampered-metric audit rejection.
- **5 frontend tests passed**: index route, exact adapter count metadata, service address validation. Total: **54 passed**.
- The actual 53 MB STEW ZIP passed both CLI and live API import; the real integrity panel was inspected in Chromium with no page errors and no accuracy cards. Experiment history remained empty.
- Live dashboard checked at 1440×1050 and 390×844: no document overflow, no runtime errors; settings editable and wrong service rejected.
- Connected to an actual local FastAPI service; malformed EEG files rejected; training disabled without a validated dataset; empty results remained honest.
- A separate explicitly synthetic **software browser test** exercised real upload → validation → MLP training → all 8 fold rows and 48 subject rows → actual artifact ZIP download. This is not STEW evaluation or scientific evidence. Temporary service stopped after verification. Test data/results remain outside tracked source under `/tmp` only.
- Latest automatic frontend compilation reported **build OK**.

## 4–7. Dataset, execution, metrics and artifacts

**Real STEW dataset validated:** yes, 48 subjects/96 recordings from the uploaded archive; raw files remain outside Git. **Real STEW training executed:** no. **Genuine STEW accuracy calculated:** no. **Real STEW study artifacts saved:** none. Integrity manifests and corrected audit reports are not model results. Software test checkpoints, logs, predictions and archives were generated only under `/tmp` and are not displayed as research results or committed. No synthetic final evaluation is substituted. See `METHODOLOGY_REVIEW.md` for unresolved scientific decisions.

## 8. Source preservation / GitHub

All implementation files are in the local project repository. A local commit preserves the request's changes for configured platform synchronization. Provider-side connection and successful GitHub synchronization cannot be verified by the agent; use Project settings → Git. No push is performed manually. The platform manages `.gitignore`; private data/artifacts default outside the repository so privacy does not depend on editing that file.

## 9. Incomplete / blocked

- Real dataset integrity: validated from the uploaded release. Publication study: blocked pending methodology approval, artifact policy, persistent runtime import, and pilot/full-run gates.
- Original pretrained backbone reproduction: blocked by missing weights and provenance; training-fold-pretrained alternative is implemented.
- Calibration k=5,10,20 and ±150 sensitivity: deliberately unavailable under user-approved k=0-only scope; exact policy/units remain undefined.
- External persistent HTTPS Python service: deployment instructions supplied; no permanent public service provisioned. Protect it with an access gateway; the single-researcher API has no built-in multi-user auth.
- Docker execution not verified in this sandbox; Dockerfiles/Compose are provided.
- Independent scientific review of real labels, acquisition metadata, artifact rejection policy and inferential statistics remains required. Fold Wilcoxon comparisons are explicitly exploratory because CV training sets overlap.
- Summary mean/sample SD is currently implemented for balanced accuracy; other metrics are stored per fold. No claim of complete mean/SD aggregation for every metric.
- License must be selected by the owner before public distribution; no legal grant invented.

## 10. Exact reproduction commands

From the cloned repository root, Linux x86-64 with Python 3.13.18:

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.lock
PYTHONDONTWRITEBYTECODE=1 python -m pytest backend/tests -q -p no:cacheprovider --basetemp=/tmp/quantummind-tests
bun install
bunx vitest run src/test/app-routing.test.tsx src/test/research-api.test.ts --maxWorkers=2
python -m scripts.validate_dataset --dataset /absolute/path/to/stew
python -m scripts.run_experiment --dataset /absolute/path/to/stew --output ~/quantummind-data/experiments --config configs/experiment.yaml
python -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /absolute/path/to/stew
```

For dashboard-connected local research:

```bash
export QUANTUMMIND_DATA_DIR="$HOME/quantummind-data"
export QUANTUMMIND_ORIGINS="http://localhost:8080"
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
# Separate terminal:
bun run dev
```

Select Connect service and enter `http://localhost:8000` for local development. Hosted use requires a protected external HTTPS Python service with the actual dashboard origin allowed. See `docs/API.md` and `REPRODUCIBILITY.md`.
