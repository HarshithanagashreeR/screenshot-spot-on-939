# Implemented methodology and open scientific questions

## Subject-independent study

Sort 48 unique subject IDs, then scikit-learn `KFold(n_splits=8, shuffle=True, random_state=42)` on those **subject IDs**, not epochs. Each fold has 42 training and 6 held-out subjects. Every subject appears in one testing fold. Epoch indices and subject lists are saved. User-configured seeds replace 42 explicitly. Hyperparameters are fixed a priori; there is no test-based tuning or early stopping.

k=0 only is implemented and user-approved. k in {5,10,20} is recognized but rejected before execution. Primary Policy 1 and the units/split meaning of ±150 were not defined; calibration and sensitivity analyses are **not implemented**. Do not interpret an offset as samples, milliseconds, ratings or epochs without a verified specification.

## Backbone and model definitions

No pretrained EEGNet backbone was supplied. For each fold, train EEGNet-8,2 with a supervised six-dimensional bottleneck on the 42 training subjects, then freeze the entire encoder, including batch-normalization evaluation behavior. All adapters and LogReg-6D use the same per-fold backbone. EEGNet-EndToEnd reports predictions from that supervised network. This is a documented training-fold-pretrained alternative, not a claim that the requested original pretrained weights were reproduced.

EEGNet: 8 temporal filters of length 64; depth multiplier 2 across fourteen channels; ELU/batchnorm; average pools 4 and 8; dropout .25; depthwise temporal separable filters of length 16; six-dimensional linear bottleneck; binary logistic readout. Total PyTorch parameters, including trainable batchnorm affine terms, are **2109**. The frozen encoder/bottleneck parameter budget is additional to adapter counts and is not hidden.

QM-AdapNet-Lite: 6 wires, `default.qubit`, analytic statevector, two layers. Encoding uses RY(pi*tanh(z*gains+shifts+shared_offset)). Each layer applies RY and RZ per wire, followed by the ordered cyclic CNOT sequence 0→1,1→2,2→3,3→4,4→5,5→0. Pauli-Z expectations feed a learned scalar binary readout. Shared parameters are 24 rotations + 6 gains + 1 offset = 31; adaptive parameters are 6 input shifts + 6 readout weights + 1 bias = 13. Total is 44, checked at construction and in tests. **The brief does not define an exact gate/parameter layout. This is an explicit instantiation, not a recovered original architecture.** Both groups are optimized on training data for k=0; no adaptation is performed on held-out subjects.

Unentangled-VQC: identical parameterization and features; removes every CNOT. MLP-Adapter-44: six-input/six-output affine hidden layer (42), tanh, average pooling, output scale/bias (2); 44 parameters. This satisfies exact matching but is not claimed to be a canonical architecture from an unspecified paper. LogReg-6D: C=1 L2 logistic regression on standardized frozen latent features (7 coefficients including intercept).

RBF-SVM-TS: per-epoch Ledoit–Wolf covariance, training-fitted affine-invariant mean and tangent map (upper triangle with sqrt(2) off-diagonal factors), StandardScaler, SVC(RBF,C=1,gamma=scale,probability=True). Probability calibration inside SVC uses training epochs only; because internal calibration is not subject-grouped, probability calibration is exploratory and must be reviewed if calibrated probabilities are a primary endpoint. Riemannian-TS-LogReg: same covariance/tangent representation and scaling, C=1 L2 logistic regression with 105 features plus intercept (106). Tangent-space fitting explicitly fails if the iterative mean does not converge. Neural models use Adam, BCE-with-logits, fixed epochs, CPU execution.

## Metrics and statistics

Predict probability for class 1; threshold at 0.5; save labels, probabilities, hard predictions, sample IDs and train/test subject IDs. Compute accuracy, balanced accuracy, binary precision/recall/F1 (class 1 positive; zero division=0), ROC-AUC only with both true classes, 2×2 confusion matrix, and ROC curve. Each fold also includes subject-level metrics. The summary reports mean and sample SD of **balanced accuracy** across available folds; a count exposes partial failures. Other metrics are retained per fold rather than silently summarized. Models that fail keep errors and no substitute scores.

Exploratory paired Wilcoxon tests compare models' eight-fold balanced accuracies; apply Holm adjustment across the family of completed comparisons. Identical vectors yield p=1. Models with fewer than eight valid folds do not enter comparisons. Overlapping training sets violate a simple independence interpretation; Holm correction does not resolve this. A stronger publication analysis (e.g. prespecified subject-level inference or nested/repeated subject resampling) needs independent methodological review. No quantum advantage is claimed.

## Review required before publication

- Actual STEW release, channel order, condition/rating mapping, subject metadata and acquisition frequency.
- Filtering assumptions, artifact rejection policy (not supplied, therefore not invented), recording temporal boundaries.
- Exact original architecture and supplied backbone provenance, if reproducing a specific method rather than this instantiation.
- Calibration policy and ±150 semantics for any future adaptation study.
- Statistical inferential design and dependence correction.
- Unit-test success is not scientific validation or dataset evidence.
