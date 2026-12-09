# STEW dataset ingestion

No dataset is distributed or downloaded automatically. Obtain the STEW release legally and review its original documentation. The uploaded release has now been validated, but remains outside Git and the application bundle.

## Original STEW ZIP (recommended)

Use `python -m scripts.import_stew --archive /absolute/path/STEW_Dataset.zip --data-root "$HOME/quantummind-data" --set-active` or the dashboard's original-ZIP upload. The importer recognizes `subNN_lo.txt`, `subNN_hi.txt`, and `ratings.txt`; requires subjects 01–48 and both conditions; verifies 19,200 × 14 finite numeric values, 45 rating rows, and SHA-256 hashes; and preserves raw members byte-for-byte. It generates the manifest and integrity CSVs in private storage. Missing ratings for 05/24/42 stay missing and are not imputed. Only one recording is loaded for numeric inspection at a time. Import performs no filtering, rejection, or training.

The 128 Hz rate and channel order come from release documentation; raw numeric recordings do not independently prove them. Binary lo/hi labels are experimental-condition proxies, not epoch-level subjective workload ratings. The k=0 direction, 1 Hz high-pass, notch removal, and flatlines-only rejection are approved and implemented; the actual pilot is documented in `PILOT_RESULTS.md`. Full training has not started.

## Custom manifest workflow

The legacy loader accepts plain numeric TXT/CSV files, samples as rows and exactly fourteen EEG channels as columns. If another release contains headers, additional columns, or another container format, perform a documented lossless conversion before ingestion. It does not silently guess channel order, labels, or subject IDs. The 128 Hz rate is declared in the manifest.

Create `manifest.json` **outside the source repository** alongside the recordings:

```json
{
  "sampling_hz": 128,
  "channel_names": [
    "AF3",
    "F7",
    "F3",
    "FC5",
    "T7",
    "P7",
    "O1",
    "O2",
    "P8",
    "T8",
    "FC6",
    "F4",
    "F8",
    "AF4"
  ],
  "label_mapping": { "lo": 0, "hi": 1 },
  "recordings": [
    { "file": "sub01_lo.txt", "subject": "01", "condition": "lo", "skiprows": 0 },
    { "file": "sub01_hi.txt", "subject": "01", "condition": "hi", "skiprows": 0 }
  ]
}
```

This is a **schema example, not observed STEW metadata**. Replace it with the original release's verified channel order and labels and list every real recording for all 48 subjects. Do not create synthetic recordings. For comma-separated files add `"delimiter": ","`. Subjects must have both binary conditions. Duplicate filenames, identical signal contents, nonfinite inputs, path traversal and incorrect channel/subject counts fail validation. All paths must remain under the dataset directory; browser upload supports flat filenames.

Expected protocol: 48 subjects; 14 channels; declared 128 Hz; two workload classes; nonoverlapping 2-second epochs (256 samples). Strict mismatches stop execution rather than altering the protocol. Failure details disclose the discrepancy; a successful report records observed samples, per-file tails, channel names, subjects, label mapping, and SHA-256 checksums.

Filtering: per-recording demeaning and fourth-order 1–45 Hz Butterworth bandpass, zero-phase, within each recording; no notch. Filtering occurs independently per recording, so it does not fit a cross-subject distribution. Incomplete epochs are discarded. Model tensors are channels × samples, while the scientific input convention is samples × channels. The production loader requires the exact documented channel order and 19,200 samples; short recordings are used only in explicit synthetic-test configurations.

Per-fold channel standardization uses training epochs only. Latent standardization uses training embeddings only. Covariances use per-epoch Ledoit–Wolf estimation; affine-invariant tangent references are fitted only on training covariances. No test subject enters backbone training or hyperparameter tuning.

**Implemented approved artifact rule (2026-12-09):** reject 2 s epochs overlapping confirmed raw flatline runs of at least 10 identical samples. Apply no amplitude-based rejection or channel repair; retain variable counts and all 48 subjects, and report residual amplitude and bad-channel artifacts as limitations. Actual preprocessing retained 7,052 epochs and rejected 148; all subjects retain both classes. Per-recording and per-subject summaries preserve original/rejected/usable counts, original epoch IDs, reasons, quality checks and k=0 availability. See `PREPROCESSING_VERIFICATION_REPORT.md`; no full experiment is authorized by preprocessing alone.

The manifest mapping defines **condition-based binary workload labels**, not rating-derived thresholds. If the publication targets self-reported ratings rather than recording conditions, the label policy must be explicitly revised and verified before executing this protocol.
