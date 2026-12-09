"""Manifest-based STEW ingestion. No labels or sample rates inferred from filenames."""
from dataclasses import dataclass
from pathlib import Path
import hashlib
import json
import numpy as np
from scipy.signal import butter, sosfiltfilt, iirnotch, filtfilt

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
    if len(names) != config["channels"] or len(set(names)) != len(names):
        raise ValueError("Exactly 14 distinct channel names required")
    mapping = manifest.get("label_mapping", {})
    if len(mapping) != 2 or set(mapping.values()) != {0, 1}:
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
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest in checksums.values():
            raise ValueError("Identical signal files found; investigate duplicate subjects or conditions")
        checksums[name] = digest
        low, high = config["bandpass"]
        if not 0 < low < high < hz / 2:
            raise ValueError("Invalid bandpass frequencies")
        filtered = sosfiltfilt(butter(4, [low, high], btype="bandpass", fs=hz, output="sos"), raw, axis=0)
        notch = config.get("notch_hz")
        if notch is not None:
            if not 0 < notch < hz / 2:
                raise ValueError("Invalid notch frequency")
            b, a = iirnotch(notch, 30, fs=hz)
            filtered = filtfilt(b, a, filtered, axis=0)
        count = len(raw) // length
        for i in range(count):
            xs.append(filtered[i * length:(i + 1) * length].T)
            ys.append(mapping[rec["condition"]])
            groups.append(subject)
            ids.append(f"{name}:epoch-{i:06d}")
        rows.append({"file": name, "subject": subject, "condition": rec["condition"], "samples": len(raw), "epochs": count, "discarded_samples": len(raw) % length})
    if not xs:
        raise ValueError("Manifest contains no recordings")
    x, y, subjects = np.array(xs, dtype=np.float32), np.array(ys), np.array(groups)
    unique = sorted(set(groups))
    if len(unique) != config["expected_subjects"]:
        raise ValueError(f"Found {len(unique)} subjects, protocol requires 48")
    for subject in unique:
        if set(y[subjects == subject]) != {0, 1}:
            raise ValueError(f"Subject {subject} does not have both classes")
    checksums["manifest.json"] = hashlib.sha256(manifest_path.read_bytes()).hexdigest()
    report = {"valid": True, "subjects": unique, "subject_count": len(unique), "channels": len(names), "channel_names": names, "sampling_hz": hz, "sampling_verification": "Declared by manifest; cannot be inferred from raw numeric files", "epoch_samples": length, "epochs": len(y), "classes": 2, "label_mapping": mapping, "recordings": rows, "checksums": checksums, "discrepancies": [], "warnings": ["Validate manifest labels against the STEW release documentation before publication.", "Signals are filtered within each recording; non-overlapping 2 s epochs; incomplete tails discarded."]}
    return Dataset(x, y, subjects, np.array(ids), report)
