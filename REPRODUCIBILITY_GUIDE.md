# STEW integration and methodology reproduction guide

## Evidence boundaries

The uploaded STEW archive was used for integrity and methodology analysis only. No real-data model training, prediction, checkpoint, accuracy, or significance test was produced. Synthetic unit fixtures are software tests only.

## 1. Preserve source and data

```bash
git rev-parse HEAD
git status --short
sha256sum /absolute/path/STEW_Dataset.zip
```

Expected uploaded archive:

```text
bytes: 54811358
SHA-256: 539aeb2c307b267548278638b2fcba16b205ce107775b7dd5b88f639367bee1d
Dataset fingerprint: 7de80abb9401466c908b6b005aead34076e5f77c136c959578bd1c27b25020ef
```

Never add the ZIP, extracted `sub*.txt`, `ratings.txt`, private runtime folders, or experiment outputs to Git.

## 2. Install and test

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.lock
python -m pytest backend/tests -q -p no:cacheprovider --basetemp=/tmp/quantummind-tests
bun install
bunx vitest run src/test/app-routing.test.tsx src/test/research-api.test.ts --maxWorkers=2
```

The Python suite includes explicitly synthetic model-fitting tests. These do not use STEW and are not scientific experiments.

## 3. Import the original ZIP without training

```bash
export QUANTUMMIND_DATA_DIR="$HOME/quantummind-data"
python -m scripts.import_stew \
  --archive /absolute/path/STEW_Dataset.zip \
  --data-root "$QUANTUMMIND_DATA_DIR" \
  --set-active
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

For a deployed service, use a persistent private volume and an authenticated HTTPS reverse proxy. CORS is not authentication. The browser alternative is **Dataset validation → Upload dataset → select STEW_Dataset.zip**. Import caps are 128 MiB compressed and 512 MiB expanded; malformed, duplicate, unsafe, missing, nonfinite, or wrong-dimension inputs fail with a named-file error.

Expected result: 48 subjects, 96 recordings, 45 rated subjects, missing ratings 05/24/42, 7,200 potential pre-cleaning epochs, 98 hashes including the generated manifest, and no experiment started.

## 4. Reproduce the supplied audit

The original uploaded script was not changed:

```bash
python stew_dataset_audit.py \
  --data-dir /absolute/path/to/extracted/stew \
  --output-dir /tmp/stew-audit-original
```

With NumPy versions where `np.trapz` has been removed, the original script fails at `getattr(np, "trapezoid", np.trapz)` because the default is evaluated eagerly. In this sandbox it was run unchanged through a runtime compatibility alias (`np.trapz = np.trapezoid`). Its hard-coded statement that 43 subjects are missing is wrong; use `dataset_integrity_report.md` and `ARTIFACT_REJECTION_REPORT.md` (corrected v2) rather than overwriting the original.

## 5. Review before training

Read in order:

1. `dataset_integrity_report.md`, `dataset_manifest.csv`, and `dataset_hashes.csv`.
2. `dataset_label_provenance.md` and `LABELING_PROTOCOL.md`.
3. `ARTIFACT_REJECTION_REPORT.md` and `artifact_epoch_counts.csv`.
4. `SEGMENTATION_PROTOCOL.md` and `METHODOLOGY_REVIEW.md`.
5. `EXPERIMENT_READINESS_REPORT.md` and `TEST_REPORT.md`.

Resolve every listed decision. Then obtain approval for a small predeclared pilot. Do not proceed directly to full training. Existing commands for an approved custom-manifest study remain in `REPRODUCIBILITY.md`.
