# QuantumMind

**A Parameter-Matched Empirical Evaluation of Hybrid Quantum-Classical and Riemannian EEG Models for Subject-Independent Cognitive Workload Classification**

A real research implementation, not a simulated results dashboard. The first page is an academic workspace for dataset validation, models, experiments, results and reproducibility. Python model training runs in a separate deployable FastAPI service. No STEW dataset is included and no real experiment has been executed.

## Repository

```text
src/                      TanStack Start / React research frontend
backend/
  app/main.py             Private FastAPI research endpoints
  data/stew.py            Explicit manifest ingestion and file validation
  data/stew_import.py     Secure original-STEW ZIP import, ratings and integrity reports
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

## Import STEW without training

The uploaded 53 MB release is **not committed**. Import the original ZIP into the service's private data directory:

```bash
export QUANTUMMIND_DATA_DIR="$HOME/quantummind-data"
python -m scripts.import_stew --archive /absolute/path/STEW_Dataset.zip --data-root "$QUANTUMMIND_DATA_DIR" --set-active
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Alternatively, connect the dashboard and select the original ZIP under **Dataset validation**. The importer preserves raw bytes, validates all 96 recordings and `ratings.txt`, writes `manifest.json`, `dataset_manifest.csv`, and `dataset_hashes.csv`, and never starts training. `GET /datasets/status` reports availability. Missing ratings for subjects 05, 24, and 42 remain missing; they do not exclude those subjects from condition-proxy analysis.

**Methodology approval is still required before real training.** Read [METHODOLOGY_REVIEW.md](METHODOLOGY_REVIEW.md), [dataset integrity evidence](dataset_integrity_report.md), and [artifact feasibility](ARTIFACT_REJECTION_REPORT.md). The reviewed fixed k=20/36-epoch segmentation is infeasible under the audited strict cleaning rules.

## Run a genuine study after approval

For an approved custom dataset, supply original recordings and an independently verified `manifest.json`; see [dataset requirements](docs/DATASET.md). Then:

```bash
python -m scripts.validate_dataset --dataset /absolute/path/to/stew
python -m scripts.run_experiment --dataset /absolute/path/to/stew --output ~/quantummind-data/experiments
python -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /absolute/path/to/stew
```

Status and results come only from actual service computation. No real experiment has been run in this review.

## Scientific boundaries

Seven genuine models are implemented: QM-AdapNet-Lite, Unentangled-VQC, MLP-Adapter-44, RBF-SVM-TS, Riemannian-TS-LogReg, LogReg-6D and EEGNet-EndToEnd. The two VQCs use PennyLane `default.qubit`, six qubits, two trainable rotation layers and actual Pauli-Z readout. Adapter counts are programmatically checked at 44 (quantum 31 shared + 13 adaptive).

The original gate allocation and pretrained weights were not specified/supplied. The code documents its exact architecture instantiation and trains/freeze the EEGNet encoder on each fold's training subjects. This is not a claim of reproducing an unknown original checkpoint. k=0 evaluation is implemented; k=5,10,20 and ±150 sensitivity studies remain unavailable by explicit scope choice. No quantum advantage is claimed.

Read [methodological assumptions](docs/METHODOLOGY.md), [reproducibility instructions](REPRODUCIBILITY.md), and the implementation report before treating output as publication evidence. Statistical comparisons are exploratory, not a definitive independence-corrected claim.

## Source preservation

All source lives in this repository and can be cloned. Local commits preserve work for the platform's configured Git synchronization. The agent cannot verify provider-side GitHub connection/sync status; inspect **Project settings → Git**. Do not include private EEG datasets or study artifacts in public Git history. No license grant is assumed: the project owner must select a license before public distribution.

## Research website

The dashboard at the repository root has one page per section: overview, dataset validation, model architectures, experiment setup, evaluation results, experiment history, reproducibility and documentation.

It shows two kinds of data, always labelled:

- **Archived record** — `src/data/research-records.json`, generated from saved artifacts (dataset manifest and hashes, the verified pilot review, the tracked configuration, parameter counts computed from the model classes, fold assignments from the project splitter). Rebuild it after new verified artifacts exist; it trains and evaluates nothing:

  ```bash
  PYTHONPATH=. python scripts/build_site_records.py \
      --pilot-bundle /path/to/unzipped/QuantumMind_verified_pilot --archive /path/to/STEW_Dataset.zip
  ```

- **Live service** — status read from the Python research service when one is connected. The website cannot run Python itself. Start the service so that it accepts the site's address, then enter the service address in the site's service dialog (top right); the address is remembered and re-checked on each visit:

  ```bash
  QUANTUMMIND_ORIGINS=https://your-site-address \
      python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
  ```

  A service on another machine must be reachable over HTTPS; a service on the same computer can use `http://localhost:8000`.

The site never starts training. The full study stays locked until the prerequisites listed on the Experiment setup page are met.
