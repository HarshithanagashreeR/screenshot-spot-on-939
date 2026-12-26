# QuantumMind pilot review

Reviewed 2026-12-26 UTC. Scope: read-only. No model, configuration or training code was changed; nothing was fitted or trained. The full experiment has NOT been started.

How this review was produced: the saved pilot bundle (16 artifacts, all SHA-256 hashes re-verified) was reopened, the original STEW archive was re-imported and re-preprocessed (98/98 file hashes and the dataset fingerprint match the pilot manifest), both saved checkpoints were replayed, and every number below was recomputed from the saved held-out predictions. Machine-readable evidence: `pilot_review_audit.json`. Pilot source SHA `f063f1ea4f01a2c310412f6c0fb7d7dc3c61e37c` (clean tree); replay used the same pinned libraries (torch 2.7.1+cpu, PennyLane 0.42.3, NumPy 2.2.6, SciPy 1.15.3, scikit-learn 1.6.1).

## 1. Correction to the request: only two subjects were evaluated

The pilot used eight subjects (01–08), but as predeclared six were used for training and only two (01 and 06) were held out. Held-out results therefore exist for two subjects, not eight. Section 4 gives the two held-out subjects; section 5 gives training-subject (resubstitution) numbers for the other six, which are diagnostic only and are not an evaluation.

## 2. Subject IDs and leakage

| Role | Subjects | Usable epochs |
|---|---|---:|
| Train | 02, 03, 04, 05, 07, 08 | 891 (444 lo / 447 hi) |
| Calibration | none (approved k=0, zero calibration) | 0 |
| Held-out test | 01, 06 | 292 (148 lo / 144 hi) |

Per subject (original / rejected for confirmed flatline / usable, lo–hi): 01 150/8/142 (73–69); 02 150/0/150 (75–75); 03 150/2/148 (73–75); 04 150/0/150 (75–75); 05 150/1/149 (75–74, rating missing, not used); 06 150/0/150 (75–75); 07 150/1/149 (75–74); 08 150/5/145 (71–74).

Leakage checks, all measured in this review:

- Train and test subject sets share 0 subjects and 0 epoch indices.
- Saved predictions cover exactly the 292 held-out epochs, only subjects 01 and 06, with 0 label mismatches against the re-preprocessed dataset.
- Channel mean/std in the checkpoint equal the training-subject statistics exactly (difference 0.0) and differ from train+test statistics (max difference 0.168664), so test data was not used.
- Latent mean/std, the Riemannian tangent reference and the tangent-feature scaler equal training-only recomputations exactly (difference 0.0).
- The backbone inside the quantum checkpoint is identical to the saved backbone checkpoint.
- Recording-level steps (demean, 1–45 Hz filter, flatline rejection) are fixed, label-free and applied per recording.

No subject leakage was found. One structural caveat is not leakage but matters for interpretation: each condition of each subject is a single continuous recording, so the label is perfectly confounded with recording identity within a subject (see section 8).

## 3. Models, parameters and quantum configuration

| Model | Fitted parameters | Notes |
|---|---:|---|
| QM-AdapNet-Lite | 44 trainable (31 shared + 13 adaptive) | angles 24, input gains 6, shared offset 1; encoding shifts 6, readout weights 6, bias 1 |
| EEGNet backbone (feeds the adapter, then frozen) | 2,109 learnable (2,102 without its own 7-parameter head) | plus 80 batch-norm running statistics; trained on training subjects only |
| Riemannian-TS-LogReg | 106 (105 coefficients + 1 intercept) | plus non-gradient training statistics: 14×14 tangent reference (105 free entries) and 210 scaler values; solver stopped after 24 iterations |

The two pilot models are not parameter-matched (44 vs 106, and the adapter sits on a 2,109-parameter backbone). The pilot cannot say anything about matched capacity.

Quantum circuit (measured with `qml.specs` on the trained model):

