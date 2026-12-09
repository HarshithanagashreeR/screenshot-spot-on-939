# Artifact rejection and epoch availability — corrected v2

**No training was run. Flatlines-only rejection was approved by the user on 2026-12-09 UTC; code and execution configuration remain unchanged.** Reject 2 s epochs overlapping confirmed raw flatline runs of at least 10 identical samples, without amplitude-based rejection or channel repair. Retain variable counts and all 48 subjects; residual amplitude and bad-channel artifacts remain limitations. The tables below are historical audit results for hypothetical calibration/test regions, not executed k=0 training results or full-recording retention counts.

The supplied audit demeaned each recording, applied a 1–45 Hz zero-phase Butterworth filter (no notch), formed non-overlapping 2 s epochs, rejected epochs containing a confirmed raw flatline run of at least 10 samples, and evaluated maximum absolute filtered amplitude thresholds of 50, 100, and 200 raw units. This report tabulates flatline-only, 100, and 200 results. Units are putative microvolts, but TXT files have no unit header.

## Cohort feasibility

| Screening rule | Total usable calibration epochs (lo/hi) | k=5 both classes | k=10 both classes | k=20 both classes | 36 test epochs in both classes |
|---|---:|---:|---:|---:|---:|
| Flatline-only; no amplitude limit | 933/926 | 48/48 | 47/48 | 27/48 | 29/48 |
| No confirmed flatline and max |filtered amplitude| ≤100 raw units | 536/446 | 29/48 | 19/48 | 1/48 | 0/48 |
| No confirmed flatline and max |filtered amplitude| ≤200 raw units | 761/709 | 40/48 | 34/48 | 1/48 | 1/48 |

A subject marked ineligible below is **not** deleted from the dataset; the subject only fails that hypothetical fixed-count design.

## Exact ineligibility lists


### Flatline-only; no amplitude limit

- k=5: ineligible subjects: none.
- k=10: ineligible subjects: 18.
- k=20: ineligible subjects: 01, 03, 07, 08, 10, 13, 14, 18, 21, 22, 26, 27, 30, 31, 32, 33, 34, 35, 36, 42, 44.
- Fixed 36 test epochs/class: ineligible subjects: 01, 05, 08, 11, 13, 15, 16, 17, 19, 21, 26, 28, 30, 33, 34, 36, 43, 44, 48.

### No confirmed flatline and max |filtered amplitude| ≤100 raw units

- k=5: ineligible subjects: 01, 02, 05, 06, 13, 14, 18, 23, 26, 27, 30, 31, 32, 33, 36, 38, 40, 41, 45.
- k=10: ineligible subjects: 01, 02, 04, 05, 06, 08, 12, 13, 14, 16, 18, 22, 23, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 45, 47.
- k=20: ineligible subjects: 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.
- Fixed 36 test epochs/class: ineligible subjects: 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.

### No confirmed flatline and max |filtered amplitude| ≤200 raw units

- k=5: ineligible subjects: 01, 13, 18, 23, 26, 38, 40, 41.
- k=10: ineligible subjects: 01, 02, 05, 06, 13, 18, 23, 26, 27, 30, 34, 38, 40, 41.
- k=20: ineligible subjects: 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.
- Fixed 36 test epochs/class: ineligible subjects: 01, 02, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48.

## Per-subject usable epochs

Each cell is `lo/hi`. Calibration uses lo 34–74 s and hi 0–40 s; testing uses 78–150 s in both conditions.

