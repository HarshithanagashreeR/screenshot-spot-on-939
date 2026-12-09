"""Predeclared real STEW smoke pilot; never starts the full experiment."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import numpy as np
import torch
from backend.data.stew import load_dataset
from backend.data.stew_import import sha256_file
from backend.evaluation.metrics import calculate
from backend.models.eegnet import EEGNet
from backend.models.qm_adapnet_lite import QuantumAdapter
from backend.training.checkpoints import predict_checkpoint
from backend.training.engine import execute, write_json, environment
from backend.training.protocol import read_config, seed_everything


def write_csv(path, rows, fields):
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader(); writer.writerows(rows)


def run(root, output, preprocessing_only=False):
    output.mkdir(parents=True, exist_ok=False)
    config = read_config()
    data = load_dataset(root, config)
    write_json(output/'preprocessing-summary.json', data.report)
    summaries = []
    for row in data.report['subject_summaries']:
        summaries.append({**row, 'class_counts': json.dumps(row['class_counts']), 'rejection_reasons': json.dumps(row['rejection_reasons'])})
    write_csv(output/'preprocessing_subject_summary.csv', summaries, list(summaries[0]))
    integrity = json.loads((root/'dataset_integrity_report.json').read_text())
    mismatches = [name for name, expected in integrity['checksums'].items() if sha256_file(root/name) != expected]
    if mismatches:
        raise ValueError(f'Dataset hash mismatches: {mismatches}')
    if preprocessing_only:
        print(json.dumps({'subjects': len(summaries), 'original_epochs': sum(r['original_epochs'] for r in summaries), 'rejected_epochs': sum(r['rejected_epochs'] for r in summaries), 'usable_epochs': len(data.y), 'classes': np.bincount(data.y).tolist(), 'hash_mismatches': mismatches, 'missing_ratings': data.report['ratings']['missing_subjects']}))
        return
    config.update(epochs=1, models=['Riemannian-TS-LogReg', 'QM-AdapNet-Lite'])
    selected = np.array([f'{i:02d}' for i in range(1,9)])
    shuffled = np.random.default_rng(42).permutation(selected)
    split = {'train_subjects': sorted(shuffled[:6].tolist()), 'test_subjects': sorted(shuffled[6:].tolist())}
    seed_everything(42)
    train = np.flatnonzero(np.isin(data.subjects, split['train_subjects']))
    test = np.flatnonzero(np.isin(data.subjects, split['test_subjects']))
    assert not set(train) & set(test)
    xtr = data.x[train]
    mean, std = xtr.mean(axis=(0,2), keepdims=True), np.maximum(xtr.std(axis=(0,2), keepdims=True), 1e-6)
    backbone = EEGNet().eval()
    z = backbone.encode(torch.tensor((xtr[:2]-mean)/std))
    quantum = QuantumAdapter(); logits = quantum(z)
    logits.sum().backward()
    gradient = float(quantum.angles.grad.abs().sum())
    if not torch.isfinite(logits).all() or not gradient > 0:
        raise ValueError('Quantum simulator preflight failed')
    counts = {'quantum': quantum.parameter_counts(), 'backbone': sum(p.numel() for p in backbone.parameters())}
    assert counts['quantum']['total'] == 44 and counts['backbone'] == 2109
    preflight = {'dataset_hash_mismatches': mismatches, 'input_shape': list(data.x.shape), 'latent_shape': list(z.shape), 'counts': counts, 'quantum_angle_gradient_l1': gradient, 'quantum_finite': True, 'train_test_disjoint': True, 'split': split, 'label_provenance': data.report['label_provenance'], 'learned_preprocessing': 'training subjects only; verified by code path and checkpoint replay', 'predeclaration_sha256': sha256_file(Path('PILOT_PREDECLARATION.md'))}
    manifest = {'scope': 'pilot only', 'preflight': preflight, 'environment': environment(config), 'dataset_fingerprint': integrity['dataset_fingerprint'], 'dataset_checksums': integrity['checksums'], 'full_experiment_started': False}
    write_json(output/'pilot_run_manifest.json', manifest)
    seed_everything(42)
    state = execute(root, output/'run', config, pilot_split=split)
    predictions, metrics, errors = [], [], []
    replay = {}
    for result in state['results']:
        name = result['model']
        if result['status'] != 'completed':
            errors.append({'model': name, 'error': result['error']}); continue
        folder = output/'run'/'fold-00'
        with np.load(folder/f'{name}-predictions.npz', allow_pickle=False) as saved:
            lookup = dict(zip(data.sample_ids.tolist(), range(len(data.y))))
            indices = [lookup[s] for s in saved['sample_ids']]
            np.testing.assert_array_equal(saved['y_true'], data.y[indices])
            assert set(saved['subjects']) == set(split['test_subjects'])
            checkpoint = folder/f'{name}.pt' if name == 'QM-AdapNet-Lite' else folder/f'{name}.joblib'
            actual = predict_checkpoint(checkpoint, data.x[indices])
            np.testing.assert_allclose(actual, saved['probability'], rtol=1e-5, atol=1e-6)
            replay[name] = {'passed': True, 'max_absolute_error': float(np.max(np.abs(actual-saved['probability'])))}
            for s, sid, y, pred, prob in zip(saved['subjects'], saved['sample_ids'], saved['y_true'], saved['y_pred'], saved['probability']):
                predictions.append({'model': name, 'subject': str(s), 'sample_id': str(sid), 'y_true': int(y), 'y_pred': int(pred), 'probability': float(prob)})
            for subject in split['test_subjects']:
                mask = saved['subjects'] == subject
                m = calculate(saved['y_true'][mask], saved['y_pred'][mask], saved['probability'][mask])
                metrics.append({'model': name, 'subject': subject, 'epochs': int(mask.sum()), **{k: m[k] for k in ('accuracy','balanced_accuracy','precision','recall','f1','roc_auc')}})
    write_csv(output/'pilot_predictions.csv', predictions, ['model','subject','sample_id','y_true','y_pred','probability'])
    write_csv(output/'pilot_metrics.csv', metrics, ['model','subject','epochs','accuracy','balanced_accuracy','precision','recall','f1','roc_auc'])
    manifest.update(status=state['status'], errors=errors, checkpoint_replay=replay, prediction_rows=len(predictions), artifacts={str(p.relative_to(output)): sha256_file(p) for p in sorted(output.rglob('*')) if p.is_file() and p.name != 'pilot_run_manifest.json'})
    write_json(output/'pilot_run_manifest.json', manifest)
    lines = ['# QuantumMind actual STEW pilot results', '', f"Status: {state['status']}. Full experiment NOT started.", '', f'Train subjects: {split["train_subjects"]}; held-out subjects: {split["test_subjects"]}; seed 42.', '', 'One epoch per neural model: feasibility only, not a converged comparison. All metrics below are recomputed from saved real held-out predictions. F1 is positive-class F1 (not macro-F1).', '', '| Model | Subject-mean balanced accuracy | Subject-mean F1 | Subject-mean ROC-AUC |', '|---|---:|---:|---:|']
    for name in config['models']:
        rows = [r for r in metrics if r['model']==name]
        if rows:
            lines.append(f"| {name} | {np.mean([r['balanced_accuracy'] for r in rows]):.6f} | {np.mean([r['f1'] for r in rows]):.6f} | {np.mean([r['roc_auc'] for r in rows]):.6f} |")
    lines += ['', f'Actual prediction rows: {len(predictions)}. Checkpoint replay: {replay}.', '', 'Limitations: two test subjects; one fixed split; one epoch; no inferential statistics; no original pretrained backbone; residual amplitude, channel and line-noise artifacts; offline zero-phase filtering; condition-proxy labels, not subjective workload truth; simulator, not quantum hardware; classical baseline not parameter-matched. No quantum advantage claim. Full eight-fold experiment requires review of this actual pilot and a prespecified subject-level inference plan.', '', 'Errors: '+json.dumps(errors), '', 'Private checkpoints, loss logs and fold metadata are in run/fold-00; exact software, code SHA, configuration and data hashes are in pilot_run_manifest.json.']
    (output/'PILOT_RESULTS.md').write_text('\n'.join(lines)+'\n')
    print(json.dumps({'status': state['status'], 'split': split, 'prediction_rows': len(predictions), 'checkpoint_replay': replay, 'errors': errors}))


if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--dataset', type=Path, required=True); p.add_argument('--output', type=Path, required=True); p.add_argument('--preprocessing-only', action='store_true')
    a=p.parse_args()
    try:
        run(a.dataset, a.output, a.preprocessing_only)
    except Exception:
        import traceback
        a.output.mkdir(parents=True, exist_ok=True)
        (a.output/'execution-error.txt').write_text(traceback.format_exc())
        raise