- 6 qubits; 42 gates: 18 RY (6 data-encoding + 12 trainable), 12 RZ (trainable), 12 CNOT (two ring layers); circuit depth 17.
- Encoding: angle = π·tanh(gain·z + shift + shared offset), one RY per qubit, no data re-uploading.
- Readout: six Pauli-Z expectation values, weighted sum plus bias, then sigmoid.
- Simulator: PennyLane `default.qubit`, exact statevector, `shots=None` (no sampling noise, no hardware noise), Torch interface, backpropagation gradients, CPU, 2 threads. This is a classical simulation, not quantum hardware.

## 4. Held-out results (recomputed from saved predictions)

Threshold 0.5. Sensitivity = recall for hi/SIMKAP; specificity = recall for lo/rest. The earlier `PILOT_RESULTS.md` reported positive-class F1; macro-F1 is reported here as requested.

| Model | Subject | Balanced accuracy | Macro-F1 | ROC-AUC | Sensitivity | Specificity |
|---|---|---:|---:|---:|---:|---:|
| Riemannian-TS-LogReg | 01 | 0.368771 | 0.280312 | 0.419297 | 0.710145 | 0.027397 |
| Riemannian-TS-LogReg | 06 | 0.600000 | 0.529682 | 0.736711 | 0.986667 | 0.213333 |
| Riemannian-TS-LogReg | subject mean | 0.484386 | 0.404997 | 0.578004 | 0.848406 | 0.120365 |
| Riemannian-TS-LogReg | pooled epochs | 0.487894 | 0.406080 | 0.579204 | 0.854167 | 0.121622 |
| QM-AdapNet-Lite | 01 | 0.315664 | 0.281940 | 0.390907 | 0.521739 | 0.109589 |
| QM-AdapNet-Lite | 06 | 0.473333 | 0.473310 | 0.453511 | 0.480000 | 0.466667 |
| QM-AdapNet-Lite | subject mean | 0.394499 | 0.377625 | 0.422209 | 0.500870 | 0.288128 |
| QM-AdapNet-Lite | pooled epochs | 0.395270 | 0.387797 | 0.415400 | 0.500000 | 0.290541 |

Validity: all metrics are defined (both classes present in both subjects). With two test subjects no confidence interval, significance test or ranking is valid; epochs within a subject are not independent, so epoch counts must not be used as the sample size. Both models are at or below chance (0.5) on subject mean balanced accuracy.

Confusion matrices (rows = true lo, true hi; columns = predicted lo, predicted hi):

| Model | Subject | TN | FP | FN | TP |
|---|---|---:|---:|---:|---:|
| Riemannian-TS-LogReg | 01 | 2 | 71 | 20 | 49 |
| Riemannian-TS-LogReg | 06 | 16 | 59 | 1 | 74 |
| Riemannian-TS-LogReg | pooled | 18 | 130 | 21 | 123 |
| QM-AdapNet-Lite | 01 | 8 | 65 | 33 | 36 |
| QM-AdapNet-Lite | 06 | 35 | 40 | 39 | 36 |
| QM-AdapNet-Lite | pooled | 43 | 105 | 72 | 72 |

## 5. Training-subject numbers (resubstitution; diagnostic only, not an evaluation)

Obtained by running the saved checkpoints on the training epochs; no fitting.

| Model | Pooled training balanced accuracy | ROC-AUC | Per-subject balanced accuracy (02, 03, 04, 05, 07, 08) |
|---|---:|---:|---|
| Riemannian-TS-LogReg | 0.998874 | 0.999945 | 1.000, 0.993, 1.000, 1.000, 1.000, 1.000 |
| QM-AdapNet-Lite | 0.489109 | 0.494032 | 0.453, 0.540, 0.527, 0.497, 0.457, 0.461 |
| EEGNet backbone's own head | 0.535061 | 0.613076 | not broken down |

## 6. Checkpoint replay

| Model | Epochs replayed | Max absolute probability error | Bitwise identical | Prediction mismatches |
|---|---:|---:|---|---:|
| Riemannian-TS-LogReg | 292 | 0.0 | yes | 0 |
| QM-AdapNet-Lite (backbone + adapter) | 292 | 0.0 | yes | 0 |

Also confirmed: CSV export equals the saved arrays for both models (292 rows each, 584 total), and every saved class prediction equals probability ≥ 0.5.

## 7. Why the quantum model scored below the classical baseline

Measured facts:

