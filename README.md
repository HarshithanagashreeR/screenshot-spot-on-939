# QuantumMind

**A Parameter-Matched Empirical Evaluation of Hybrid Quantum-Classical and Riemannian EEG Models for Subject-Independent Cognitive Workload Classification**

A real research implementation, not a simulated results dashboard. The first page is an academic workspace for dataset validation, models, experiments, results and reproducibility. Python model training runs in a separate deployable FastAPI service. No STEW dataset is included and no real experiment has been executed.

## Repository

```text
src/                      TanStack Start / React research frontend
backend/
  app/main.py             Private FastAPI research endpoints
  data/stew.py            Explicit manifest ingestion and file validation
  preprocessing/riemann.py  Shrinkage covariances and affine-invariant tangent mapping
  models/                 EEGNet, genuine VQCs, 44-parameter MLP, fitted classical baselines
  training/               Subject folds, real optimization and checkpoint inference
  evaluation/             Actual metrics, Holm comparisons and artifact audit
  tests/                  Synthetic software unit tests, never scientific results
configs/experiment.yaml   Fixed initial protocol and preprocessing assumptions
scripts/                  Validate / train / audit command-line entry points
requirements.txt          Exact direct dependency pins
requirements.lock         Exact isolated Linux CPU environment pins
Dockerfile, compose.yaml  Private service deployment and persistent volume
REPRODUCIBILITY.md         Commands, artifact formats and evidence boundaries
docs/                     Dataset schema, methodological choices, API contract
IMPLEMENTATION_REPORT.md  Observed implementation and verification status
```

The existing frontend remains at the repository root rather than being moved into `frontend/`, preserving the platform's router/bootstrap. Private data/artifacts default to `~/quantummind-data` outside this repository. No empty placeholders pretend to implement research functionality.

## Setup

Linux x86-64, Python 3.13.18, CPU:

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.lock
PYTHONDONTWRITEBYTECODE=1 python -m pytest backend/tests -q -p no:cacheprovider --basetemp=/tmp/quantummind-tests
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Frontend, in a separate terminal:

```bash
bun install
bun run dev
```

Open the dashboard and choose **Connect service**, entering `http://localhost:8000` for local development. Set `QUANTUMMIND_ORIGINS` to your actual frontend origin. A hosted dashboard requires an externally deployed, protected HTTPS Python service; no public service is provisioned by this code. Read [API deployment notes](docs/API.md).

## Run a genuine study

Supply original recordings and an independently verified `manifest.json`; see [dataset requirements](docs/DATASET.md). Then:

```bash
python -m scripts.validate_dataset --dataset /absolute/path/to/stew
python -m scripts.run_experiment --dataset /absolute/path/to/stew --output ~/quantummind-data/experiments
python -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /absolute/path/to/stew
```

Or upload the real dataset through the connected dashboard, configure models, and run. Status and results come only from actual service computation.

## Scientific boundaries

Seven genuine models are implemented: QM-AdapNet-Lite, Unentangled-VQC, MLP-Adapter-44, RBF-SVM-TS, Riemannian-TS-LogReg, LogReg-6D and EEGNet-EndToEnd. The two VQCs use PennyLane `default.qubit`, six qubits, two trainable rotation layers and actual Pauli-Z readout. Adapter counts are programmatically checked at 44 (quantum 31 shared + 13 adaptive).

The original gate allocation and pretrained weights were not specified/supplied. The code documents its exact architecture instantiation and trains/freeze the EEGNet encoder on each fold's training subjects. This is not a claim of reproducing an unknown original checkpoint. k=0 evaluation is implemented; k=5,10,20 and ±150 sensitivity studies remain unavailable by explicit scope choice. No quantum advantage is claimed.

Read [methodological assumptions](docs/METHODOLOGY.md), [reproducibility instructions](REPRODUCIBILITY.md), and the implementation report before treating output as publication evidence. Statistical comparisons are exploratory, not a definitive independence-corrected claim.

## Source preservation

All source lives in this repository and can be cloned. Local commits preserve work for the platform's configured Git synchronization. The agent cannot verify provider-side GitHub connection/sync status; inspect **Project settings → Git**. Do not include private EEG datasets or study artifacts in public Git history. No license grant is assumed: the project owner must select a license before public distribution.
