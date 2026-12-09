"""Checks artifact consistency; it cannot alone prove how a model was trained."""
from pathlib import Path
import hashlib
import json
import numpy as np
from backend.evaluation.metrics import calculate
from backend.models.qm_adapnet_lite import QuantumAdapter
from backend.models.mlp_adapter import MLPAdapter44
from backend.data.stew import load_dataset

def audit(output: Path, dataset_root: Path | None = None):
    state = json.loads((output / "experiment.json").read_text())
    meta = state["metadata"]
    required = {"git_sha", "python", "hardware", "libraries", "seed", "config", "quantum_backend"}
    if not required.issubset(meta):
        raise ValueError("Missing reproducibility metadata")
    folds = json.loads((output / "folds.json").read_text())
    seen_test = set()
    for fold in folds:
        train, test = set(fold["train_subjects"]), set(fold["test_subjects"])
        if train & test or len(train) != 42 or len(test) != 6 or seen_test & test:
            raise ValueError("Subject leakage or invalid fold size")
        seen_test.update(test)
    if len(folds) != 8 or len(seen_test) != 48:
        raise ValueError("Incomplete eight-fold assignment")
    checksums = json.loads((output / "artifact-checksums.json").read_text())
    for name, expected in checksums.items():
        path = (output / name).resolve()
        if not path.is_relative_to(output.resolve()) or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Artifact checksum mismatch: {name}")
    source = load_dataset(dataset_root, meta["config"]) if dataset_root else None
    label_lookup = dict(zip(source.sample_ids, source.y)) if source else None
    verified = 0
    for result in state["results"]:
        if result["status"] != "completed":
            continue
        file = output / f"fold-{result['fold']:02d}" / f"{result['model']}-predictions.npz"
        with np.load(file, allow_pickle=False) as arrays:
            fold = folds[result["fold"]]
            if set(arrays["train_subjects"]) != set(fold["train_subjects"]) or set(arrays["test_subjects"]) != set(fold["test_subjects"]):
                raise ValueError("Prediction subjects do not match fold assignment")
            if set(arrays["subjects"]) != set(fold["test_subjects"]) or len(set(arrays["sample_ids"])) != len(arrays["sample_ids"]):
                raise ValueError("Wrong held-out subjects or duplicate sample IDs")
            if len(arrays["y_true"]) != fold["test_epochs"]:
                raise ValueError("Prediction count does not match fold")
            if not np.array_equal(arrays["y_pred"], (arrays["probability"] >= .5).astype(int)):
                raise ValueError("Predictions do not correspond to probabilities")
            if label_lookup and any(label_lookup.get(s) != y for s, y in zip(arrays["sample_ids"], arrays["y_true"])):
                raise ValueError("Saved labels do not match actual dataset")
            actual = calculate(arrays["y_true"], arrays["y_pred"], arrays["probability"])
            for key in ["accuracy", "balanced_accuracy", "precision", "recall", "f1", "roc_auc"]:
                if actual[key] is None and result["metrics"][key] is None:
                    continue
                if not np.isclose(actual[key], result["metrics"][key], rtol=1e-9, atol=1e-12):
                    raise ValueError(f"Metric mismatch: {key}")
            if actual["confusion_matrix"] != result["metrics"]["confusion_matrix"]:
                raise ValueError("Confusion matrix mismatch")
            if result["model"] in ["QM-AdapNet-Lite", "Unentangled-VQC", "MLP-Adapter-44"] and result["parameter_counts"]["total"] != 44:
                raise ValueError("Incorrect reported parameter count")
            verified += 1
    assert QuantumAdapter().parameter_counts() == {"shared": 31, "adaptive": 13, "total": 44}
    assert sum(p.numel() for p in MLPAdapter44().parameters()) == 44
    return {"passed": True, "verified_prediction_files": verified, "source_labels_verified": source is not None, "limitations": "Artifact consistency is not proof of training provenance or scientific validity; independent dataset/label review remains required."}