1. The quantum adapter did not fit the training data. Its training balanced accuracy is 0.489109 and its recorded training loss is 0.694734, which is above the chance loss ln 2 = 0.693147.
2. It received 28 optimizer steps in total (one epoch, 891 epochs of data, batch 32). Its parameters barely moved from their starting values: input gains changed by at most 0.012580, shifts by at most 0.013454, readout weights by at most 0.010323, bias 0.001532.
3. Its output probabilities are almost constant: held-out range 0.367612–0.642873, standard deviation 0.026507.
4. The backbone that supplies its six inputs was also trained for only 28 steps: recorded loss 0.697678 (above ln 2), training balanced accuracy 0.535061.
5. Held-out subject 01 lies far outside the training distribution in the backbone's latent space: standardised latent means reach −8.885 and standard deviations reach 10.231 (training is 0 and 1 by construction). Subject 06 is close to the training distribution (means within ±0.20, SDs 0.76–1.10).
6. For subject 01 the backbone's own head has ROC-AUC 0.000000, and individual latent dimensions have AUCs of 0.998, 0.0008, 0.000 and 1.000: the two recordings are almost perfectly separable, but in a direction the training subjects did not teach.
7. The classical baseline shows the opposite failure: 0.998874 on training subjects versus 0.484386 on held-out subjects, with a strong bias towards "hi" on held-out data (mean probability 0.816302; specificity 0.120365).

What follows directly from these measurements: the quantum model's low score is the score of an essentially untrained model, and the classical model's score is the score of a model that fitted six training subjects and did not transfer to two others. The 0.09 gap between them is a difference between two at-or-below-chance results on two subjects and carries no evidence about quantum versus classical capability.

Hypotheses, not tested:

- H1: with an adequate training budget the backbone and adapter would fit the training data. Untested; the 30-epoch production budget has never been run.
- H2: the π·tanh encoding saturates for out-of-distribution subjects such as 01, flattening the adapter's response. Plausible from fact 5, not measured.
- H3: subject 01's separability reflects recording-level differences (amplitude, electrode contact, drift) between its two sessions rather than workload. Consistent with fact 6 and with the residual amplitude artifacts already disclosed; not verified.
- H4: six training subjects are too few for cross-subject transfer of covariance features, explaining fact 7. Untested.
- H5: results below 0.5 (rather than at 0.5) are subject-specific sign inversions that would average out over more subjects. Untested with n = 2.

## 8. Does the pilot support proceeding to full training?

Supported (engineering feasibility):

- The real-data pipeline runs end to end, saves predictions and checkpoints, and replays exactly.
- No leakage was found; all learned transforms are training-only.
- The quantum circuit executes with finite outputs and non-zero gradients.

Not supported (scientific readiness):

- The pilot gives no evidence that either neural model can learn; the training budget was deliberately too small.
- It gives no usable estimate of effect size or between-subject variance (two test subjects), so it cannot inform power.
- The production 30-epoch budget, the other five models and the eight-fold path have never been executed on real data.

Issues that should be decided before full training (none changed in this review):

1. Statistics: the engine still computes a fold-level Wilcoxon test on pooled fold metrics. The plan in `STATISTICAL_ANALYSIS_PLAN.md` needs approval and then implementation.
2. Metrics: the engine reports positive-class F1, not macro-F1, sensitivity or specificity per subject.
3. Label–recording confound: because each condition is one recording, a classifier can succeed by recognising a recording rather than workload. This is inherent to STEW and must be stated as a limitation; subject-wise evaluation limits but does not remove it.
4. Training adequacy: recommend a predeclared training-only convergence check (training subjects only, no held-out data) before the full run, so the full study is not another comparison of unfitted models.
5. Compute: one quantum training batch of 32 took about 0.44 s here (timed on random inputs). Extrapolated, 30 epochs on about 6,170 training epochs is roughly 43 minutes per quantum model per fold, about 11–12 hours for the two quantum models over eight folds, before the other models. This is an estimate, not a measurement of the full run, and it needs resumable execution on persistent storage.

Recommendation: do not start full training yet. Approve or amend the statistical plan, then choose between a training-only adequacy check and going straight to the predeclared 30-epoch full run.
