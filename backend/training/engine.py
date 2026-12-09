"""Real CPU training and held-out prediction. No synthetic production path."""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import importlib.metadata
import json
import os
import platform
import subprocess
import traceback
import joblib
import numpy as np
import torch
from torch import nn
from backend.data.stew import load_dataset
from backend.evaluation.metrics import calculate, comparisons
from backend.models.classical_baselines import classical_model
from backend.models.eegnet import EEGNet
from backend.preprocessing.riemann import covariances
from backend.training.checkpoints import ADAPTERS, save_neural
from backend.training.protocol import subject_folds, seed_everything, validate_config


def write_json(path: Path, value):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(value, indent=2, allow_nan=False))
    tmp.replace(path)

def environment(config):
    try:
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True, stderr=subprocess.DEVNULL).strip()
        dirty = bool(subprocess.check_output(["git", "status", "--porcelain"], text=True, stderr=subprocess.DEVNULL).strip())
    except (OSError, subprocess.CalledProcessError):
        sha, dirty = os.environ.get("QUANTUMMIND_GIT_SHA", "unavailable"), None
    versions = {p: importlib.metadata.version(p) for p in ["torch", "pennylane", "numpy", "scipy", "scikit-learn", "mne"]}
    return {"git_sha": sha, "git_dirty": dirty, "python": platform.python_version(), "hardware": {"platform": platform.platform(), "processor": platform.processor(), "device": "cpu", "threads": 2}, "libraries": versions, "seed": config["seed"], "config": config, "quantum_backend": "default.qubit, statevector, shots=None", "calibration": "k=0 only; Primary Policy 1 and sensitivity study unresolved", "nondeterminism": "Deterministic CPU algorithms requested; library/hardware numerical differences remain possible", "statistical_caveat": "Paired Wilcoxon across eight overlapping-training-set CV folds is exploratory; Holm correction does not resolve fold dependence."}

def fit_neural(model, x, y, config, log):
    model.train()
    optim = torch.optim.Adam([p for p in model.parameters() if p.requires_grad], lr=config["learning_rate"])
    data = torch.utils.data.TensorDataset(torch.tensor(x, dtype=torch.float32), torch.tensor(y, dtype=torch.float32))
    batches = torch.utils.data.DataLoader(data, batch_size=config["batch_size"], shuffle=True, num_workers=0)
    for epoch in range(config["epochs"]):
        total = 0.0
        for inputs, labels in batches:
            optim.zero_grad()
            loss = nn.functional.binary_cross_entropy_with_logits(model(inputs), labels)
            if not torch.isfinite(loss):
                raise ValueError("Nonfinite training loss")
            loss.backward()
            optim.step()
            total += loss.item() * len(labels)
        log.write(json.dumps({"epoch": epoch + 1, "loss": total / len(data)}) + "\n")
        log.flush()
    model.eval()
    return model

