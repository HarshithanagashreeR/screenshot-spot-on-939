# STEW dataset label provenance — corrected v2

## Two distinct outcomes must not be conflated

1. **Experimental-condition proxy:** `_lo` is the resting recording and `_hi` is the SIMKAP multitasking recording. The existing manifest maps lo→0 and hi→1. Every subject has both recordings. These labels describe the experimental condition, not a measured subjective workload state within each 2 s epoch.
2. **Subjective workload ratings:** `ratings.txt` supplies one rest rating and one task rating per rated subject on an ordinal 1–9 scale. Ratings were collected after each stage and have recording-level granularity. No epoch-level subjective ratings exist.

## Observed ratings evidence

- 45/48 subjects rated; subjects **05, 24, 42** are missing.
- Rest ratings: min 1, max 5, mean 1.800, median 1; counts `{1:23, 2:12, 3:7, 4:2, 5:1}`.
- Task ratings: min 4, max 9, mean 6.578, median 7; counts `{4:3, 5:10, 6:7, 7:11, 8:11, 9:3}`.
- All 45 task ratings exceed the same subject's rest rating; there are no inversions.
- A task-only binary split at rating >4 would produce **42 positive versus 3 negative** subjects. A rest-only split at >4 would produce **1 positive versus 44 negative**. These severe imbalances make such a primary rating-classification study scientifically weak.

## Missing-rating policy

Do not impute, duplicate, or synthesize ratings. Subjects 05, 24, and 42 remain in the condition-proxy cohort. Exclude them only from analyses that actually use ratings, report the complete-case cohort as 45 subjects, and compare that cohort's limitations with the full 48-subject condition cohort. Do not silently drop their EEG.

## Permitted wording

“Subject-independent classification of rest versus SIMKAP task as an experimental-condition proxy for cognitive workload.” Do not call the binary labels direct epoch-level subjective workload labels. Any future rating-derived analysis is a separate, explicitly weak/record-level-label study requiring approval.
