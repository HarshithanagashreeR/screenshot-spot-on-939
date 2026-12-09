"""Manifest-based STEW ingestion. No labels or sample rates inferred from filenames."""
from dataclasses import dataclass
from pathlib import Path
import hashlib
import json
import numpy as np
from backend.preprocessing.stew import preprocess_recording
from backend.data.stew_import import CHANNEL_NAMES, sha256_file

@dataclass
class Dataset:
    x: np.ndarray
    y: np.ndarray
    subjects: np.ndarray
    sample_ids: np.ndarray
    report: dict

def safe_file(root: Path, name: str) -> Path:
    path = (root / name).resolve()
    if not path.is_relative_to(root.resolve()) or not path.is_file():
        raise ValueError(f"Missing or unsafe recording: {name}")
    return path

def load_dataset(root: Path, config: dict) -> Dataset:
    manifest_path = safe_file(root, "manifest.json")
    manifest = json.loads(manifest_path.read_text())
    hz = manifest.get("sampling_hz")
    if hz != config["sampling_hz"]:
        raise ValueError(f"Declared sampling frequency {hz} differs from {config['sampling_hz']}")
    names = manifest.get("channel_names", [])
    if names != CHANNEL_NAMES:
        raise ValueError("Channel ordering must match documented STEW order")
    mapping = manifest.get("label_mapping", {})
    if mapping != {"lo": 0, "hi": 1}:
        raise ValueError("Label mapping must specify exactly two conditions mapped to 0 and 1")
    xs, ys, groups, ids, checksums, rows = [], [], [], [], {}, []
    seen = set()
    length = int(hz * config["epoch_seconds"])
    if length != 256:
        raise ValueError("Protocol requires 256 samples per epoch")
    for rec in manifest.get("recordings", []):
        name = rec["file"]
        if name in seen:
            raise ValueError("Duplicate recording in manifest")
        seen.add(name)
        subject = str(rec["subject"]).strip()
        if not subject or rec["condition"] not in mapping:
            raise ValueError("Invalid subject or condition label")
        path = safe_file(root, name)
        raw = np.loadtxt(path, delimiter=rec.get("delimiter"), skiprows=rec.get("skiprows", 0), ndmin=2)
        if raw.shape[1] != 14 or len(raw) < length or not np.isfinite(raw).all():
            raise ValueError(f"{name}: expected finite samples × 14 channels and at least 256 samples")
        digest = sha256_file(path)
        if digest in checksums.values():
            raise ValueError("Identical signal files found; investigate duplicate subjects or conditions")
        checksums[name] = digest
        epochs, retained, summary = preprocess_recording(raw, config)
        for epoch, i in zip(epochs, retained):
            xs.append(epoch)
            ys.append(mapping[rec["condition"]])
            groups.append(subject)
            ids.append(f"{name}:epoch-{i:06d}")
        rows.append({"file": name, "subject": subject, "condition": rec["condition"], "samples": len(raw), "epochs": summary["usable_epochs"], "discarded_samples": summary["discarded_tail_samples"], **summary})
    if not xs:
        raise ValueError("Manifest contains no recordings")
    x, y, subjects = np.array(xs, dtype=np.float32), np.array(ys), np.array(groups)
    unique = sorted({row["subject"] for row in rows})
    if len(unique) != config["expected_subjects"]:
        raise ValueError(f"Found {len(unique)} subjects, protocol requires 48")
    for subject in unique:
        if set(y[subjects == subject]) != {0, 1}:
            raise ValueError(f"Subject {subject} does not have both classes")
    checksums["manifest.json"] = hashlib.sha256(manifest_path.read_bytes()).hexdigest()
    report = {"valid": True, "subjects": unique, "subject_count": len(unique), "channels": len(names), "channel_names": names, "sampling_hz": hz, "sampling_verification": "Declared by manifest; cannot be inferred from raw numeric files", "epoch_samples": length, "epochs": len(y), "classes": 2, "label_mapping": mapping, "recordings": rows, "checksums": checksums, "discrepancies": [], "warnings": ["Validate manifest labels against the STEW release documentation before publication.", "Signals are filtered within each recording; non-overlapping 2 s epochs; incomplete tails discarded."]}
    integrity_path = root / "dataset_integrity_report.json"
    integrity = json.loads(integrity_path.read_text()) if integrity_path.is_file() else {}
    report["ratings"] = integrity.get("ratings", {"values": {}, "missing_subjects": unique, "warning": "Ratings metadata unavailable; never imputed"})
    report["label_provenance"] = {"type": "experimental_condition_proxy", "lo": "rest", "hi": "SIMKAP task", "subjective_epoch_labels": False}
    report["preprocessing"] = {"bandpass": [1, 45], "notch_hz": None, "artifact_policy": "flatlines_only", "flatline_samples": 10, "offline_zero_phase": True, "learned_transforms": "not fitted during ingestion"}
    report["subject_summaries"] = []
    for subject in unique:
        records = [row for row in rows if row["subject"] == subject]
        classes = {condition: sum(row["usable_epochs"] for row in records if row["condition"] == condition) for condition in ("lo", "hi")}
        report["subject_summaries"].append({"subject": subject, "original_epochs": sum(row["original_epochs"] for row in records), "rejected_epochs": sum(row["rejected_epochs"] for row in records), "usable_epochs": sum(row["usable_epochs"] for row in records), "rejection_reasons": {"confirmed_raw_flatline_at_least_10_samples": sum(row["rejected_epochs"] for row in records)}, "class_counts": classes, "calibration_k": 0, "calibration_availability": "not applicable: zero calibration", "test_availability": all(value > 0 for value in classes.values()), "rating_available": subject in report["ratings"]["values"]})
    report["warnings"] = ["Experimental-condition proxy, not subjective workload labels.", "Amplitude and bad-channel artifacts remain; quality checks are descriptive, no repair.", "Offline zero-phase per-recording filtering; train-only learned transforms required."]
    return Dataset(x, y, subjects, np.array(ids), report)