| Subject | Calibration, flatline-only | Calibration, ≤100 | Calibration, ≤200 | Test, flatline-only | Test, ≤100 | Test, ≤200 |
|---:|---:|---:|---:|---:|---:|---:|
| 01 | 20/16 | 0/6 | 0/13 | 35/36 | 0/17 | 0/26 |
| 02 | 20/20 | 19/1 | 20/8 | 36/36 | 34/10 | 36/25 |
| 03 | 18/20 | 13/14 | 17/19 | 36/36 | 25/30 | 36/36 |
| 04 | 20/20 | 9/8 | 16/13 | 36/36 | 9/12 | 24/25 |
| 05 | 20/20 | 7/3 | 16/9 | 36/35 | 22/27 | 32/30 |
| 06 | 20/20 | 0/10 | 8/20 | 36/36 | 0/8 | 23/35 |
| 07 | 20/19 | 15/16 | 19/18 | 36/36 | 34/17 | 35/21 |
| 08 | 18/19 | 17/8 | 18/14 | 34/36 | 26/18 | 33/29 |
| 09 | 20/20 | 15/15 | 19/18 | 36/36 | 25/35 | 32/36 |
| 10 | 18/20 | 17/13 | 18/20 | 36/36 | 36/23 | 36/34 |
| 11 | 20/20 | 17/13 | 18/14 | 36/35 | 32/27 | 35/31 |
| 12 | 20/20 | 7/13 | 15/20 | 36/36 | 8/18 | 28/31 |
| 13 | 19/20 | 1/8 | 3/16 | 35/33 | 1/12 | 16/26 |
| 14 | 20/18 | 3/10 | 18/17 | 36/36 | 10/22 | 32/36 |
| 15 | 20/20 | 15/14 | 19/20 | 29/35 | 25/31 | 25/33 |
| 16 | 20/20 | 7/5 | 19/13 | 35/36 | 5/13 | 22/29 |
| 17 | 20/20 | 20/20 | 20/20 | 35/36 | 29/29 | 31/32 |
| 18 | 8/20 | 0/7 | 0/18 | 36/36 | 29/12 | 36/34 |
| 19 | 20/20 | 13/18 | 16/18 | 35/36 | 9/32 | 24/36 |
| 20 | 20/20 | 18/19 | 20/19 | 36/36 | 36/25 | 36/33 |
| 21 | 19/20 | 16/12 | 16/17 | 35/36 | 33/23 | 35/32 |
| 22 | 20/19 | 12/9 | 19/15 | 36/36 | 11/16 | 26/26 |
| 23 | 20/20 | 17/0 | 19/0 | 36/36 | 36/0 | 36/0 |
| 24 | 20/20 | 18/17 | 20/17 | 36/36 | 32/25 | 34/31 |
| 25 | 20/20 | 15/12 | 19/15 | 36/36 | 29/25 | 35/29 |
| 26 | 20/11 | 18/2 | 20/3 | 35/36 | 24/31 | 34/33 |
| 27 | 18/20 | 13/0 | 16/8 | 36/36 | 26/0 | 30/6 |
| 28 | 20/20 | 17/6 | 20/18 | 36/35 | 19/11 | 36/28 |
| 29 | 20/20 | 12/12 | 20/18 | 36/36 | 20/24 | 34/33 |
| 30 | 19/20 | 0/0 | 5/14 | 35/36 | 0/0 | 7/23 |
| 31 | 20/19 | 0/5 | 19/15 | 36/36 | 0/8 | 36/27 |
| 32 | 20/19 | 3/11 | 20/16 | 36/36 | 9/23 | 33/29 |
| 33 | 20/18 | 0/10 | 10/15 | 36/25 | 16/10 | 28/18 |
| 34 | 20/12 | 17/6 | 19/8 | 36/32 | 28/23 | 31/24 |
| 35 | 20/16 | 19/8 | 19/10 | 36/36 | 35/28 | 36/35 |
| 36 | 19/20 | 2/3 | 18/19 | 35/36 | 6/11 | 33/26 |
| 37 | 20/20 | 6/18 | 18/18 | 36/36 | 7/35 | 31/36 |
| 38 | 20/20 | 0/0 | 15/0 | 36/36 | 0/0 | 12/0 |
| 39 | 20/20 | 19/13 | 20/18 | 36/36 | 31/31 | 36/35 |
| 40 | 20/20 | 0/0 | 0/1 | 36/36 | 0/0 | 0/0 |
| 41 | 20/20 | 0/7 | 0/17 | 36/36 | 0/21 | 1/34 |
| 42 | 18/20 | 18/16 | 18/20 | 36/36 | 33/32 | 34/36 |
| 43 | 20/20 | 17/10 | 18/16 | 35/36 | 24/25 | 31/35 |
| 44 | 19/20 | 14/15 | 16/15 | 33/32 | 29/22 | 30/25 |
| 45 | 20/20 | 17/2 | 20/14 | 36/36 | 33/7 | 36/30 |
| 46 | 20/20 | 16/13 | 20/19 | 36/36 | 25/20 | 35/29 |
| 47 | 20/20 | 19/8 | 20/18 | 36/36 | 27/28 | 31/36 |
| 48 | 20/20 | 18/10 | 18/18 | 35/36 | 33/17 | 34/33 |

## Consequences

- Before artifact rejection, every recording has 75 epochs, each calibration pool has 20, and each test region has 36. Arithmetic feasibility alone is not empirical feasibility.
- Flatline-only screening supports k=5 for all 48 and k=10 for 47; it does not address large-amplitude artifacts and therefore is not sufficient cleaning by itself.
- The audited 100-unit rule supports k=20 for only subject 17 and fixed 36-epoch testing for no subject. The 200-unit rule supports k=20 only for subject 17 and fixed 36-epoch testing only for subject 03.
- Duplicating epochs, relaxing rejection only for failing subjects, or selecting a threshold from final performance would be invalid. Use an approved common rule, variable epoch counts, a prespecified repair method, or an explicitly different cohort with its selection bias reported.
