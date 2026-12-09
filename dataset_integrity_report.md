# STEW dataset integrity report — corrected v2

**Evidence date:** 2026-12-09 UTC. **Scope:** integrity and methodology only; no model training.

## Primary evidence

- Uploaded archive: `STEW_Dataset.zip`, 54,811,358 bytes.
- Archive SHA-256: `539aeb2c307b267548278638b2fcba16b205ce107775b7dd5b88f639367bee1d`.
- Dataset fingerprint over 97 original members: `7de80abb9401466c908b6b005aead34076e5f77c136c959578bd1c27b25020ef`.
- Original members: **96 EEG recordings + ratings.txt = 97**. The ZIP contains 48/48 subjects, not 43 missing subjects.
- Each recording was parsed independently as **19,200 rows × 14 numeric columns**. All 96 have exactly 150 seconds at the documented 128 Hz and 75 potential non-overlapping 2 s epochs.
- **Zero NaN or infinite values** and zero malformed recordings were found. All files passed ZIP CRC and SHA-256 processing.
- Channel order is AF3, F7, F3, FC5, T7, P7, O1, O2, P8, T8, FC6, F4, F8, AF4, according to the [official STEW documentation](https://ieee-dataport.org/open-access/stew-simultaneous-task-eeg-workload-dataset). Sampling rate, channel order, and physical units are not stored in TXT headers.
- The importer copied raw members byte-for-byte into a private runtime folder and added only generated manifest/report files. Raw recordings were not placed in the repository.

## Ratings

`ratings.txt` has 45 unique subjects and 90 ordinal 1–9 values. Missing subjects are **05, 24, 42**, exactly matching the release documentation. Missing ratings are retained as missing (`null` in JSON, empty in CSV), never imputed. They do not exclude those subjects from rest-versus-task condition-proxy analysis.

## Signal-quality observations, not automatic exclusions

- Supplied audit: **259 confirmed flatline/dropout segments in 39 recordings**, defined as at least 10 consecutive identical samples; maximum 421 samples in `sub33_hi.txt`.
- The supplied audit flags 25 recordings as having interpolation candidates under its exploratory channel-variance rules. These are quality warnings, not validated repairs or exclusions.
- The importer separately records brief quantization holds and confirmed flatlines. Import applies **no filtering, interpolation, epoch rejection, or model fitting**.

The audit statement “43/48 EEG subjects … were not present” is contradicted by its own inventory and is corrected here: **48/48 are present**. The original uploaded script and its generated outputs were not overwritten. Its NumPy `trapz` compatibility failure was handled at runtime; the script still emits that obsolete sentence, so this v2 report is authoritative for the corrected inventory.

## Evidence files

- `dataset_manifest.csv`: 96 recording rows, dimensions, ratings availability, artifact flags, and hashes.
- `dataset_hashes.csv`: 97 original member hashes plus the generated `manifest.json` hash.
- `artifact_epoch_counts.csv`: corrected v2 segmentation counts parsed from the supplied audit's per-recording output.
- Raw archive and extracted recordings remain outside Git; the private sandbox import is temporary and must be repeated on a persistent research-server volume.