def execute(dataset_root: Path, output: Path, config: dict, pilot_split: dict | None = None):
    validate_config(config)
    seed_everything(config["seed"])
    output.mkdir(parents=True, exist_ok=True)
    state_path = output / "experiment.json"
    state = {"id": output.name, "created_at": datetime.now(timezone.utc).isoformat(), "status": "running", "progress": 0, "message": "Validating real dataset", "results": [], "metadata": environment(config)}
    write_json(state_path, state)
    try:
        dataset = load_dataset(dataset_root, config)
        write_json(output / "dataset-validation.json", dataset.report)
        if pilot_split is None:
            folds = list(subject_folds(dataset.subjects, config["seed"]))
        else:
            train_ids = np.array(pilot_split["train_subjects"])
            test_ids = np.array(pilot_split["test_subjects"])
            if not len(train_ids) or not len(test_ids) or set(train_ids) & set(test_ids):
                raise ValueError("Pilot requires disjoint, nonempty subject groups")
            if not (set(train_ids) | set(test_ids)).issubset(set(dataset.subjects)):
                raise ValueError("Pilot subject absent from dataset")
            folds = [(0, np.flatnonzero(np.isin(dataset.subjects, train_ids)), np.flatnonzero(np.isin(dataset.subjects, test_ids)), train_ids, test_ids)]
            state["metadata"]["pilot_split"] = pilot_split
            state["metadata"]["study_scope"] = "small pilot only; not eight-fold full experiment"
        fold_meta = [{"fold": f, "train_subjects": tr.tolist(), "test_subjects": te.tolist(), "train_epochs": len(ti), "test_epochs": len(vi)} for f, ti, vi, tr, te in folds]
        write_json(output / "folds.json", fold_meta)
        total = len(folds) * len(config["models"])
        done = 0
        needs_backbone = bool(set(config["models"]) & (set(ADAPTERS) | {"LogReg-6D", "EEGNet-EndToEnd"}))
        for fold, train, test, train_ids, test_ids in folds:
            seed_everything(config["seed"] + fold)
            fold_dir = output / f"fold-{fold:02d}"
            fold_dir.mkdir()
            xtr, xte, ytr, yte = dataset.x[train], dataset.x[test], dataset.y[train], dataset.y[test]
            mean = xtr.mean(axis=(0, 2), keepdims=True)
            std = np.maximum(xtr.std(axis=(0, 2), keepdims=True), 1e-6)
            backbone, backbone_error = None, None
            if needs_backbone:
                try:
                    state["message"] = f"Fold {fold + 1}/{len(folds)}: training backbone on {len(train_ids)} training subjects"
                    write_json(state_path, state)
                    with (fold_dir / "backbone-training.jsonl").open("w") as log:
                        backbone = fit_neural(EEGNet(), (xtr - mean) / std, ytr, config, log)
                    save_neural(fold_dir / "backbone.pt", backbone, "EEGNet-EndToEnd", mean, std)
                    with torch.no_grad():
                        ztr = backbone.encode(torch.tensor((xtr - mean) / std)).numpy()
                        zte = backbone.encode(torch.tensor((xte - mean) / std)).numpy()
                    latent_mean, latent_std = ztr.mean(0), np.maximum(ztr.std(0), 1e-6)
                    backbone.freeze()
                except Exception:
                    backbone_error = traceback.format_exc()
            for name in config["models"]:
                state["message"] = f"Fold {fold + 1}/{len(folds)}: fitting {name}"
                write_json(state_path, state)
                result = {"fold": fold, "model": name, "train_subjects": train_ids.tolist(), "test_subjects": test_ids.tolist()}
                try:
                    if name in ADAPTERS or name in ["LogReg-6D", "EEGNet-EndToEnd"]:
                        if backbone is None or backbone_error:
                            raise ValueError(f"Backbone training failed: {backbone_error}")
                    if name in ADAPTERS:
                        seed_everything(config["seed"] + fold)
                        model = ADAPTERS[name]()
                        with (fold_dir / f"{name}-training.jsonl").open("w") as log:
                            fit_neural(model, (ztr - latent_mean) / latent_std, ytr, config, log)
                        with torch.no_grad():
                            probability = torch.sigmoid(model(torch.tensor((zte - latent_mean) / latent_std, dtype=torch.float32))).numpy()
                        save_neural(fold_dir / f"{name}.pt", model, name, mean, std, backbone, latent_mean, latent_std)
                        count = sum(p.numel() for p in model.parameters() if p.requires_grad)
                        assert count == 44
                        result["parameter_counts"] = model.parameter_counts() if hasattr(model, "parameter_counts") else {"total": count}
                    elif name == "EEGNet-EndToEnd":
                        with torch.no_grad():
                            probability = torch.sigmoid(backbone(torch.tensor((xte - mean) / std))).numpy()
                        result["parameter_counts"] = {"total": sum(p.numel() for p in backbone.parameters())}
                    else:
                        model = classical_model(name, config["seed"] + fold)
                        features_train, features_test = (ztr, zte) if name == "LogReg-6D" else (covariances(xtr), covariances(xte))
                        model.fit(features_train, ytr)
                        probability = model.predict_proba(features_test)[:, 1]
                        saved = {"model": name, "estimator": model}
                        if name == "LogReg-6D":
                            saved["backbone_path"] = "backbone.pt"
                        joblib.dump(saved, fold_dir / f"{name}.joblib")
                    prediction = (probability >= .5).astype(int)
                    np.savez_compressed(fold_dir / f"{name}-predictions.npz", y_true=yte, y_pred=prediction, probability=probability, subjects=dataset.subjects[test], sample_ids=dataset.sample_ids[test], train_subjects=train_ids, test_subjects=test_ids)
                    result.update(status="completed", metrics=calculate(yte, prediction, probability), per_subject={str(s): calculate(yte[dataset.subjects[test] == s], prediction[dataset.subjects[test] == s], probability[dataset.subjects[test] == s]) for s in test_ids})
                except Exception:
                    result.update(status="failed", error=traceback.format_exc())
                    (fold_dir / f"{name}-error.txt").write_text(result["error"])
                done += 1
                state["results"].append(result)
                state["progress"] = round(done / total * 100, 1)
                write_json(state_path, state)
        summary, scores = {}, {}
        for name in config["models"]:
            values = [r["metrics"]["balanced_accuracy"] for r in state["results"] if r["model"] == name and r["status"] == "completed"]
            if values:
                summary[name] = {"mean": float(np.mean(values)), "std": float(np.std(values, ddof=1)) if len(values) > 1 else 0.0, "folds": len(values)}
            if len(values) == 8:
                scores[name] = values
        successes = sum(r["status"] == "completed" for r in state["results"])
        state.update(status="completed" if successes == total else "partial" if successes else "failed", summary=summary, statistics=comparisons(scores), message=f"{successes}/{total} fold-model evaluations completed")
        write_json(output / "statistics.json", {"method": "Exploratory paired Wilcoxon on fold balanced accuracy, Holm family-wise adjustment", "caveat": state["metadata"]["statistical_caveat"], "comparisons": state["statistics"]})
    except Exception:
        state.update(status="failed", message=traceback.format_exc())
    state["artifacts"] = sorted(str(p.relative_to(output)) for p in output.rglob("*") if p.is_file() and p != state_path and p.suffix != ".tmp")
    write_json(state_path, state)
    write_json(output / "artifact-checksums.json", {name: hashlib.sha256((output / name).read_bytes()).hexdigest() for name in state["artifacts"]})
    state["artifacts"].append("artifact-checksums.json")
    write_json(state_path, state)
    return state
