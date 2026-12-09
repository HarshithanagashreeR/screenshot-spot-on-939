"""Synthetic software unit tests. None of these scores are research results."""
import json
import shutil
import numpy as np
import pytest
import torch
from backend.data.stew import load_dataset
from backend.models.eegnet import EEGNet
from backend.models.qm_adapnet_lite import QuantumAdapter
from backend.models.unentangled_vqc import UnentangledVQC
from backend.models.mlp_adapter import MLPAdapter44
from backend.preprocessing.riemann import covariances, TangentSpace
from backend.training.protocol import subject_folds, seed_everything, validate_config
from backend.training.checkpoints import save_neural, predict_checkpoint
from backend.evaluation.metrics import calculate, comparisons


def test_256_samples_and_14_channels(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    assert data.x.shape == (96, 14, 256)
    assert data.report["epoch_samples"] == 256
    assert data.report["subject_count"] == 48

def test_explicit_labels(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    assert set(data.y) == {0, 1}
    assert data.report["label_mapping"] == {"lo": 0, "hi": 1}

def test_checksum_manifest(synthetic_dataset, config):
    report = load_dataset(synthetic_dataset, config).report
    assert len(report["checksums"]) == 97
    assert all(len(v) == 64 for v in report["checksums"].values())

def test_rejects_unknown_label(synthetic_dataset, config, tmp_path):
    shutil.copytree(synthetic_dataset, tmp_path / "copy")
    path = tmp_path / "copy" / "manifest.json"
    manifest = json.loads(path.read_text())
    manifest["recordings"][0]["condition"] = "invalid"
    path.write_text(json.dumps(manifest))
    with pytest.raises(ValueError, match="label"):
        load_dataset(path.parent, config)

def test_rejects_missing_subject(synthetic_dataset, config, tmp_path):
    shutil.copytree(synthetic_dataset, tmp_path / "copy")
    path = tmp_path / "copy" / "manifest.json"
    manifest = json.loads(path.read_text())
    manifest["recordings"] = manifest["recordings"][:-2]
    path.write_text(json.dumps(manifest))
    with pytest.raises(ValueError, match="47 subjects"):
        load_dataset(path.parent, config)

def test_rejects_sampling_discrepancy(synthetic_dataset, config, tmp_path):
    shutil.copytree(synthetic_dataset, tmp_path / "copy")
    path = tmp_path / "copy" / "manifest.json"
    manifest = json.loads(path.read_text()); manifest["sampling_hz"] = 256
    path.write_text(json.dumps(manifest))
    with pytest.raises(ValueError, match="sampling"):
        load_dataset(path.parent, config)

def test_exact_eight_folds(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    assert len(list(subject_folds(data.subjects, 42))) == 8

def test_42_training_subjects(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    for _, _, _, train, _ in subject_folds(data.subjects, 42):
        assert len(train) == 42

def test_six_held_out_subjects(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    seen = []
    for _, _, _, _, test in subject_folds(data.subjects, 42):
        assert len(test) == 6
        seen.extend(test)
    assert len(set(seen)) == 48

def test_subject_leakage_prevention(synthetic_dataset, config):
    data = load_dataset(synthetic_dataset, config)
    for _, ti, vi, train, test in subject_folds(data.subjects, 42):
        assert not set(train) & set(test)
        assert not set(ti) & set(vi)
        assert set(data.subjects[ti]) == set(train)
        assert set(data.subjects[vi]) == set(test)

def test_training_only_tangent_reference():
    rng = np.random.default_rng(42)
    train = covariances(rng.normal(size=(6, 14, 256)))
    test = covariances(rng.normal(size=(3, 14, 256)) * 100)
    ts = TangentSpace().fit(train)
    ref = ts.reference_.copy()
    assert ts.transform(test).shape == (3, 105)
    np.testing.assert_array_equal(ref, ts.reference_)

def test_float32_covariance_mean_converges():
    rng = np.random.default_rng(42)
    train = covariances(rng.normal(size=(84, 14, 256)).astype(np.float32)).astype(np.float32)
    ts = TangentSpace().fit(train)
    assert ts.reference_.dtype == np.float64
    assert np.isfinite(ts.transform(train)).all()

def test_seed_42_reproducible():
    seed_everything(42); a = EEGNet().state_dict()
    seed_everything(42); b = EEGNet().state_dict()
    for key in a:
        torch.testing.assert_close(a[key], b[key])

def test_shared_31():
    assert QuantumAdapter().parameter_counts()["shared"] == 31

def test_adaptive_13():
    assert QuantumAdapter().parameter_counts()["adaptive"] == 13

def test_quantum_total_44():
    assert sum(p.numel() for p in QuantumAdapter().parameters()) == 44

def test_unentangled_total_44():
    assert sum(p.numel() for p in UnentangledVQC().parameters()) == 44

def test_mlp_total_44():
    assert sum(p.numel() for p in MLPAdapter44().parameters()) == 44

def test_quantum_circuit_and_backprop():
    seed_everything(42)
    model = QuantumAdapter(); x = torch.randn(3, 6)
    logits = model(x)
    assert logits.shape == (3,)
    assert torch.isfinite(logits).all()
    logits.sum().backward()
    assert model.angles.grad is not None and model.angles.grad.abs().sum() > 0

def test_entanglement_changes_circuit():
    model = QuantumAdapter(); ablation = UnentangledVQC()
    ablation.load_state_dict(model.state_dict())
    x = torch.tensor([[.1, .2, .3, .4, .5, .6]])
    assert not torch.allclose(model(x), ablation(x))

def test_eegnet_dimensions():
    model = EEGNet().eval()
    assert model.encode(torch.zeros(3, 14, 256)).shape == (3, 6)
    assert model(torch.zeros(3, 14, 256)).shape == (3,)
    model.freeze()
    assert not any(p.requires_grad for p in model.parameters())

def test_accuracy_metric():
    assert calculate(np.array([0, 1, 0, 1]), np.array([0, 1, 1, 0]), np.array([.1, .8, .7, .4]))["accuracy"] == .5

def test_balanced_accuracy_metric():
    assert calculate(np.array([0, 1, 0, 1]), np.array([0, 1, 1, 0]), np.array([.1, .8, .7, .4]))["balanced_accuracy"] == .5

def test_precision_recall_f1_metrics():
    m = calculate(np.array([0, 1, 0, 1]), np.array([0, 1, 1, 0]), np.array([.1, .8, .7, .4]))
    assert (m["precision"], m["recall"], m["f1"]) == (.5, .5, .5)

def test_auc_and_confusion():
    m = calculate(np.array([0, 1, 0, 1]), np.array([0, 1, 1, 0]), np.array([.1, .8, .7, .4]))
    assert m["roc_auc"] == .75
    assert m["confusion_matrix"] == [[1, 1], [1, 1]]

def test_auc_invalid_single_class():
    assert calculate(np.array([0, 0]), np.array([0, 0]), np.array([.1, .2]))["roc_auc"] is None

def test_holm_corrected_comparisons():
    scores = {"a": [1.] * 8, "b": [0.] * 8, "c": [1.] * 8}
    results = comparisons(scores)
    assert len(results) == 3
    ab = next(r for r in results if r["model_a"] == "a" and r["model_b"] == "b")
    assert ab["p"] == .0078125
    assert ab["holm_p"] == .0234375

def test_k_zero_allowed(config):
    validate_config({**config, "calibration_k": 0})

@pytest.mark.parametrize("k", [5, 10, 20])
def test_undefined_calibration_blocked(config, k):
    with pytest.raises(ValueError, match="blocked"):
        validate_config({**config, "calibration_k": k})

def test_checkpoint_reload_and_prediction(tmp_path):
    seed_everything(42)
    model = EEGNet().eval()
    x = np.random.default_rng(42).normal(size=(2, 14, 256)).astype("float32")
    path = tmp_path / "checkpoint.pt"
    save_neural(path, model, "EEGNet-EndToEnd", np.zeros((1, 14, 1), dtype="float32"), np.ones((1, 14, 1), dtype="float32"))
    probability = predict_checkpoint(path, x)
    with torch.no_grad():
        expected = torch.sigmoid(model(torch.tensor(x))).numpy()
    np.testing.assert_allclose(probability, expected, atol=1e-7)
    assert ((0 <= probability) & (probability <= 1)).all()
