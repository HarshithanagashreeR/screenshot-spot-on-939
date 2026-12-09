# Verification report — 2026-12-09

## Automated tests actually run

Python command:

```bash
/tmp/quantummind-venv/bin/python -m pytest backend/tests -q -p no:cacheprovider --basetemp=/tmp/quantummind-all-tests
```

Actual output:

```text
.................................................                        [100%]
49 passed, 3 warnings in 84.66s (0:01:24)
```

Warnings: deprecated AnyIO `BlockingPortal` alias, PyTorch even-kernel `padding='same'`, and a deliberate single-class metric fixture. No warning was treated as a pass or a scientific result.

The 49 tests include six new synthetic-ZIP import tests covering valid inventory, missing ratings, raw-byte preservation, malformed channels, wrong sample counts, unsafe paths, status API, and empty experiment history. Existing tests fit all seven models on explicitly synthetic fixtures; this is software verification, not STEW training.

Frontend command:

```bash
bunx vitest run src/test/research-api.test.ts src/test/app-routing.test.tsx --maxWorkers=2
```

Actual output:

```text
✓ src/test/research-api.test.ts (4 tests)
✓ src/test/app-routing.test.tsx (1 test)
Test Files  2 passed (2)
Tests       5 passed (5)
Duration    5.79s
```

**Total: 54 passed.** Latest automatic frontend compilation reported `build OK`; `git diff --check` reported no errors.

## Real-data import/API verification

The uploaded 54,811,358-byte ZIP was imported both through `scripts.import_stew` and the live `POST /datasets/import` endpoint:

```text
import status 200
subjects 48 recordings 96 rated 45 training_started False
dataset status 200 True
experiment history []
```

The real status report contains 7,200 potential pre-cleaning epochs, 98 hashes including the generated manifest, and missing ratings 05/24/42. No experiment endpoint was called.

## Dashboard verification

A fresh Chromium session connected to the real local Python service and opened Dataset validation. It displayed 48 subjects, 96 recordings, 45 rated subjects, missing ratings 05/24/42, condition-proxy provenance, 96 recording rows, and 98 checksum rows. It displayed zero balanced-accuracy cards and no page errors. Screenshot evidence was inspected at `/tmp/browser/stew-integrity/screenshots/2_dataset_integrity.png` (temporary, not a research artifact).

## Audit execution

The supplied audit completed over all 48 subjects in approximately 56 seconds using an unchanged-script NumPy compatibility shim. Its raw inventory, ratings, channel/artifact outputs, and segmentation table were cross-checked. Corrected v2 reports fix the erroneous 43-subjects-missing sentence without overwriting original outputs.

## Not verified or not performed

- No real STEW model training, pilot, metric, checkpoint, prediction, or statistical test.
- No approval or adoption of the proposed methodology.
- No permanent hosted Python service or persistent production volume.
- No provider-side GitHub synchronization verification.
- No original pretrained EEGNet weights/provenance.
