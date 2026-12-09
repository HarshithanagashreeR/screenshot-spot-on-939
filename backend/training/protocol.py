from pathlib import Path
import random
import numpy as np
from sklearn.model_selection import KFold
import yaml

MODELS = ["QM-AdapNet-Lite", "Unentangled-VQC", "MLP-Adapter-44", "RBF-SVM-TS", "Riemannian-TS-LogReg", "LogReg-6D", "EEGNet-EndToEnd"]

def read_config(path=Path("configs/experiment.yaml")):
    return yaml.safe_load(path.read_text())

def validate_config(c):
    fixed = {"folds": 8, "expected_subjects": 48, "channels": 14, "sampling_hz": 128, "epoch_seconds": 2, "classes": 2}
    for key, value in fixed.items():
        if c[key] != value:
            raise ValueError(f"Protocol requires {key}={value}")
    if c["calibration_k"] not in [0, 5, 10, 20]:
        raise ValueError("k must be one of 0, 5, 10, 20")
    if c["calibration_k"] != 0:
        raise ValueError("Calibrated studies blocked: Primary Policy 1 and ±150 units/split policy are undefined")
    if not c["models"] or not set(c["models"]).issubset(MODELS):
        raise ValueError("Select known models")
    if not 1 <= c["epochs"] <= 500 or not 1 <= c["batch_size"] <= 1024 or not 0 < c["learning_rate"] <= 1:
        raise ValueError("Invalid training configuration")
    if c["backbone_source"] != "train_per_fold":
        raise ValueError("Only training-fold-pretrained backbones are supported")
    if list(c["bandpass"]) != [1.0, 45.0] or c.get("notch_hz") is not None:
        raise ValueError("Approved filtering requires 1–45 Hz with no notch")
    if c.get("artifact_policy") != "flatlines_only" or c.get("flatline_samples") != 10:
        raise ValueError("Approved artifact rejection requires confirmed 10-sample flatlines only")

def subject_folds(subjects, seed=42):
    unique = np.array(sorted(set(subjects)))
    if len(unique) != 48:
        raise ValueError("Eight-fold protocol requires 48 subjects")
    for fold, (train, test) in enumerate(KFold(8, shuffle=True, random_state=seed).split(unique)):
        train_ids, test_ids = unique[train], unique[test]
        assert len(train_ids) == 42 and len(test_ids) == 6
        assert not set(train_ids) & set(test_ids)
        yield fold, np.flatnonzero(np.isin(subjects, train_ids)), np.flatnonzero(np.isin(subjects, test_ids)), train_ids, test_ids

def seed_everything(seed):
    import torch
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.set_num_threads(2)
    torch.use_deterministic_algorithms(True)
