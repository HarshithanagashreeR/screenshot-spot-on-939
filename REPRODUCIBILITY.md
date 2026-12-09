# QuantumMind reproducibility

## Evidence boundaries

**Implemented:** dataset-manifest validation, documented preprocessing, seven models, subject-grouped eight-fold training/evaluation, real checkpoint inference, persisted artifacts, FastAPI contract, dashboard, consistency audit.

**Unit tested:** explicitly synthetic software fixtures only. These fixtures exercise actual model fitting and checkpoint predictions but are not real EEG and never constitute research evidence. Read `IMPLEMENTATION_REPORT.md` for the observed test outcome.

**Real STEW integrity audit executed:** yes, using the uploaded 48-subject archive; see `dataset_integrity_report.md` and corrected v2 audit evidence. **Model training on real STEW data:** no. **Scientifically verified classification protocol:** no; decisions remain pending in `METHODOLOGY_REVIEW.md`. Original pretrained backbone weights/provenance were not supplied. No genuine STEW accuracy, training logs, predictions, checkpoints or study artifacts have been generated. The code supports training-fold-pretrained EEGNet as a documented alternative. Calibration and ±150 are excluded.

## Exact environment

Python **3.13.18** was available during implementation. `requirements.txt` pins direct dependencies; `requirements.lock` pins the isolated CPU research environment's local transitive dependency versions, including torch 2.7.1+cpu. Target: Linux x86-64 CPU. GPU, macOS/ARM and other Python/library combinations are not tested. Docker uses Python 3.13.18-slim; build/deployment is provided but not claimed tested unless noted in the report.

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.lock
PYTHONDONTWRITEBYTECODE=1 python -m pytest backend/tests -q -p no:cacheprovider --basetemp=/tmp/quantummind-tests
bun install
bunx vitest run src/test/app-routing.test.tsx src/test/research-api.test.ts --maxWorkers=2
```

## Real experiment

Obtain the release legally and keep it outside the repository. Import without training:

```bash
python -m scripts.import_stew --archive /absolute/path/STEW_Dataset.zip --data-root "$HOME/quantummind-data" --set-active
```

Review and approve `METHODOLOGY_REVIEW.md` before any pilot or full run. For a separately approved custom-manifest workflow:

```bash
python -m scripts.validate_dataset --dataset /absolute/path/to/stew
python -m scripts.run_experiment --dataset /absolute/path/to/stew --output ~/quantummind-data/experiments --config configs/experiment.yaml
python -m scripts.audit_experiment --experiment ~/quantummind-data/experiments/<experiment-id> --dataset /absolute/path/to/stew
```

Every production run gets a UTC/UUID-based unique ID. Output is persistent outside the source tree. Never stage private datasets, checkpoints, prediction labels, environment secrets, or generated study outputs for public Git synchronization. The platform manages `.gitignore`; use out-of-repository paths rather than relying on an unverified ignore rule.

## Artifacts

`experiment.json`: config, source SHA/dirty state, hardware, Python/libraries, seed, quantum backend, status, fold/model metrics, subject metrics, mean/sample SD of balanced accuracy, statistical comparisons and caveats.

`dataset-validation.json`: manifest, subject IDs, label mapping, observed samples/channel counts, incomplete tails, dataset and manifest SHA-256 checksums.

`folds.json`: 42/6 subject lists and train/test epoch counts for every fold.

`fold-XX/*-predictions.npz`: y_true, y_pred, probability, subjects, sample_ids, train_subjects, test_subjects. `.pt`/`.joblib`: real neural/classical checkpoints and saved fitted transformations. `*-training.jsonl`: actual per-epoch loss for neural fitting. Failed models keep error traces.

`statistics.json`: actual exploratory paired tests and Holm adjustments. `artifact-checksums.json`: per-artifact SHA-256 integrity manifest.

The audit recomputes metrics, verifies fold separation, subject coverage, prediction/label correspondence (when source dataset provided), and parameter counts. It proves artifact consistency, **not** authenticity of training or publication readiness. Independently inspect scientific methodology and source provenance.

## Determinism

Seed 42 initially; reset Python, NumPy and PyTorch seeds per fold; deterministic CPU algorithms requested; two PyTorch threads; no data-loader workers. Analytic statevector expectations have no shot noise. Different hardware/libraries can still change floating-point computations. No bit-for-bit guarantee.

## Service execution

```bash
export QUANTUMMIND_DATA_DIR="$HOME/quantummind-data"
export QUANTUMMIND_ORIGINS="http://localhost:8080"
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

For Docker, record source SHA without copying repository metadata into the image:

```bash
SOURCE_GIT_SHA=$(git rev-parse HEAD) docker compose up --build
```

Docker uses a named persistent volume and a loopback-only port. A hosted HTTPS access gateway is an external deployment responsibility; this app does not provision one or pretend its Python workloads run on Lovable's frontend hosting.
