# Research API contract

The TanStack frontend remains at the repository root; Python runs as a **separate private service**, not inside the browser or the published frontend runtime. Do not expose this unauthenticated single-researcher service to the internet. Use loopback locally; a hosted service requires an authenticated HTTPS reverse proxy/access gateway and an explicit CORS origin. CORS is not authentication. No API keys are embedded in the frontend.

One process/worker is required: training runs in a single bounded background thread. Simultaneous runs return 409; status is persisted as JSON and can be read after restarting. Interrupted queued/running experiments become failed, not silently resumed. Datasets are immutable upload folders; each run snapshots its active folder path. Data and artifacts live outside the repository by default at `~/quantummind-data`, or `QUANTUMMIND_DATA_DIR`.

| Method | Endpoint                        | Contract                                                                                                                                          |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                       | service=QuantumMind, status=ok, version, execution                                                                                                |
| GET    | `/models`                       | Implemented model names, computed adapter/backbone counts, YAML defaults                                                                          |
| GET    | `/datasets/status`              | Availability, private dataset ID, integrity/label report; `available=false` when absent                                                            |
| GET    | `/datasets/validation`          | Latest successful validation report; 404 when absent                                                                                              |
| POST   | `/datasets/import`              | multipart `archive`: original STEW ZIP; preserves raw bytes, verifies 96 recordings/ratings/hashes; no training                                    |
| POST   | `/datasets/validate`            | multipart `files`: manifest.json and TXT/CSV recordings; actual validation report; 422 for data discrepancy                                       |
| POST   | `/experiments`                  | seed, epochs, batch_size, learning_rate, calibration_k=0, models; returns queued experiment (202); 409 without data or when another run is active |
| GET    | `/experiments`                  | Persisted history, newest first                                                                                                                   |
| GET    | `/experiments/{id}`             | Actual progress, fold/model results, errors, summaries, statistics, provenance                                                                    |
| GET    | `/experiments/{id}/checkpoints` | Actual checkpoint paths, bytes and format                                                                                                         |
| GET    | `/experiments/{id}/artifacts`   | ZIP after run ends; no archive of active writes                                                                                                   |
| POST   | `/experiments/{id}/predict`     | Locally generated checkpoint path and pre-filtered epochs shaped N×14×256; returns actual probabilities and binary predictions                    |

API documentation is generated at `/docs`. No mock API or prepopulated results exist. The dashboard explicitly connects on user action; failed calls are visible. Training history refreshes every three seconds only while a real run is active. No artificial progress is generated.

Original ZIP import: one ZIP up to 128 MiB, 512 MiB expanded, 8 MiB per member, CRC/path/encryption/symlink checks, exact 96 recording inventory plus ratings. Raw members stream to private storage; numeric validation loads one recording at a time, not the full dataset. Import is blocked during active training and never starts an experiment. Use `python -m scripts.import_stew --archive /path/STEW_Dataset.zip --data-root /persistent/private/path --set-active` for service-side import.

Custom manifest uploads: 1000 files, maximum 1 GiB aggregate; streaming file chunks. That legacy validation/training loader is memory-resident and large datasets need enough RAM. Browser validation/import requests allow 180 seconds; larger or private data should use the command-line workflow. Do not upload private files to another person's research service.

Checkpoint inference input must already be filtered with the saved protocol. The API does **not** silently refilter short independent epochs because that is not equivalent to continuous-recording filtering. It applies saved channel and latent scaling. PyTorch uses weights-only loading; sklearn joblib may execute code and is **only** used for checkpoints generated internally by this trusted service. Never add user-uploaded checkpoint deserialization.

`QUANTUMMIND_ORIGINS` is a comma-separated list, e.g. `http://localhost:8080,https://your-dashboard.example`. Published browser pages cannot use an HTTP service due to mixed-content rules. A local sandbox service is not a permanent published Python backend.
