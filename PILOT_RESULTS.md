# QuantumMind actual STEW pilot results

Status: completed. Full experiment NOT started.

Train subjects: ['02', '03', '04', '05', '07', '08']; held-out subjects: ['01', '06']; seed 42.

One epoch per neural model: feasibility only, not a converged comparison. All metrics below are recomputed from saved real held-out predictions. F1 is positive-class F1 (not macro-F1).

| Model | Subject-mean balanced accuracy | Subject-mean F1 | Subject-mean ROC-AUC |
|---|---:|---:|---:|
| Riemannian-TS-LogReg | 0.484386 | 0.615028 | 0.578004 |
| QM-AdapNet-Lite | 0.394499 | 0.450175 | 0.422209 |

Actual prediction rows: 584. Checkpoint replay: {'Riemannian-TS-LogReg': {'passed': True, 'max_absolute_error': 0.0}, 'QM-AdapNet-Lite': {'passed': True, 'max_absolute_error': 0.0}}.

Limitations: two test subjects; one fixed split; one epoch; no inferential statistics; no original pretrained backbone; residual amplitude, channel and line-noise artifacts; offline zero-phase filtering; condition-proxy labels, not subjective workload truth; simulator, not quantum hardware; classical baseline not parameter-matched. No quantum advantage claim. Full eight-fold experiment requires review of this actual pilot and a prespecified subject-level inference plan.

Errors: []

Private checkpoints, loss logs and fold metadata are in run/fold-00; exact software, code SHA, configuration and data hashes are in pilot_run_manifest.json.
